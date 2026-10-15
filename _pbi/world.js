/* ============================================================================
   PBI OPEN WORLD v1 — pitch.black.industries
   A real-time night world: HYG-catalog sky (baked, true sidereal rotation),
   raymarched dunes + distant ranges, lunar-albedo moon, meteors, height fog.
   Zero dependencies. Degrades silently (page unchanged) if WebGL2 is absent.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__PBI_WORLD__) return;
  window.__PBI_WORLD__ = '1';

  var TAU = Math.PI * 2, D2R = Math.PI / 180;

  var CFG = {
    sky4k: '/_pbi/sky.webp',
    sky2k: '/_pbi/sky2k.webp',
    moonTex: '/_pbi/moon.webp',
    lat: -33.8688,      // Sydney
    lon: 151.2093,
    fovY: 60,           // degrees
    eyeHeight: 1.75
  };

  var REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- terrain maths mirrored 1:1 in JS and GLSL --------------------
     (identical hash / value-noise / fbm so the walker stands on the drawn ground) */
  function fract(x) { return x - Math.floor(x); }
  function hash12(x, y) {
    var p3x = fract(x * 0.1031), p3y = fract(y * 0.1031), p3z = fract(x * 0.1031);
    var d = p3x * (p3y + 33.33) + p3y * (p3z + 33.33) + p3z * (p3x + 33.33);
    p3x += d; p3y += d; p3z += d;
    return fract((p3x + p3y) * p3z);
  }
  function vnoise2(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hash12(ix, iy), b = hash12(ix + 1, iy), c = hash12(ix, iy + 1), d = hash12(ix + 1, iy + 1);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  function fbm2(x, y, oct) {
    var s = 0, a = 0.5, n = 0;
    for (var i = 0; i < oct; i++) { s += a * vnoise2(x, y); n += a; x *= 2.03; y *= 2.03; a *= 0.5; }
    return s / (n || 1);
  }
  function terrainCoarse(x, z) {
    var h = 7.0 * fbm2(x * 0.0045, z * 0.0045, 2);
    h += 2.6 * fbm2(x * 0.016 + 21.7, z * 0.016 + 21.7, 3);
    return h;
  }
  function terrainDetail(x, z, lod) {
    if (lod > 0.85) return 0;
    var d = 0.75 * fbm2(x * 0.055 - 8.3, z * 0.055 - 8.3, 3);
    d += (0.22 * fbm2(x * 0.19 + 4.7, z * 0.19 + 4.7, 2) + 0.07 * fbm2(x * 0.42, z * 0.42, 2)) * (1 - lod);
    return d * (1 - lod);
  }
  function terrainRipples(x, z, lod) {
    var w = Math.sin((x * 0.80 + z * 0.60) * 2.35 + fbm2(x * 0.021, z * 0.021, 2) * 7.0);
    w += 0.5 * Math.sin((x * -0.60 + z * 0.80) * 4.1 + fbm2(x * 0.03 + 11.0, z * 0.03 + 11.0, 2) * 5.0);
    return 0.075 * w * (1 - lod);
  }
  function terrainFull(x, z, lod) { return terrainCoarse(x, z) + terrainDetail(x, z, lod) + terrainRipples(x, z, lod); }

  /* ---------- sidereal time -------------------------------------------------- */
  function gmstDeg(ms) {
    var jd = 2440587.5 + ms / 86400000;
    var d = jd - 2451545.0;
    var t = d / 36525.0;
    var g = 280.46061837 + 360.98564736629 * d + 0.000387933 * t * t - t * t * t / 38710000.0;
    return ((g % 360) + 360) % 360;
  }
  function lstRad(ms) { return (gmstDeg(ms) + CFG.lon) * D2R; }

  /* world -> equatorial matrix.  world axes: x=east, y=up, z=south */
  function skyMatrix(ms) {
    var lst = lstRad(ms), lat = CFG.lat * D2R;
    var sl = Math.sin(lst), cl = Math.cos(lst), sp = Math.sin(lat), cp = Math.cos(lat);
    var zen = [cp * cl, cp * sl, sp];                       // zenith in equatorial
    var north = [0 - sp * zen[0], 0 - sp * zen[1], 1 - sp * zen[2]];
    var nn = Math.hypot(north[0], north[1], north[2]);
    north = [north[0] / nn, north[1] / nn, north[2] / nn];
    var east = [north[1] * zen[2] - north[2] * zen[1],
                north[2] * zen[0] - north[0] * zen[2],
                north[0] * zen[1] - north[1] * zen[0]];     // E = N x Zenith
    var south = [-north[0], -north[1], -north[2]];
    // columns: worldX(east) -> east, worldY(up) -> zenith, worldZ(south) -> south
    return new Float32Array([
      east[0], east[1], east[2],
      zen[0], zen[1], zen[2],
      south[0], south[1], south[2]
    ]);
  }

  /* ---------- GL ------------------------------------------------------------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'pbi-world';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      antialias: false, alpha: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
  } catch (e) { gl = null; }
  if (!gl) return;

  var VS = [
    '#version 300 es',
    'void main(){',
    '  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);',
    '  gl_Position = vec4(p, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 outColor;',
    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform vec3  uCam;',
    'uniform float uYaw, uPitch, uFocal;',
    'uniform mat3  uSky;',
    'uniform vec3  uMoonDir, uSunDir, uMeteorA, uMeteorB;',
    'uniform float uMeteorT, uStars;',
    'uniform sampler2D uSkyTex, uMoonTex;',
    'const float PI = 3.141592653589793;',
    'const int STEPS = 190;',
    '',
    'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }',
    'float vnoise2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);',
    '  float a=hash12(i), b=hash12(i+vec2(1.,0.)), c=hash12(i+vec2(0.,1.)), d=hash12(i+vec2(1.,1.));',
    '  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }',
    'float fbm2(vec2 p, int oct){ float s=0.,a=0.5,n=0.; for(int i=0;i<6;i++){ if(i>=oct) break; s+=a*vnoise2(p); n+=a; p*=2.03; a*=0.5;} return s/max(n,1e-4); }',
    'float terrainCoarse(vec2 p){',
    '  float h = 7.0*fbm2(p*0.0045, 2);',
    '  h += 2.6*fbm2(p*0.016 + 21.7, 3);',
    '  float r = length(p);',
    '  float ridge = 1.0 - abs(2.0*fbm2(p*0.0026 + 3.1, 3) - 1.0);',
    '  h += pow(max(ridge,0.0), 2.0) * 95.0 * smoothstep(150.0, 650.0, r);',
    '  return h; }',
    'float terrainDetail(vec2 p, float lod){',
    '  if (lod > 0.85) return 0.0;',
    '  float d = 0.75*fbm2(p*0.055 - 8.3, 3);',
    '  d += (0.22*fbm2(p*0.19 + 4.7, 2) + 0.07*fbm2(p*0.42, 2)) * (1.0-lod);',
    '  return d*(1.0-lod); }',
    'float terrainRipples(vec2 p, float lod){',
    '  float w = sin(dot(p, vec2(0.80,0.60))*2.35 + fbm2(p*0.021, 2)*7.0);',
    '  w += 0.5*sin(dot(p, vec2(-0.60,0.80))*4.1 + fbm2(p*0.03+11.0, 2)*5.0);',
    '  return 0.075*w*(1.0-lod); }',
    'float terrainFull(vec2 p, float lod){ return terrainCoarse(p) + terrainDetail(p, lod) + terrainRipples(p, lod); }',
    '',
    'vec3 skyBase(vec3 rd){',
    '  float y = clamp(rd.y, -0.12, 1.0);',
    '  vec3 zen = vec3(0.0035,0.0052,0.0105);',
    '  vec3 hor = vec3(0.026,0.032,0.048);',
    '  vec3 col = mix(hor, zen, pow(clamp(y,0.0,1.0), 0.42));',
    '  float md = max(dot(rd, uMoonDir), 0.0);',
    '  col += vec3(0.040,0.045,0.058)*pow(md, 6.0);',
    '  return col; }',
    '',
    'float shadowMarch(vec3 pos, vec3 n){',
    '  float sh = 1.0; vec3 sp = pos + n*0.30;',
    '  for (int i=1; i<=9; i++){',
    '    sp += uMoonDir*(0.55 + float(i)*1.6);',
    '    float hh = terrainCoarse(sp.xz);',
    '    sh = min(sh, clamp((sp.y - hh)*0.5, 0.0, 1.0));',
    '    if (sh < 0.03) break;',
    '  }',
    '  return 0.22 + 0.78*sh; }',
    '',
    'vec3 skyFull(vec3 rd){',
    '  vec3 col = skyBase(rd);',
    '  /* real-catalog star field from the baked map */',
    '  vec3 e = uSky * rd;',
    '  vec2 uv = vec2(atan(e.y, e.x)/6.2831853 + 0.5, 0.5 - asin(clamp(e.z,-1.0,1.0))/PI);',
    '  vec3 stex = texture(uSkyTex, uv).rgb;',
    '  stex = pow(stex, vec3(2.2));',
    '  float ext = smoothstep(0.02, 0.32, rd.y);',
    '  float tw = 0.87 + 0.13*vnoise2(uv*vec2(1500.0, 750.0) + vec2(uTime*2.3, uTime*0.8));',
    '  col += stex * ext * tw * uStars;',
    '  /* the moon */',
    '  float ca = dot(rd, uMoonDir);',
    '  float ang = acos(clamp(ca, -1.0, 1.0));',
    '  float MR = 0.0087;',
    '  col += vec3(0.28,0.29,0.33) * pow(max(ca,0.0), 900.0) * 0.40;',
    '  if (ang < MR*1.7){',
    '    vec3 mx = normalize(cross(vec3(0.0,1.0,0.0), uMoonDir) + vec3(0.0,0.0,1e-4));',
    '    vec3 my = cross(uMoonDir, mx);',
    '    vec2 q = vec2(dot(rd,mx), dot(rd,my))/MR;',
    '    float rr = length(q);',
    '    if (rr < 1.02){',
    '      float rrz = sqrt(max(1.0-rr*rr, 0.0));',
    '      vec3 nWorld = normalize(-uMoonDir*rrz + mx*q.x + my*q.y);',
    '      float alb = texture(uMoonTex, q*0.5+0.5).r;',
    '      float sun = max(dot(nWorld, uSunDir), 0.0);',
    '      float limb = 0.50 + 0.50*rrz;',
    '      vec3 mcol = vec3(1.02,1.00,0.96) * alb * alb * (0.05 + 0.95*sun) * limb * 1.85;',
    '      col = mix(col, mcol, smoothstep(1.0, 0.955, rr));',
    '    }',
    '  }',
    '  /* thin high cloud lit by the moon */',
    '  if (rd.y > 0.015){',
    '    vec2 cuv = (rd.xz/rd.y)*0.0011 + vec2(uTime*0.0021, uTime*0.0009);',
    '    float n = fbm2(cuv*2.2 + 40.0, 5);',
    '    float cov = smoothstep(0.60, 0.88, n) * smoothstep(0.015, 0.16, rd.y);',
    '    vec3 ccol = vec3(0.050,0.056,0.075) * (0.45 + 0.55*pow(max(dot(rd,uMoonDir),0.0), 2.0));',
    '    col += ccol * cov * 0.85;',
    '  }',
    '  /* meteors */',
    '  if (uMeteorT >= 0.0){',
    '    vec3 a = normalize(uMeteorA), b = normalize(uMeteorB);',
    '    float e01 = clamp(uMeteorT, 0.0, 1.0);',
    '    float ee = e01*e01*(3.0-2.0*e01);',
    '    vec3 head = normalize(mix(a, b, ee));',
    '    vec3 tanv = normalize(b - a);',
    '    vec3 rel = rd - head;',
    '    float along = dot(rel, tanv);',
    '    float perp = length(rel - tanv*along);',
    '    float w = 0.00080;',
    '    float streak = exp(-(perp*perp)/(w*w)) * exp(-pow(max(-along,0.0)/(w*26.0), 2.0));',
    '    float headg = exp(-((perp*perp)+(along*along))/(w*w*9.0));',
    '    float fade = sin(PI*e01);',
    '    col += vec3(0.80,0.88,1.00) * (streak*1.5 + headg*2.6) * fade * smoothstep(0.0, 0.06, rd.y);',
    '  }',
    '  return col; }',
    '',
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
    '',
    'void main(){',
    '  float aspect = uRes.x/uRes.y;',
    '  vec2 uv = vec2((gl_FragCoord.x/uRes.x)*2.0-1.0, (gl_FragCoord.y/uRes.y)*2.0-1.0);',
    '  vec3 fwd = vec3(sin(uYaw)*cos(uPitch), sin(uPitch), -cos(uYaw)*cos(uPitch));',
    '  vec3 right = normalize(vec3(cos(uYaw), 0.0, sin(uYaw)));',
    '  vec3 up = cross(right, fwd);',
    '  vec3 rd = normalize(fwd*uFocal + right*(uv.x*aspect) + up*uv.y);',
    '  vec3 ro = uCam;',
    '  vec3 col;',
    '  bool hit = false;',
    '  float t = 0.2, tPrev = 0.2;',
    '  if (rd.y > 0.30) {',
    '    col = skyFull(rd);',
    '  } else {',
    '    for (int i = 0; i < STEPS; i++){',
    '      vec3 p = ro + rd*t;',
    '      float h = terrainCoarse(p.xz);',
    '      float dy = p.y - h;',
    '      if (dy < max(0.025*t, 0.05)) { hit = true; break; }',
    '      if (rd.y > 0.0 && p.y > 168.0) break;',
    '      tPrev = t;',
    '      t += max(dy*0.45, min(0.35 + t*0.05, 55.0));',
    '      if (t > 3000.0) break;',
    '    }',
    '    if (hit){',
    '      for (int k = 0; k < 6; k++){',
    '        float tm = 0.5*(tPrev + t);',
    '        float dm = (ro.y + rd.y*tm) - terrainCoarse(ro.xz + rd.xz*tm);',
    '        if (dm < 0.0) t = tm; else tPrev = tm;',
    '      }',
    '      vec3 pos = ro + rd*t;',
    '      float lod = clamp(t/260.0, 0.0, 1.0);',
    '      float e = max(0.05, 0.0035*t);',
    '      float h0 = terrainFull(pos.xz, lod);',
    '      float hx = terrainFull(pos.xz + vec2(e,0.0), lod);',
    '      float hz = terrainFull(pos.xz + vec2(0.0,e), lod);',
    '      vec3 n = normalize(vec3(h0-hx, e, h0-hz));',
    '      float g1 = fbm2(pos.xz*2.6, 3);',
    '      float g2 = fbm2(pos.xz*11.0, 2);',
    '      vec3 albedo = mix(vec3(0.235,0.205,0.175), vec3(0.42,0.385,0.335), g1*0.7 + g2*0.3);',
    '      albedo *= 0.70 + 0.30*smoothstep(-2.0, 9.0, h0);',
    '      float ndl = max(dot(n, uMoonDir), 0.0);',
    '      float sh = shadowMarch(pos, n);',
    '      col = albedo * vec3(0.98,0.96,0.90) * ndl * sh * 1.15;',
    '      float skyFill = 0.5 + 0.5*n.y;',
    '      col += albedo * vec3(0.030,0.038,0.060) * skyFill;',
    '      float dist = t;',
    '      float dens = 0.0021 * exp(-max(pos.y,0.0)*0.045);',
    '      float f = 1.0 - exp(-dist*dens);',
    '      col = mix(col, skyBase(rd) + vec3(0.012,0.010,0.006)*smoothstep(60.0,0.0,dist), clamp(f, 0.0, 1.0));',
    '    } else {',
    '      col = skyFull(rd);',
    '    }',
    '  }',
    '  col = aces(col * 1.05);',
    '  float grain = hash12(gl_FragCoord.xy + fract(uTime)*vec2(137.0, 61.0));',
    '  col += (grain - 0.5)*0.016;',
    '  outColor = vec4(pow(max(col, 0.0), vec3(1.0/2.2)), 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn('[pbi-world] shader:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }
  var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (window.console) console.warn('[pbi-world] link:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  var U = {};
  ['uRes', 'uTime', 'uCam', 'uYaw', 'uPitch', 'uFocal', 'uSky', 'uMoonDir', 'uSunDir',
   'uMeteorA', 'uMeteorB', 'uMeteorT', 'uStars', 'uSkyTex', 'uMoonTex'].forEach(function (n) {
    U[n] = gl.getUniformLocation(prog, n);
  });

  var aniso = null;
  try {
    var ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) aniso = { ext: ext, max: gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) };
  } catch (e) {}

  function loadTex(url, wrapS) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, aniso.max));
        resolve(t);
      };
      img.onerror = function () { reject(new Error('tex ' + url)); };
      img.src = url;
    });
  }

  var texSky = null, texMoon = null;
  Promise.all([
    loadTex(CFG.sky4k, gl.REPEAT).catch(function () { return loadTex(CFG.sky2k, gl.REPEAT); }),
    loadTex(CFG.moonTex, gl.CLAMP_TO_EDGE)
  ]).then(function (ts) {
    texSky = ts[0]; texMoon = ts[1];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSky);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texMoon);
    gl.uniform1i(U.uSkyTex, 0);
    gl.uniform1i(U.uMoonTex, 1);
    mount();
  }).catch(function (e) {
    if (window.console) console.warn('[pbi-world] init failed', e && e.message ? e.message : e);
  });

  /* ---------- scene state ---------------------------------------------------- */
  var MOON_AZ = 205 * D2R, MOON_ALT = 19 * D2R;
  var moonDir = [Math.cos(MOON_ALT) * Math.sin(MOON_AZ), Math.sin(MOON_ALT), -Math.cos(MOON_ALT) * Math.cos(MOON_AZ)];
  var SUN_AZ = 25 * D2R, SUN_ALT = 12 * D2R;
  var sunDir = [Math.cos(SUN_ALT) * Math.sin(SUN_AZ), Math.sin(SUN_ALT), -Math.cos(SUN_ALT) * Math.cos(SUN_AZ)];

  var state = {
    mode: 'ambient',       // 'ambient' | 'explore'
    yaw: MOON_AZ + 8 * D2R,   // face the moon, slightly off-centre
    pitch: 7 * D2R,
    px: 0, pz: 90,         // walker position
    vx: 0, vz: 0,
    bob: 0,
    scroll: 0,
    drift: 0,
    meteor: { active: false, t0: 0, dur: 1, a: [0, 1, 0], b: [0, 1, 0], next: performance.now() + 5200 },
    pointer: { x: 0, y: 0 },
    px0: 0, py0: 0, dragging: false
  };

  var mode = {
    baseYaw: state.yaw, basePitch: state.pitch,
    lookYaw: 0, lookPitch: 0
  };

  /* ---------- adaptive resolution ------------------------------------------- */
  var scale = 1.0, maxScale = 1.0, emaMs = 16.7, frames = 0;

  function resize() {
    var dprCap = Math.min(window.devicePixelRatio || 1, 1.5);
    maxScale = Math.min(dprCap, 1.25);
    if (scale > maxScale) scale = maxScale;
    var w = Math.max(2, Math.floor(canvas.clientWidth * maxScale * scale));
    var h = Math.max(2, Math.floor(canvas.clientHeight * maxScale * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);

  /* ---------- input ---------------------------------------------------------- */
  var keys = {};
  window.addEventListener('keydown', function (e) {
    if (state.mode !== 'explore') return;
    if (e.key === 'Escape') { exitExplore(); return; }
    keys[e.key.toLowerCase()] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  function pointerDown(e) {
    if (state.mode !== 'explore') return;
    state.dragging = true; canvas.classList.add('dragging');
    state.px0 = e.clientX; state.py0 = e.clientY;
    if (canvas.setPointerCapture && e.pointerId !== undefined) { try { canvas.setPointerCapture(e.pointerId); } catch (er) {} }
  }
  function pointerMove(e) {
    if (state.mode !== 'explore' || !state.dragging) return;
    var dx = e.clientX - state.px0, dy = e.clientY - state.py0;
    state.px0 = e.clientX; state.py0 = e.clientY;
    mode.lookYaw += dx * 0.0032;  /* 24 Sep: camera follows the pointer, same as every other world */
    mode.lookPitch = Math.max(-1.35, Math.min(1.35, mode.lookPitch - dy * 0.0028));
  }
  function pointerUp() { state.dragging = false; canvas.classList.remove('dragging'); }
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointermove', pointerMove);
  window.addEventListener('pointerup', pointerUp);

  window.addEventListener('mousemove', function (e) {
    state.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    state.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- touch walk buttons (created on first touch device) ------------- */
  var touchWrap = null;
  function buildTouch() {
    if (touchWrap) return;
    touchWrap = document.createElement('div');
    touchWrap.className = 'pbi-world-touch';
    touchWrap.innerHTML =
      '<button type="button" data-k="fwd" aria-label="Walk forward">&#9650;</button>' +
      '<button type="button" data-k="back" aria-label="Walk back">&#9660;</button>';
    document.body.appendChild(touchWrap);
    var held = { fwd: false, back: false };
    Array.prototype.forEach.call(touchWrap.querySelectorAll('button'), function (b) {
      var k = b.getAttribute('data-k');
      var on = function (e) { e.preventDefault(); held[k] = true; };
      var off = function () { held[k] = false; };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
    touchWrap.__held = held;
  }
  if ('ontouchstart' in window) { document.documentElement.classList.add('pbi-touch'); }  /* legacy buttons retired 24 Sep: pb-touch below */
  function pbTouchInit() {
    if (!window.PBTouch) return;
    PBTouch.init({
      active: state.mode === 'explore', lookTarget: canvas, hide: ['.pbi-world-touch'],
      onLook: function (dx, dy) {
        if (state.mode !== 'explore') return;
        mode.lookYaw += dx * 0.0052;
        mode.lookPitch = Math.max(-1.35, Math.min(1.35, mode.lookPitch - dy * 0.0042));
      },
      buttons: [{ label: 'RUN', key: 'ShiftLeft', toggle: true }],
      getPose: function () {
        var Y = mode.baseYaw + mode.lookYaw;
        return { x: state.px, z: state.pz, fx: Math.sin(Y), fz: -Math.cos(Y), rx: Math.cos(Y), rz: Math.sin(Y), pitch: mode.basePitch + mode.lookPitch };
      }
    });
  }

  /* ---------- UI ------------------------------------------------------------------ */
  var enterBtn = null, hud = null, returnBtn = null, clockEl = null;

  function buildUI() {
    enterBtn = document.createElement('button');
    enterBtn.type = 'button';
    enterBtn.className = 'pbi-world-enter';
    enterBtn.innerHTML = '<span class="pbi-dot"></span>Enter the open world';
    enterBtn.addEventListener('click', enterExplore);
    document.body.appendChild(enterBtn);

    hud = document.createElement('div');
    hud.className = 'pbi-world-hud';
    hud.innerHTML =
      '<div class="pbi-hud-left">' +
        '<div class="pbi-hud-title">Pitch Black Industries &middot; The Open World</div>' +
        '<div class="pbi-hud-sub">Real sky over Sydney &middot; <span class="pbi-hud-clock"></span></div>' +
      '</div>' +
      '<div class="pbi-hud-right">' +
        '<div class="pbi-hud-keys">Drag to look &middot; WASD to walk &middot; Shift to run &middot; Esc to return</div>' +
        '<button type="button" class="pbi-world-return">Return to the document</button>' +
      '</div>';
    document.body.appendChild(hud);
    returnBtn = hud.querySelector('.pbi-world-return');
    clockEl = hud.querySelector('.pbi-hud-clock');
    returnBtn.addEventListener('click', exitExplore);

    // deep link  #open-world
    if (/open-world/.test(location.hash)) { setTimeout(enterExplore, 400); }
  }

  function tickClock() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Date().toLocaleTimeString('en-AU', {
        timeZone: 'Australia/Sydney', hour: '2-digit', minute: '2-digit', hour12: false
      }) + ' AEST';
    } catch (e) { clockEl.textContent = ''; }
  }
  setInterval(tickClock, 15000);

  function enterExplore() {
    if (state.mode === 'explore') return;
    state.mode = 'explore';
    mode.baseYaw = state.yaw; mode.basePitch = state.pitch;
    mode.lookYaw = 0; mode.lookPitch = 0;
    document.documentElement.classList.add('pbi-explore');
    if (window.PBTouch) PBTouch.setActive(true);
    if (location.hash !== '#open-world') {
      try { history.replaceState(null, '', '#open-world'); } catch (e) {}
    }
    tickClock();
    if (returnBtn) returnBtn.focus({ preventScroll: true });
  }
  function exitExplore() {
    if (state.mode !== 'explore') return;
    state.mode = 'ambient';
    document.documentElement.classList.remove('pbi-explore');
    if (window.PBTouch) PBTouch.setActive(false);
    if (location.hash === '#open-world') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    if (enterBtn) enterBtn.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', function () {
    if (/open-world/.test(location.hash)) enterExplore(); else exitExplore();
  });

  /* ---------- scroll coupling ------------------------------------------------ */
  var scroller = null;
  function bindScroll() {
    scroller = document.querySelector('.ebook-container');
    if (!scroller) return;
    scroller.addEventListener('scroll', function () {
      var max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      state.scroll = scroller.scrollTop / max;
    }, { passive: true });
  }

  /* ---------- mount ---------------------------------------------------------- */
  function mount() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', mount); return; }
    var container = document.querySelector('.ebook-container');
    if (container && container.parentNode) container.parentNode.insertBefore(canvas, container);
    else document.body.appendChild(canvas);
    resize();
    bindScroll();
    buildUI();
    pbTouchInit();
    tickClock();
    document.documentElement.classList.add('pbi-world-on');
    frame();
  }

  /* ---------- meteors -------------------------------------------------------- */
  function scheduleMeteor(now) {
    var m = state.meteor;
    var az = Math.random() * TAU;
    var alt = (18 + Math.random() * 42) * D2R;
    function dir(az2, alt2) {
      return [Math.cos(alt2) * Math.sin(az2), Math.sin(alt2), -Math.cos(alt2) * Math.cos(az2)];
    }
    var a = dir(az, alt);
    var b = dir(az + (0.35 + Math.random() * 0.9) * (Math.random() < 0.5 ? -1 : 1), alt - (6 + Math.random() * 14) * D2R + 6 * D2R);
    m.a = a; m.b = b; m.t0 = now; m.dur = 700 + Math.random() * 900; m.active = true;
  }

  /* ---------- frame loop ----------------------------------------------------- */
  var last = performance.now(), t0 = performance.now();
  function frame() {
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var tsec = (now - t0) / 1000;

    /* adaptive resolution */
    emaMs = emaMs * 0.94 + (dt * 1000) * 0.06;
    frames++;
    if (frames % 45 === 0) {
      if (emaMs > 22 && scale > 0.55) { scale = Math.max(0.55, scale - 0.10); resize(); }
      else if (emaMs < 13.5 && scale < maxScale) { scale = Math.min(maxScale, scale + 0.05); resize(); }
    }

    /* camera */
    var camX, camZ, yaw, pitch;
    if (state.mode === 'explore') {
      var f = 0, s = 0;
      if (keys['w'] || keys['arrowup'] || (touchWrap && touchWrap.__held && touchWrap.__held.fwd)) f += 1;
      if (keys['s'] || keys['arrowdown'] || (touchWrap && touchWrap.__held && touchWrap.__held.back)) f -= 1;
      if (keys['a']) s -= 1;
      if (keys['d']) s += 1;
      var tm = window.PBTouch && PBTouch.move;
      if (tm) { f += tm.y; s += tm.x; }
      if (keys['arrowleft']) mode.lookYaw -= 1.6 * dt;  /* 24 Sep: was reversed */
      if (keys['arrowright']) mode.lookYaw += 1.6 * dt;
      var run = (keys['shift'] || (tm && tm.mag > 0.95)) ? 2.6 : 1.0;
      var spd = 7.5 * run;
      var dx = Math.sin(mode.baseYaw + mode.lookYaw), dz = -Math.cos(mode.baseYaw + mode.lookYaw);
      var vxT = (dx * f + Math.cos(mode.baseYaw + mode.lookYaw) * s) * spd;
      var vzT = (dz * f + Math.sin(mode.baseYaw + mode.lookYaw) * s) * spd;
      state.vx += (vxT - state.vx) * Math.min(1, dt * 8);
      state.vz += (vzT - state.vz) * Math.min(1, dt * 8);
      state.px += state.vx * dt;
      state.pz += state.vz * dt;
      var speed2 = Math.hypot(state.vx, state.vz);
      state.bob += dt * speed2 * 1.9;
      yaw = mode.baseYaw + mode.lookYaw;
      pitch = Math.max(-1.25, Math.min(1.2, mode.basePitch + mode.lookPitch));
      camX = state.px; camZ = state.pz;
    } else {
      /* ambient: a slow walk north through the dunes, scroll advances the world */
      var drift = REDUCED ? 0 : tsec * 0.55;
      camX = state.px + Math.sin(tsec * 0.021) * 6.0 + state.pointer.x * 0.9;
      camZ = state.pz - drift * 8.0 - state.scroll * 46.0 + state.pointer.y * 0.6;
      yaw = state.yaw + (REDUCED ? 0 : Math.sin(tsec * 0.043) * 0.035) - state.pointer.x * 0.022;
      pitch = state.pitch + (REDUCED ? 0 : Math.sin(tsec * 0.031) * 0.012) - state.pointer.y * 0.010;
      state.bob = 0;
    }
    var groundH = terrainFull(camX, camZ, 0.0);
    cameraY = groundH + CFG.eyeHeight + (state.mode === 'explore' ? Math.sin(state.bob) * 0.045 : 0);

    /* meteors */
    var m = state.meteor;
    if (m.active) {
      var mt = (now - m.t0) / m.dur;
      if (mt >= 1) { m.active = false; m.next = now + 5000 + Math.random() * 17000; }
      else { gl.uniform3fv(U.uMeteorA, m.a); gl.uniform3fv(U.uMeteorB, m.b); gl.uniform1f(U.uMeteorT, mt); }
    }
    if (!m.active) {
      if (now >= m.next) scheduleMeteor(now);
      else gl.uniform1f(U.uMeteorT, -1.0);
    }

    /* uniforms */
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, tsec);
    gl.uniform3f(U.uCam, camX, cameraY, camZ);
    gl.uniform1f(U.uYaw, yaw);
    gl.uniform1f(U.uPitch, pitch);
    gl.uniform1f(U.uFocal, 1.0 / Math.tan((CFG.fovY * D2R) / 2));
    gl.uniformMatrix3fv(U.uSky, false, skyMatrix(Date.now()));
    gl.uniform3fv(U.uMoonDir, moonDir);
    gl.uniform3fv(U.uSunDir, sunDir);
    gl.uniform1f(U.uStars, 1.0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    requestAnimationFrame(frame);
  }
  var cameraY = 2;

  /* dev/diagnostic hook: #worlddebug prints state into <title> (headless QA) */
  if (/worlddebug/.test(location.hash)) {
    setTimeout(function () {
      document.title = 'PBIWORLD mode=' + state.mode + ' scale=' + scale.toFixed(2) +
        ' ms=' + emaMs.toFixed(1) + ' canvas=' + canvas.width + 'x' + canvas.height +
        ' gl=' + (gl ? 'ok' : 'none') + ' stars=' + (texSky ? 'on' : 'off');
    }, 2500);
    setTimeout(function () {
      document.title = document.title + ' | mode2=' + state.mode + ' camY=' + cameraY.toFixed(2) + ' px=' + state.px.toFixed(1) + ' pz=' + state.pz.toFixed(1);
    }, 6000);
  }

  /* context-loss safety: drop back to the plain page */
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    document.documentElement.classList.remove('pbi-world-on');
    document.documentElement.classList.remove('pbi-explore');
    if (window.PBTouch) PBTouch.setActive(false);
  }, false);

})();
