/*
 * LISAT · Mission · chapter 01 "The Ocean"
 * Earth at night seen from orbit. The logo's ring is what the satellite can hear:
 * ships light up when it passes over them, and it grows as you scroll.
 *
 *   const stop = createMissionOpening(sectionElement, { earth: '/images/mission/opening/earth.jpg' });
 *   stop(); // on unmount
 *
 * No dependencies. Needs WebGL2; without it, the poster set in the CSS is shown.
 * Ship positions are illustrative, not live data.
 */
export function createMissionOpening(root, options) {
  const opts = Object.assign({ earth: 'earth.jpg' }, options);
  const stage = root.querySelector('.mo-stage');
  const earthCanvas = root.querySelector('.mo-earth');
  const fxCanvas = root.querySelector('.mo-fx');
  const beats = [...root.querySelectorAll('[data-beat]')];
  const horizon = root.querySelector('.mo-horizon');
  const hint = root.querySelector('.mo-hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fx = fxCanvas.getContext('2d');
  const gl = earthCanvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });

  /* ---------- small maths ---------- */
  const RAD = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix3 = (a, b, s, t) => [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const globe = (lat, lon) => {
    const c = Math.cos(lat * RAD);
    return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
  };
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* ---------- camera: three framings, blended by scroll ---------- */
  // lat/lon/alt: where the camera is. tlat/tlon: where it looks. ox/oy: where that point sits
  // on screen, from the centre, as a fraction of the screen. rlat/rlon/ring: ring centre and radius, in degrees.
  const FRAMES = {
    wide: [
      { lat: 27.5, lon: -17.5, alt: 0.19, tlat: 38.4, tlon: -10.6, fov: 42, ox: 0.2, oy: 0.03, rlat: 37.2, rlon: -12.4, ring: 1.9 },
      { lat: 27.5, lon: -18.5, alt: 0.4, tlat: 36, tlon: -14.5, fov: 42, ox: 0.2, oy: -0.02 },
      { lat: 31, lon: -18.5, alt: 0.72, tlat: 35.2, tlon: -17, fov: 42, ox: 0.2, oy: 0.015, rlat: 35.2, rlon: -17, ring: 10.9 },
    ],
    tall: [
      { lat: 30, lon: -15, alt: 0.34, tlat: 38.4, tlon: -10.6, fov: 46, ox: 0.08, oy: -0.16, rlat: 37, rlon: -11.6, ring: 1.9 },
      { lat: 29, lon: -18, alt: 0.6, tlat: 35.4, tlon: -13.5, fov: 46, ox: 0, oy: -0.16 },
      { lat: 31, lon: -17.5, alt: 1.05, tlat: 35.2, tlon: -16.5, fov: 46, ox: 0, oy: -0.12, rlat: 35.2, rlon: -16.5, ring: 10.6 },
    ],
  };
  const view = {};
  function frameAt(p) {
    const f = FRAMES[W / H < 0.9 ? 'tall' : 'wide'];
    const t = ease(clamp((p - 0.06) / 0.74)) * 2;
    const out = {};
    // Quadratic through the three framings, so the move never stops halfway.
    for (const key in f[0]) {
      const u = t / 2;
      const c = 2 * f[1][key] - 0.5 * (f[0][key] + f[2][key]);
      out[key] = (1 - u) * (1 - u) * f[0][key] + 2 * u * (1 - u) * c + u * u * f[2][key];
    }
    // The ring tells its own story: small beside the coast first, then it opens over the ocean.
    const coast = smooth(0.04, 0.22, p), open = ease(clamp((p - 0.4) / 0.42));
    out.rlat = lerp(lerp(f[0].rlat, 38.5, coast), f[2].rlat, open);
    out.rlon = lerp(lerp(f[0].rlon, -10.4, coast), f[2].rlon, open);
    out.ring = lerp(lerp(f[0].ring, 1.75, coast), f[2].ring, open);
    return out;
  }
  function aim(f) {
    const pos = globe(f.lat, f.lon).map((v) => v * (1 + f.alt));
    const target = globe(f.tlat, f.tlon);
    const fwd = norm([target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]]);
    const right = norm(cross(fwd, [0, 1, 0]));
    const up = cross(right, fwd);
    const tan = Math.tan((f.fov / 2) * RAD);
    Object.assign(view, { pos, fwd, right, up, tan, ox: f.ox, oy: f.oy });
  }
  function project(v) {
    const d = [v[0] - view.pos[0], v[1] - view.pos[1], v[2] - view.pos[2]];
    const z = dot(d, view.fwd);
    const s = H / 2 / view.tan / z;
    return {
      x: W * (0.5 + view.ox) + dot(d, view.right) * s,
      y: H * (0.5 - view.oy) - dot(d, view.up) * s,
      s: s * RAD, // pixels per degree
      facing: -dot(d, v) / Math.hypot(d[0], d[1], d[2]),
    };
  }
  function unproject(x, y) {
    const sx = ((x - W * (0.5 + view.ox)) * 2 * view.tan) / H;
    const sy = (-(y - H * (0.5 - view.oy)) * 2 * view.tan) / H;
    const rd = norm([0, 1, 2].map((i) => view.fwd[i] + view.right[i] * sx + view.up[i] * sy));
    const b = dot(view.pos, rd);
    const h = b * b - dot(view.pos, view.pos) + 1;
    if (h < 0.0004) return null;
    const t = -b - Math.sqrt(h);
    return norm(mix3(view.pos, rd, 1, t));
  }

  /* ---------- ships, on real shipping corridors (lat, lon) ---------- */
  const LANES = [
    { n: 11, w: 0.35, at: [[48.6, -6.4], [43.6, -9.95], [41, -9.75], [38.8, -10.05], [36.8, -9.45], [36.0, -7.4], [35.95, -5.6]] },
    { n: 9, w: 0.35, at: [[35.88, -5.8], [35.7, -7.4], [36.4, -9.8], [38.8, -10.45], [43.6, -10.4], [48.4, -7]] },
    { n: 7, w: 0.9, at: [[36.2, -9.3], [33.6, -14.6], [30.2, -18.6], [24, -21.5]] },
    { n: 6, w: 0.8, at: [[38.5, -9.75], [35.6, -13.2], [32.95, -16.3]] },
    { n: 7, w: 0.9, at: [[38.45, -9.9], [38.3, -17], [37.55, -25.0]] },
    { n: 8, w: 1.4, at: [[36.1, -8.6], [36.9, -16], [38.9, -25], [41, -36]] },
    { n: 6, w: 1.2, at: [[43.8, -10.6], [40.2, -18], [35.2, -27.5], [30, -37]] },
    { n: 6, w: 0.7, at: [[35.6, -6.7], [33.4, -9.6], [30.6, -12], [28.8, -13.1]] },
    { n: 5, w: 1.1, at: [[32.3, -17.6], [35, -21.4], [37.2, -24.4]] },
    { n: 5, w: 1.3, at: [[45.6, -11], [42.6, -14.4], [39.5, -21.5], [38.8, -26.6]] },
    { n: 4, w: 0.5, at: [[41.05, -9.05], [39.9, -9.35], [38.55, -9.6], [37.2, -9.15], [36.85, -8.2]] },
  ];
  const TYPES = ['Cargo ship', 'Tanker', 'Fishing boat', 'Container ship', 'Passenger ship'];
  const COAST = [[43.2, -9.2], [41.9, -8.9], [40.6, -8.75], [39.4, -9.4], [38.7, -9.5], [37.9, -8.8], [37, -8.95], [37, -7.9], [36.6, -6.4]].map((c) => globe(c[0], c[1]));
  const ships = [];
  LANES.forEach((lane) => {
    const pts = lane.at.map((c) => globe(c[0], c[1]));
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.acos(clamp(dot(pts[i - 1], pts[i]), -1, 1)) / RAD);
    for (let i = 0; i < lane.n; i++) {
      const total = len[len.length - 1];
      ships.push({
        pts, len, total,
        s: ((i + 0.2 + rnd() * 0.6) / lane.n) * total,
        v: (0.02 + rnd() * 0.018) * (rnd() > 0.35 ? 1 : 0.7), // degrees per second: slow, but visible
        off: (rnd() - 0.5) * lane.w,
        type: TYPES[ships.length % TYPES.length],
        size: 0.85 + rnd() * 0.35,
        phase: rnd(),
        lit: 0, tag: 0,
      });
    }
  });
  function along(ship, s) {
    let i = 1;
    while (i < ship.len.length - 1 && s > ship.len[i]) i++;
    const k = clamp((s - ship.len[i - 1]) / (ship.len[i] - ship.len[i - 1]), -0.3, 1.3);
    // Catmull-Rom, so ships follow curves and never turn at a corner.
    const p = ship.pts, a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)];
    const v = [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k * k * k));
    const n = norm(v);
    const side = norm(cross(n, mix3(c, b, 1, -1)));
    return norm(mix3(n, side, 1, ship.off * RAD));
  }

  /* ---------- stars, same feel as the Updates page ---------- */
  const stars = Array.from({ length: 230 }, () => {
    const big = rnd() > 0.88;
    return { x: rnd(), y: rnd(), r: big ? 1.5 + rnd() * 0.6 : 0.5 + rnd() * 0.75, a: big ? 0.95 : 0.3 + rnd() * 0.55, big, z: 0.4 + rnd() * 0.6 };
  });

  /* ---------- Earth shader ---------- */
  const VERT = `#version 300 es
  void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 uRes, uOff; uniform vec3 uPos,uF,uR,uU; uniform vec3 uRing; uniform float uTan,uRingA,uTime,uMap,uGlow;
  uniform sampler2D uTex; out vec4 o;
  const float PI=3.14159265;
  float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){
    vec2 uv=gl_FragCoord.xy/uRes;
    vec2 q=(gl_FragCoord.xy-uRes*(.5+uOff))*2.*uTan/uRes.y;
    vec3 rd=normalize(uF+uR*q.x+uU*q.y);
    float b=dot(uPos,rd), pp=dot(uPos,uPos), d=sqrt(max(pp-b*b,0.)), px=2.*uTan/uRes.y*max(-b,.01);
    if(b>0.) d=9.;

    // Space: the deep navy of the Updates page, a little lighter towards the light.
    float sun=smoothstep(-.1,1.05,uv.x);
    vec3 col=mix(vec3(.022,.034,.078),vec3(.045,.085,.215),smoothstep(.0,1.15,length((uv-vec2(.98,1.02))*vec2(.8,1.))*-1.+1.15));
    // Air: a thin bright line and a soft halo.
    float h=max(d-1.,0.);
    vec3 air=vec3(.62,.8,1.)*exp(-h/.0024)*.5+vec3(.24,.44,.9)*exp(-h/.009)*.42+vec3(.12,.22,.55)*exp(-h/.035)*.2;
    col+=air*mix(.42,1.12,sun)*uGlow;

    float cov=smoothstep(1.+px,1.-px,d);
    if(cov>0.){
      float t=-b-sqrt(max(b*b-pp+1.,0.));
      vec3 n=normalize(uPos+rd*t);
      float lat=asin(clamp(n.y,-1.,1.))/PI*180., lon=atan(n.x,n.z)/PI*180.;
      vec2 tuv=vec2((lon+50.)/80.,(66.-lat)/56.);
      vec3 m=texture(uTex,tuv).rgb;
      vec2 e=smoothstep(vec2(0.),vec2(.12),tuv)*smoothstep(vec2(0.),vec2(.12),1.-tuv);
      m*=e.x*e.y*uMap;
      float land=smoothstep(.35,.65,m.g), v=max(dot(n,-rd),0.);
      float cloud=texture(uTex,tuv+vec2(uTime*.00006,0.)).b*(1.-smoothstep(0.,.3,m.g))*e.x*e.y;

      vec3 sea=mix(vec3(.016,.044,.125),vec3(.02,.068,.2),smoothstep(.1,.9,v));
      // Moonlight on the water.
      vec3 hv=normalize(normalize(vec3(-.36,.72,.95))-rd);
      sea+=vec3(.05,.095,.2)*pow(max(dot(n,hv),0.),22.)*.7;
      sea+=vec3(.13,.2,.38)*cloud*.42*uMap;
      vec3 ground=vec3(.026,.043,.092)+vec3(.075,.11,.2)*pow(m.b,1.7)*1.1;
      vec3 s=mix(sea,ground,land);
      s+=vec3(.2,.4,.95)*4.*m.g*(1.-m.g)*.34;                       // coastline
      s+=vec3(1.,.71,.42)*pow(m.r,1.05)*1.5+vec3(1.,.9,.74)*pow(m.r,2.4)*1.1; // city lights, from the real map

      // Inside the ring everything is a little clearer.
      float in_=smoothstep(uRing.z+1.,uRing.z-1.,distance(gl_FragCoord.xy,uRing.xy));
      s+=mix(vec3(.024,.068,.2),s*.35,land)*in_*uRingA;

      float fr=pow(1.-v,3.2);
      s=mix(s,vec3(.13,.24,.52)*mix(.5,1.15,sun),clamp(fr*.8,0.,1.)*uGlow);
      s+=vec3(.5,.72,1.)*pow(1.-v,13.)*.5*mix(.4,1.1,sun)*uGlow;
      col=mix(col,s,cov);
    }
    col+=(hash(gl_FragCoord.xy)-.5)/170.; // dither: no banding in the dark gradients
    o=vec4(col,1.);
  }`;

  let prog, uni = {}, tex, mapReady = 0, mapTarget = 0, glOK = false;
  function setupGL() {
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    uni = {};
    ['uRes', 'uOff', 'uPos', 'uF', 'uR', 'uU', 'uRing', 'uTan', 'uRingA', 'uTime', 'uMap', 'uGlow'].forEach((n) => { uni[n] = gl.getUniformLocation(prog, n); });
    gl.bindVertexArray(gl.createVertexArray());
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return true;
  }
  function upload() {
    if (!glOK || !img.naturalWidth) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    mapTarget = 1;
    if (reduced.matches) { mapReady = 1; draw(performance.now()); }
  }
  const img = new Image();
  img.onload = upload;

  /* ---------- drawing ---------- */
  let W = 1, H = 1, dpr = 1, progress = 0, target = 0, last = 0, clock = 0, born = 0, raf = 0, visible = true, dead = false;
  const mouse = { x: 0, y: 0, on: 0, want: 0, at: null };
  let ringAt = null;
  const ring = {}; // on screen, in px

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    const g = Math.min(dpr, 1.5); // the Earth is soft; 1.5x is enough and keeps laptops cool
    earthCanvas.width = Math.round(W * g); earthCanvas.height = Math.round(H * g);
    fxCanvas.width = Math.round(W * dpr); fxCanvas.height = Math.round(H * dpr);
    measure();
    readScroll();
    if (reduced.matches) draw(performance.now());
  }
  // The words come first: measure where each text really is, so the ring and the ships stay clear
  // of it at any screen size, font size or copy length.
  let words = [];
  function measure() {
    const s = stage.getBoundingClientRect();
    words = beats.map((el) => {
      const keep = el.style.transform;
      el.style.transform = 'none';
      const box = { l: Infinity, t: Infinity, r: 0, b: 0 }, range = document.createRange();
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        if (!walk.currentNode.data.trim()) continue;
        range.selectNodeContents(walk.currentNode);
        for (const q of range.getClientRects()) {
          box.l = Math.min(box.l, q.left - s.left); box.r = Math.max(box.r, q.right - s.left);
          box.t = Math.min(box.t, q.top - s.top); box.b = Math.max(box.b, q.bottom - s.top);
        }
      }
      el.style.transform = keep;
      return box;
    });
  }
  function textBox(p) {
    if (reduced.matches) return W / H < 0.9 || H > innerHeight * 1.3 ? { ...words[0], b: words[2].b } : words[0];
    const a = smooth(0.12, 0.22, p), b = smooth(0.43, 0.56, p), out = {};
    for (const k in words[0]) out[k] = lerp(lerp(words[0][k], words[1][k], a), words[2][k], b);
    return out;
  }
  function readScroll() {
    const r = root.getBoundingClientRect();
    target = clamp(-r.top / Math.max(1, r.height - H));
  }

  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  {
    const g = glow.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(150,190,255,.85)'); r.addColorStop(0.25, 'rgba(84,138,255,.36)'); r.addColorStop(1, 'rgba(46,97,211,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }

  function hull(x, y, ang, L, alpha) {
    fx.save(); fx.translate(x, y); fx.rotate(ang); fx.globalAlpha = alpha;
    const B = L * 0.15;
    fx.beginPath();
    fx.moveTo(L * 0.56, 0);
    fx.bezierCurveTo(L * 0.4, -B * 0.95, L * 0.24, -B, L * 0.08, -B);
    fx.lineTo(-L * 0.4, -B); fx.quadraticCurveTo(-L * 0.46, -B, -L * 0.46, -B * 0.5);
    fx.lineTo(-L * 0.46, B * 0.5); fx.quadraticCurveTo(-L * 0.46, B, -L * 0.4, B);
    fx.lineTo(L * 0.08, B); fx.bezierCurveTo(L * 0.24, B, L * 0.4, B * 0.95, L * 0.56, 0);
    fx.fillStyle = '#fff'; fx.fill();
    fx.fillStyle = 'rgba(46,97,211,.9)'; // bridge, aft
    fx.fillRect(-L * 0.34, -B * 0.62, L * 0.11, B * 1.24);
    fx.restore();
  }

  function draw(now) {
    const still = reduced.matches;
    const dt = still ? 0 : Math.min(0.05, (now - last) / 1000 || 0);
    last = now; clock += dt;
    if (!born) born = now;
    const age = still ? 99 : (now - born) / 1000;
    progress = still ? 0.8 : lerp(progress, target, 1 - Math.exp(-dt * 7));
    if (Math.abs(progress - target) < 0.0002) progress = still ? 0.8 : target;
    mapReady = still ? mapTarget : lerp(mapReady, mapTarget, 1 - Math.exp(-dt * 2.6));

    const f = frameAt(progress);
    // First seconds: the camera settles into place.
    const settle = 1 - Math.pow(1 - clamp(age / 2.6), 4);
    f.lat -= (1 - settle) * 2.6; f.alt += (1 - settle) * 0.05;
    // The mouse barely tilts the view; the scene feels deep without moving under the text.
    mouse.on = lerp(mouse.on, mouse.want, 1 - Math.exp(-dt * 4));
    f.lon += mouse.on * (mouse.x / W - 0.5) * 0.9 * (1 - progress);
    if (still && W / H >= 0.9) f.ox += 0.07;
    aim(f);

    // Where the ring is: strolling, following the mouse, or taken over by the scroll.
    const free = 1 - smooth(0.02, 0.2, progress), roam = W < 700 ? 0.5 : 1;
    let goal = globe(f.rlat + Math.sin(clock * 0.21) * 1.3 * free * roam, f.rlon + (Math.cos(clock * 0.16) * 1.7 - 0.4) * free * roam);
    if (mouse.on > 0.01 && free > 0) {
      const hit = unproject(W / H < 0.9 ? mouse.x : Math.max(mouse.x, W * 0.62), mouse.y); // never under the title
      if (hit) mouse.at = hit;
      if (mouse.at) goal = norm(mix3(goal, mouse.at, 1 - mouse.on * free, mouse.on * free));
    }
    ringAt = ringAt && !still ? norm(mix3(ringAt, goal, 1, (1 - Math.exp(-dt * (progress > 0.2 ? 12 : 3.6))) / Math.max(1e-6, Math.exp(-dt * (progress > 0.2 ? 12 : 3.6))))) : goal;
    const ringIn = still ? 1 : ease(clamp((age - 0.9) / 1.5));
    const at = project(ringAt);
    Object.assign(ring, { x: at.x, y: at.y, r: f.ring * at.s * (0.4 + 0.6 * ringIn) });
    const text = (ring.text = textBox(progress));
    if (W / H < 0.9) { // text above, ring below
      ring.r = Math.min(ring.r, (H - 60 - text.b - 28) / 2.03, W / 2 - 14);
      ring.y = Math.max(ring.y, text.b + 28 + ring.r * 1.03);
    } else { // text on the left, ring on the right
      const gap = Math.max(36, W * 0.03);
      ring.r = Math.min(ring.r, (W - 20 - text.r - gap) / 2);
      ring.x = Math.max(ring.x, text.r + gap + ring.r);
    }
    // The logo's small circle: centred on the line, at one o'clock.
    Object.assign(ring, { sx: ring.x + ring.r * 0.54, sy: ring.y - ring.r * 0.835, sr: ring.r * 0.19 });

    if (glOK) {
      gl.viewport(0, 0, earthCanvas.width, earthCanvas.height);
      gl.uniform2f(uni.uRes, earthCanvas.width, earthCanvas.height);
      gl.uniform2f(uni.uOff, view.ox, view.oy);
      gl.uniform3fv(uni.uPos, view.pos); gl.uniform3fv(uni.uF, view.fwd); gl.uniform3fv(uni.uR, view.right); gl.uniform3fv(uni.uU, view.up);
      const g = earthCanvas.height / H;
      gl.uniform3f(uni.uRing, ring.x * g, (H - ring.y) * g, ring.r * g);
      gl.uniform1f(uni.uTan, view.tan); gl.uniform1f(uni.uRingA, ringIn);
      gl.uniform1f(uni.uTime, clock); gl.uniform1f(uni.uMap, mapReady); gl.uniform1f(uni.uGlow, 0.35 + 0.65 * settle);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.clearRect(0, 0, W, H);
    drawStars(settle);
    drawShips(dt, age, ringIn, still);
    drawRing(ringIn);
    layout(progress, still);
  }

  function drawStars(a) {
    const n = W < 700 ? 110 : stars.length;
    fx.fillStyle = '#fff';
    for (let i = 0; i < n; i++) {
      const s = stars[i];
      const x = (((s.x * 1.1 + clock * 0.0006 * s.z) % 1.1) - 0.05) * W;
      const y = (s.y - progress * 0.22 * s.z) * H;
      if (y < -4) continue;
      const sx = ((x - W * (0.5 + view.ox)) * 2 * view.tan) / H, sy = (-(y - H * (0.5 - view.oy)) * 2 * view.tan) / H;
      const rd = norm([0, 1, 2].map((j) => view.fwd[j] + view.right[j] * sx + view.up[j] * sy));
      const b = dot(view.pos, rd);
      const away = Math.sqrt(Math.max(0, dot(view.pos, view.pos) - b * b)) - 1;
      const k = b > 0 ? 1 : smooth(0.004, 0.05, away); // hidden by the Earth, lost in its glow
      if (k <= 0) continue;
      if (s.big) { fx.globalAlpha = 0.13 * a * k; fx.beginPath(); fx.arc(x, y, s.r * 3.6, 0, 7); fx.fill(); }
      fx.globalAlpha = s.a * a * k; fx.beginPath(); fx.arc(x, y, s.r, 0, 7); fx.fill();
    }
    fx.globalAlpha = 1;
  }

  function drawShips(dt, age, ringIn, still) {
    const small = W < 700, sat = { x: ring.sx, y: ring.sy };
    const seen = [];
    ships.forEach((ship, i) => {
      if (small && i % 3 === 2) return;
      ship.s += ship.v * dt;
      if (ship.s > ship.total) { ship.s = 0; ship.lit = 0; }
      const pos = along(ship, ship.s), p = project(pos);
      if (p.facing < 0.06 || p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) { ship.lit = 0; return; }
      const near = COAST.reduce((m, c) => Math.max(m, dot(c, pos)), -1) > Math.cos(1.05 * RAD) ? 1 : 0;
      const inside = Math.hypot(p.x - ring.x, p.y - ring.y) < ring.r && ringIn > 0.5 ? 1 : 0;
      const want = Math.max(inside, near * 0.62 * smooth(1.2, 2.2, age));
      ship.lit = still ? want : lerp(ship.lit, want, 1 - Math.exp(-dt * (want > ship.lit ? 5 : 1.6)));
      const ends = smooth(0, 0.5, ship.s) * smooth(0, 0.5, ship.total - ship.s);
      // Two ships never sit on top of each other.
      const crowd = seen.some((o) => Math.hypot(o.p.x - p.x, o.p.y - p.y) < clamp(p.s * 0.27, 7.5, 17) * 1.15) ? 0 : 1;
      ship.room = still || ship.room === undefined ? crowd : lerp(ship.room, crowd, 1 - Math.exp(-dt * 3));
      const q = ring.text; // and ships fade out before reaching the words
      const away = Math.hypot(Math.max(q.l - p.x, p.x - q.r, 0), Math.max(q.t - p.y, p.y - q.b, 0));
      const a = ship.lit * ends * ship.room * smooth(12, 44, away);
      if (a < 0.02) return;
      seen.push({ ship, pos, p, a, inside });
    });

    // Signals: each ship the satellite hears sends a small light up to it.
    fx.lineCap = 'round';
    seen.forEach(({ ship, p, a, inside }) => {
      const k = (ship.heard = still ? inside : lerp(ship.heard || 0, inside, 1 - Math.exp(-dt * 3)));
      if (k < 0.03 || ship.phase > 0.6) return;
      const dx = sat.x - p.x, dy = sat.y - p.y, d = Math.hypot(dx, dy);
      if (d < 14) return;
      const cx = (p.x + sat.x) / 2 - dy * 0.1, cy = (p.y + sat.y) / 2 - Math.abs(dx) * 0.12 - d * 0.05;
      const g = fx.createLinearGradient(p.x, p.y, sat.x, sat.y);
      g.addColorStop(0, 'rgba(126,168,255,.05)'); g.addColorStop(1, 'rgba(126,168,255,.34)');
      fx.globalAlpha = k * a * 0.5; fx.strokeStyle = g; fx.lineWidth = 0.8;
      fx.beginPath(); fx.moveTo(p.x, p.y); fx.quadraticCurveTo(cx, cy, sat.x, sat.y); fx.stroke();
      const t = (clock * 0.2 + ship.phase) % 1, u = 1 - t;
      fx.globalAlpha = k * a * Math.sin(Math.PI * t) * 0.95; fx.fillStyle = '#CFE0FF';
      fx.beginPath(); fx.arc(u * u * p.x + 2 * u * t * cx + t * t * sat.x, u * u * p.y + 2 * u * t * cy + t * t * sat.y, 1.35, 0, 7); fx.fill();
    });

    seen.sort((m, n) => m.p.y - n.p.y).forEach(({ ship, p, a }) => {
      const L = clamp(p.s * 0.27, 7.5, 17) * ship.size * (small ? 0.85 : 1);
      const ahead = project(along(ship, ship.s + 0.05));
      const ang = Math.atan2(ahead.y - p.y, ahead.x - p.x);
      // Wake: follows the course already sailed.
      let q = p;
      const step = (L * 3.6) / p.s / 9;
      for (let j = 1; j <= 9; j++) {
        const r = project(along(ship, Math.max(0, ship.s - j * step)));
        fx.globalAlpha = a * 0.5 * Math.pow(1 - j / 10, 1.6);
        fx.strokeStyle = '#8DB2FF'; fx.lineWidth = L * (0.13 + j * 0.022);
        fx.lineCap = 'butt';
        fx.beginPath(); fx.moveTo(q.x, q.y); fx.lineTo(r.x, r.y); fx.stroke();
        q = r;
      }
      const G = L * 2.4;
      fx.globalAlpha = a * 0.6; fx.globalCompositeOperation = 'lighter';
      fx.drawImage(glow, p.x - G / 2, p.y - G / 2, G, G);
      fx.globalCompositeOperation = 'source-over';
      hull(p.x, p.y, ang, L, a);
    });
    names(seen, dt, still);
    fx.globalAlpha = 1;
  }

  // A few ships say what they are, the way AIS does. Never more than fit without touching.
  function names(seen, dt, still) {
    const small = W < 700, max = small ? 1 : 3, boxes = [[ring.sx - ring.sr - 10, ring.sy - ring.sr - 10, ring.sx + ring.sr + 10, ring.sy + ring.sr + 10]];
    fx.font = `600 ${small ? 10.5 : 11.5}px ${getComputedStyle(root).fontFamily}`;
    fx.textBaseline = 'middle';
    seen.sort((m, n) => n.ship.tag - m.ship.tag || m.ship.phase - n.ship.phase).forEach(({ ship, p, a, inside }) => {
      const w = fx.measureText(ship.type).width, x = p.x + 17, y = p.y - 15;
      const box = [x - 8, y - 12, x + w + 10, y + 12];
      const hits = (b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1];
      const clear = [box[0], box[2]].every((bx) => [box[1], box[3]].every((by) => Math.hypot(bx - ring.x, by - ring.y) < ring.r * 0.95));
      const free = inside && clear && boxes.length <= max && x + w < W - 16 && !boxes.some(hits) &&
        !seen.some((o) => o.ship !== ship && o.p.x > box[0] - 6 && o.p.x < box[2] + 6 && o.p.y > box[1] - 5 && o.p.y < box[3] + 5);
      if (free) boxes.push([box[0] - 30, box[1] - 26, box[2] + 30, box[3] + 26]);
      ship.tag = still ? +free : lerp(ship.tag, free ? 1 : 0, 1 - Math.exp(-dt * (free ? 3 : 6)));
      if (ship.tag < 0.02) return;
      fx.globalAlpha = ship.tag * a * 0.55; fx.strokeStyle = '#A9C4FF'; fx.lineWidth = 1;
      fx.beginPath(); fx.moveTo(p.x + 5, p.y - 5); fx.lineTo(x - 4, y + 1); fx.stroke();
      fx.globalAlpha = ship.tag * a; fx.fillStyle = '#EAF1FB';
      fx.fillText(ship.type, x, y);
    });
  }

  // The ring is the logo itself: a true circle, the small one at one o'clock, one weight, flat blue.
  function drawRing(a) {
    fx.globalAlpha = a; fx.strokeStyle = '#2E61D3'; fx.lineWidth = clamp(ring.r * 0.05, 3, 11);
    fx.beginPath(); fx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); fx.stroke();
    fx.beginPath(); fx.arc(ring.sx, ring.sy, ring.sr, 0, Math.PI * 2); fx.stroke();
    fx.globalAlpha = 1;
  }

  /* ---------- text and hand-over to the light chapters ---------- */
  const BEATS = [[-1, 0.13], [0.2, 0.44], [0.52, 2]];
  function layout(p, still) {
    if (still) return;
    beats.forEach((el, i) => {
      const [a, b] = BEATS[i];
      const inn = i ? smooth(a, a + 0.08, p) : 1, out = i < 2 ? smooth(b - 0.07, b, p) : 0;
      const o = inn * (1 - out);
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(0,${((1 - inn) * 36 - out * 36).toFixed(1)}px,0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    });
    if (hint) hint.style.opacity = (1 - smooth(0.01, 0.07, p)).toFixed(3);
    if (horizon) horizon.style.opacity = smooth(0.84, 0.87, p).toFixed(3);
    if (horizon) horizon.style.transform = `translate3d(-50%,${((1 - smooth(0.84, 1, p)) * 100).toFixed(2)}%,0)`;
  }

  /* ---------- life cycle ---------- */
  function tick(now) {
    raf = 0;
    if (dead) return;
    draw(now);
    if (visible && !document.hidden && !reduced.matches) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  const ro = new ResizeObserver(resize);
  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.want = 1;
  };
  const onLeave = () => { mouse.want = 0; };
  const onLost = (e) => { e.preventDefault(); glOK = false; };
  const onBack = () => { glOK = setupGL(); upload(); };
  const onMode = () => { root.classList.toggle('mo-still', reduced.matches); if (reduced.matches) beats.concat(horizon).forEach((el) => el && el.removeAttribute('style')); resize(); wake(); };

  glOK = setupGL();
  root.classList.toggle('mo-nogl', !glOK);
  root.classList.toggle('mo-still', reduced.matches);
  img.src = opts.earth;
  resize(); progress = target;
  if (document.fonts) document.fonts.ready.then(() => { if (!dead) resize(); });
  io.observe(stage); ro.observe(stage);
  addEventListener('scroll', readScroll, { passive: true });
  stage.addEventListener('pointermove', onMove); stage.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', onMode);
  earthCanvas.addEventListener('webglcontextlost', onLost); earthCanvas.addEventListener('webglcontextrestored', onBack);
  requestAnimationFrame(() => root.classList.add('mo-in'));
  wake();

  return function destroy() {
    dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
    removeEventListener('scroll', readScroll);
    stage.removeEventListener('pointermove', onMove); stage.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', wake);
    reduced.removeEventListener('change', onMode);
    earthCanvas.removeEventListener('webglcontextlost', onLost); earthCanvas.removeEventListener('webglcontextrestored', onBack);
    root.classList.remove('mo-in');
  };
}
