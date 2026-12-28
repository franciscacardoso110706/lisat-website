/*
 * LISAT · the real satellite in 3D.
 * Its four sides and top plate are photographs of LISAT-01, straightened and placed on a model
 * with the same proportions (100 x 100 x 113.5 mm, rails included). No dependencies; needs WebGL2.
 *
 *   const sat = createSatellite(canvas, { faces: '/images/home/lisat-01-faces.webp', onReady });
 *   sat.scroll(0..1); sat.spin(degreesPerSecond); sat.destroy();
 */
export function createSatellite(canvas, { faces, onReady }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- model, in millimetres ---------- */
  const data = []; // position, normal, uv, material
  const PHOTO = 0, RAIL = 1, BOARD = 2, METAL = 3, RED = 4, DARK = 5;
  const quad = (a, b, c, d, n, mat, uv = [[0, 0], [0, 0], [0, 0], [0, 0]]) =>
    [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([p, i]) => data.push(...p, ...n, ...uv[i], mat));

  // Sides. Seen from outside, each one's right-hand neighbour is the next in the list.
  const AW = 2400, AH = 1993, FW = 800, FH = 993;
  const SIDES = [
    { n: [0, 0, 1], r: [1, 0, 0], at: [0, 0] }, // solar cells
    { n: [1, 0, 0], r: [0, 0, -1], at: [800, 0] },
    { n: [0, 0, -1], r: [-1, 0, 0], at: [1600, 0] },
    { n: [-1, 0, 0], r: [0, 0, 1], at: [0, 993] },
  ];
  const HALF = 41.6, OUT = 51.2, LOW = 6.5, TOP = 101.5, STRIP = 109.6;
  SIDES.forEach(({ n, r, at }) => {
    const p = (x, y, z) => [r[0] * x + n[0] * z, y, r[2] * x + n[2] * z];
    const u = (px) => (at[0] + px) / AW, v = (px) => (at[1] + px) / AH, split = FH - 916, e = 4;
    quad(p(-HALF, LOW, OUT), p(HALF, LOW, OUT), p(HALF, TOP, OUT), p(-HALF, TOP, OUT), n, PHOTO,
      [[u(e), v(FH - 3)], [u(FW - e), v(FH - 3)], [u(FW - e), v(split)], [u(e), v(split)]]);
    quad(p(-HALF, TOP, 49.8), p(HALF, TOP, 49.8), p(HALF, STRIP, 49.8), p(-HALF, STRIP, 49.8), n, PHOTO,
      [[u(e), v(split - 6)], [u(FW - e), v(split - 6)], [u(FW - e), v(9)], [u(e), v(9)]]);
    // Edges of the circuit board, and the thin side of the top plate.
    const l = r.map((x) => -x);
    quad(p(HALF, LOW, OUT), p(HALF, LOW, 49.4), p(HALF, TOP, 49.4), p(HALF, TOP, OUT), r, BOARD);
    quad(p(-HALF, LOW, 49.4), p(-HALF, LOW, OUT), p(-HALF, TOP, OUT), p(-HALF, TOP, 49.4), l, BOARD);
    quad(p(-HALF, TOP, OUT), p(HALF, TOP, OUT), p(HALF, TOP, 49), p(-HALF, TOP, 49), [0, 1, 0], BOARD);
    quad(p(-HALF, LOW, 40), p(HALF, LOW, 40), p(HALF, LOW, OUT), p(-HALF, LOW, OUT), [0, -1, 0], BOARD);
    quad(p(-39.5, STRIP - 0.4, 50), p(39.5, STRIP - 0.4, 50), p(39.5, 111, 50), p(-39.5, 111, 50), n, METAL);
  });

  // Top plate: a cross, because the rails take the four corners.
  const tuv = (x, z) => [(800 + ((50 - z) / 100) * 1000) / AW, (993 + ((x + 50) / 100) * 1000) / AH];
  const plate = (x0, x1, z0, z1) => quad([x0, 111, z1], [x1, 111, z1], [x1, 111, z0], [x0, 111, z0], [0, 1, 0], PHOTO, [tuv(x0, z1), tuv(x1, z1), tuv(x1, z0), tuv(x0, z0)]);
  plate(-39.5, 39.5, -49.6, 49.6); plate(-49.6, -39.5, -39.5, 39.5); plate(39.5, 49.6, -39.5, 39.5);
  quad([-49, 109, 49], [49, 109, 49], [49, 109, -49], [-49, 109, -49], [0, 1, 0], DARK);
  quad([-49, LOW, -49], [49, LOW, -49], [49, LOW, 49], [-49, LOW, 49], [0, -1, 0], DARK);

  // Rails with a softened outer edge, and the switches on top of them.
  const column = (cx, cz, ring, y0, y1, mat, round) => {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [(a[1] - b[1]) / len, 0, (b[0] - a[0]) / len];
      quad([cx + a[0], y0, cz + a[1]], [cx + b[0], y0, cz + b[1]], [cx + b[0], y1, cz + b[1]], [cx + a[0], y1, cz + a[1]], n, mat);
    });
    for (let i = 1; i < ring.length - 1; i++) [ring[0], ring[i], ring[i + 1]].forEach((q) => data.push(cx + q[0], y1, cz + q[1], 0, 1, 0, 0, 0, mat));
    for (let i = 1; i < ring.length - 1; i++) [ring[0], ring[i + 1], ring[i]].forEach((q) => data.push(cx + q[0], y0, cz + q[1], 0, -1, 0, 0, 0, mat));
  };
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((-i / n) * 2 * Math.PI), r * Math.sin((-i / n) * 2 * Math.PI)]);
  const block = (h) => {
    const ring = [], c = 1.3;
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz], k) => {
      for (let i = 0; i <= 3; i++) {
        const t = ((k * 90 + (i / 3) * 90) * Math.PI) / 180;
        ring.push([sx * (h - c) + c * Math.sin(t), sz * (h - c) + c * Math.cos(t)]);
      }
    });
    return ring;
  };
  [[1, 1, RED], [1, -1, METAL], [-1, -1, RED], [-1, 1, METAL]].forEach(([sx, sz, mat]) => {
    const x = sx * 45.6, z = sz * 45.6;
    column(x, z, block(4.4), 0, 5.9, RAIL); column(x, z, block(4.4), 6.15, 101.9, RAIL); column(x, z, block(4.4), 102.15, 113.2, RAIL);
    column(x, z, block(4.25), 1, 112, DARK);
    if (mat === RED) column(x, z, circle(1.7, 20), 113, 115.6, RED);
    else { column(x, z, circle(2.3, 20), 113, 113.6, METAL); column(x, z, circle(1, 16), 113, 116.6, METAL); }
  });

  /* ---------- shaders ---------- */
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in float m;
  uniform mat4 uMVP; uniform mat3 uR; out vec3 vN; out vec3 vP; out vec2 vT; flat out int vM;
  void main(){ vec3 q=p-vec3(0.,56.7,0.); vN=uR*n; vP=uR*q; vT=t; vM=int(m+.5); gl_Position=uMVP*vec4(q,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vN; in vec3 vP; in vec2 vT; flat in int vM; uniform sampler2D uT; uniform vec3 uEye; uniform float uA; out vec4 o;
  void main(){
    vec3 n=normalize(vN), v=normalize(uEye-vP), r=reflect(-v,n);
    // A soft studio: large light above and to the left, bluish light coming back from the right.
    float key=max(dot(n,normalize(vec3(-.45,.75,.62))),0.), fill=max(dot(n,normalize(vec3(.9,.15,.5))),0.);
    vec3 light=vec3(.5,.52,.57)+vec3(.62,.61,.58)*key+vec3(.2,.24,.33)*fill;
    float band=smoothstep(.16,.0,abs(r.y-.34+r.x*.22)), sky=smoothstep(-.1,1.,r.y);
    vec3 c;
    if(vM==0){
      vec3 a=texture(uT,vT).rgb; float dark=1.-smoothstep(.05,.2,max(a.r,max(a.g,a.b)));
      c=a*mix(light*1.02,vec3(1.),n.y>.9?.62:0.);
      c+=dark*(vec3(.05,.1,.27)*(.35+.9*sky)+vec3(.2,.32,.62)*band*.75); // solar cells catch the light as it turns
      c+=(1.-dark)*vec3(.9,.95,1.)*band*(n.y>.9?.0:.07);
    }
    else if(vM==1) c=vec3(.2,.205,.225)*light+vec3(.5,.56,.68)*(band*.24+sky*.05);
    else if(vM==2) c=vec3(.66,.6,.34)*light;
    else if(vM==3) c=vec3(.6,.62,.67)*light+band*.35+sky*.12;
    else if(vM==4) c=vec3(.86,.13,.17)*light+band*.2;
    else c=vec3(.07,.075,.09)*light;
    o=vec4(min(c,1.)*uA,uA);
  }`;
  // The shadow: the square footprint, blurred, on a ground a little below the satellite.
  const SVS = `#version 300 es
  uniform mat4 uVP; out vec2 q; void main(){ vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2)-.5; a=clamp(a,-.5,1.5); q=(a-.5)*2.*190.; gl_Position=uVP*vec4(q.x,-74.,q.y,1.); }`;
  const SFS = `#version 300 es
  precision highp float; in vec2 q; uniform float uYaw,uA,uLift; uniform vec2 uSize; out vec4 o;
  void main(){ float c=cos(uYaw),s=sin(uYaw); vec2 p=q-vec2(14.,-6.); p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
    vec2 e=abs(p)-vec2(34.); float d=length(max(e,0.))+min(max(e.x,e.y),0.);
    vec2 m=gl_FragCoord.xy/uSize; // fades out before the edge of the canvas
    float edge=smoothstep(0.,.2,m.x)*smoothstep(0.,.2,1.-m.x)*smoothstep(.07,.24,m.y);
    float a=(.34*(1.-smoothstep(-26.,46.,d))+.2*(1.-smoothstep(-10.,105.,d)))*uA*uLift*edge; o=vec4(vec3(.08,.16,.36)*a,a); }`;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.linkProgram(p);
    return { p, u: (n) => gl.getUniformLocation(p, n) };
  };
  const body = program(VS, FS), shade = program(SVS, SFS);
  const vao = gl.createVertexArray(), empty = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [[3, 0], [3, 12], [2, 24], [1, 32]].forEach(([size, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, off); });
  const count = data.length / 9;

  /* ---------- small matrices (column-major) ---------- */
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const rotX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const lens = (fov, aspect, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };

  /* ---------- motion ---------- */
  const RAD = Math.PI / 180, START = -52; // solar cells on the left, as in the photo
  let page = 0, pageNow = null, turn = 0, speed = 0, nudge = [0, 0], nudgeNow = [0, 0];
  let clock = 0, last = 0, born = 0, raf = 0, seen = false, ready = false, dead = false, drag = null;

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const calm = still.matches, ease = (k) => 1 - Math.exp(-dt * k);
    if (!born) born = now;
    const enter = calm ? 1 : 1 - Math.pow(1 - Math.min(1, (now - born) / 1500), 4);
    if (!calm) {
      clock += dt;
      if (pageNow === null) pageNow = page;
      pageNow += (page - pageNow) * ease(7);
      if (!drag) { turn += speed * dt; speed *= Math.exp(-dt * 1.5); }
      nudgeNow = nudgeNow.map((x, i) => x + (nudge[i] - x) * ease(4));
    } else pageNow = 0.5;
    const yaw = (START + (pageNow - 0.5) * 190 + turn + clock * 5 + nudgeNow[0] * 16 - (1 - enter) * 130) * RAD;
    const tilt = (17 + nudgeNow[1] * 7) * RAD, lean = Math.sin(clock * 0.55) * 1.2 * RAD;
    const lift = Math.sin(clock * 0.9) * 2.6 + (1 - enter) * 34;

    const g = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * g), h = Math.round(canvas.clientHeight * g);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const DIST = 560, spin = mul(rotZ(lean), rotY(yaw)), cam = mul(lens(20.5 * RAD, w / h, 100, 1200), mul(move(0, 5, -DIST), rotX(tilt)));
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(shade.p); gl.bindVertexArray(empty);
    gl.uniformMatrix4fv(shade.u('uVP'), false, cam); gl.uniform1f(shade.u('uYaw'), yaw); gl.uniform1f(shade.u('uA'), enter); gl.uniform2f(shade.u('uSize'), w, h); gl.uniform1f(shade.u('uLift'), 1 - lift * 0.012);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(body.p); gl.bindVertexArray(vao);
    const world = mul(move(0, lift, 0), spin);
    gl.uniformMatrix4fv(body.u('uMVP'), false, mul(cam, world));
    gl.uniformMatrix3fv(body.u('uR'), false, [spin[0], spin[1], spin[2], spin[4], spin[5], spin[6], spin[8], spin[9], spin[10]]);
    gl.uniform3f(body.u('uEye'), 0, Math.sin(tilt) * DIST, Math.cos(tilt) * DIST);
    gl.uniform1f(body.u('uA'), Math.min(1, enter * 1.6));
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  function tick(now) {
    raf = 0;
    if (dead || !ready) return;
    draw(now);
    if (seen && !document.hidden && !still.matches) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && ready && !dead && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  /* ---------- photographs ---------- */
  const tex = gl.createTexture(), img = new Image();
  img.onload = () => {
    if (dead) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    ready = true; onReady && onReady(); wake();
  };

  /* ---------- drag to turn ---------- */
  const down = (e) => { if (e.button) return; drag = { x: e.clientX, t: e.timeStamp }; speed = 0; canvas.setPointerCapture(e.pointerId); };
  const drift = (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) * 0.45, dt = Math.max(1, e.timeStamp - drag.t) / 1000;
    turn += dx; speed = Math.max(-260, Math.min(260, speed * 0.6 + (dx / dt) * 0.4)); drag = { x: e.clientX, t: e.timeStamp };
  };
  const up = () => { drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', drift);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const lost = (e) => { e.preventDefault(); ready = false; canvas.dispatchEvent(new Event('satellite-lost', { bubbles: true })); };
  canvas.addEventListener('webglcontextlost', lost);

  const near = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !img.src) img.src = faces; if (seen) wake(); }, { rootMargin: '150px' });
  near.observe(canvas);
  const size = new ResizeObserver(wake); size.observe(canvas);
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);

  return {
    scroll(p) { page = p; },
    look(x, y) { nudge = [x, y]; }, // -1..1, where the mouse is
    spin(v) { if (!still.matches) speed += v; },
    destroy() {
      dead = true; cancelAnimationFrame(raf); near.disconnect(); size.disconnect(); img.onload = null;
      document.removeEventListener('visibilitychange', wake); still.removeEventListener('change', wake);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', drift);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('webglcontextlost', lost);
    },
  };
}
