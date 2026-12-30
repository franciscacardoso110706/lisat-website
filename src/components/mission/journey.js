/*
 * LISAT · Mission · motion of the "From an idea to orbit" timeline.
 * Cards travel along an elliptical orbit. One step of scroll brings one card to the front and holds it there,
 * while LISAT-01 moves slowly along the orbit and only comes to the front at the end. Dates, arrows, side cards and sideways dragging all move the same scroll.
 */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const RAD = Math.PI / 180, GAP = 45, START = 164; // degrees between cards; where the satellite begins

export function createJourney(root, { satellite, onStep }) {
  const $ = (s) => root.querySelector(s);
  const track = $('.mj-track'), view = $('.mj-view'), head = $('.mj-head'), rail = $('.mj-rail'), title = $('.mj-title');
  const cards = [...root.querySelectorAll('.mj-card')], texts = cards.map((c) => c.querySelector('.mj-text'));
  const back = $('.mj-back'), front = $('.mj-front'), craft = $('.mj-craft');
  const bg = back.getContext('2d'), fg = front.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const N = cards.length, LAST = N - 1;
  let W = 0, H = 0, step = 1, cx = 0, cy = 0, rx = 0, ry = 0, ch = 0, craftSize = 0, titleEnd = 0, titleLow = 0;
  let at = 0, shown = -1, raf = 0, last = 0, seen = false, clock = 0, rush = 0, tilt = [0, 0], tiltNow = [0, 0], drag = null, moved = false;

  // The sky: far stars painted once per size, and nearer ones that move with the scroll and the mouse.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TINT = ['#ffffff', '#dbe7ff', '#a9c8fa', '#ffe9d2'];
  const stars = (n, big) => Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), r: big * (0.45 + rnd() * rnd() * 1.5), a: 0.25 + rnd() * 0.7, c: TINT[Math.floor(rnd() * 4)], d: 0.3 + rnd() * 0.7 }));
  const far = stars(420, 0.8), close = stars(70, 1.15), sky = document.createElement('canvas');
  let comet = null, words = { w: 0, y: 0 };
  const halo = document.createElement('canvas'); halo.width = halo.height = 64;
  { const h = halo.getContext('2d'), m = h.createRadialGradient(32, 32, 0, 32, 32, 32); m.addColorStop(0, 'rgba(170,200,255,.9)'); m.addColorStop(0.25, 'rgba(120,165,255,.28)'); m.addColorStop(1, 'rgba(90,140,255,0)'); h.fillStyle = m; h.fillRect(0, 0, 64, 64); }
  function paintSky(g) {
    sky.width = Math.round(W * g); sky.height = Math.round(H * g);
    const c = sky.getContext('2d'); c.scale(g, g);
    // A faint band of light from corner to corner, with more stars inside it.
    c.save(); c.translate(W * 0.5, H * 0.46); c.rotate(-0.42);
    const L = Math.hypot(W, H);
    [[0, 0.5, 0.17, '70,115,225'], [-0.26, 0.3, 0.13, '96,92,214'], [0.27, 0.34, 0.14, '52,140,225']].forEach(([x, w, al, rgb]) => {
      c.save(); c.translate(x * L, 0); c.scale(w * L, H * 0.24);
      const m = c.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, `rgba(${rgb},${al})`); m.addColorStop(0.5, `rgba(${rgb},${al * 0.35})`); m.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = m; c.fillRect(-1, -1, 2, 2); c.restore();
    });
    const dust = W < 700 ? 170 : 420;
    for (let i = 0; i < dust; i++) {
      const y = (rnd() + rnd() + rnd() - 1.5) * H * 0.26; c.globalAlpha = 0.16 + rnd() * 0.4; c.fillStyle = TINT[i % 3];
      c.beginPath(); c.arc((rnd() - 0.5) * L, y, 0.35 + rnd() * 0.5, 0, 7); c.fill();
    }
    c.restore();
    far.slice(0, W < 700 ? 190 : 420).forEach((s) => { c.globalAlpha = s.a * 0.75; c.fillStyle = s.c; c.beginPath(); c.arc(s.x * W, s.y * H, s.r, 0, 7); c.fill(); });
    // The edge of the Earth, below the dates.
    c.globalAlpha = 1;
    const R = Math.max(W * 1.7, 1100), top = H - (W < 700 ? 92 : 102), ey = top + R;
    const air = c.createRadialGradient(W / 2, ey, R - 4, W / 2, ey, R + 120);
    air.addColorStop(0, 'rgba(96,150,255,.55)'); air.addColorStop(0.06, 'rgba(70,122,240,.3)'); air.addColorStop(0.35, 'rgba(46,97,211,.12)'); air.addColorStop(1, 'rgba(46,97,211,0)');
    c.fillStyle = air; c.fillRect(0, 0, W, H);
    const ground = c.createLinearGradient(0, top, 0, H); ground.addColorStop(0, '#12295a'); ground.addColorStop(0.35, '#0d1d3d'); ground.addColorStop(1, '#0a1527');
    c.fillStyle = ground; c.beginPath(); c.arc(W / 2, ey, R, 0, 7); c.fill();
    c.strokeStyle = 'rgba(150,190,255,.6)'; c.lineWidth = 1.2; c.stroke();
  }

  function measure() {
    W = view.clientWidth; H = view.clientHeight;
    const phone = W < 700;
    const top = head.offsetTop + head.offsetHeight + (phone ? 30 : 34);
    const bottom = H - rail.offsetTop + 10;
    // The words decide how much room is left for the photo.
    let cw = phone ? Math.min(W * 0.66, 300) : Math.min(400, W * 0.4);
    for (let i = 0; i < 3; i++) {
      root.style.setProperty('--mj-w', `${cw}px`);
      ch = cw / 1.6;
      const free = H - top - bottom - Math.max(...texts.map((t) => t.offsetHeight));
      if (ch <= free || cw <= 220) break;
      cw = Math.max(220, free * 1.6);
    }
    const tall = Math.max(...texts.map((t) => t.offsetHeight));
    const spare = Math.max(0, H - top - bottom - tall - ch);
    const middle = top + spare * 0.55 + ch / 2;
    words = { w: texts[0].offsetWidth / 2 + 10, y: middle + ch / 2 };
    cx = W / 2; rx = phone ? W * 0.88 : Math.max(cw * 1.42, Math.min(W * 0.5, 880));
    ry = Math.max(30, (middle - (phone ? top + 24 : head.offsetTop + head.offsetHeight * 0.62)) / 2);
    cy = middle - ry;
    craftSize = phone ? Math.min(170, H * 0.2) : clamp(H * 0.3, 170, 250);
    craft.style.width = craft.style.height = `${craftSize}px`;
    titleEnd = title.getBoundingClientRect().right - view.getBoundingClientRect().left;
    titleLow = head.offsetTop + head.offsetHeight - 6;
    step = (track.offsetHeight - view.offsetHeight) / LAST;
    [back, front].forEach((c) => {
      const g = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round(W * g); c.height = Math.round(H * g);
      c.getContext('2d').setTransform(g, 0, 0, g, 0, 0);
    });
    paintSky(Math.min(devicePixelRatio || 1, 2));
    draw(0);
  }

  const raw = () => clamp((view.getBoundingClientRect().top - track.getBoundingClientRect().top) / step, 0, LAST);
  // Each card holds at the front for more than half of its scroll, so a small movement never skips it.
  const held = (r) => { const i = Math.min(LAST - 1, Math.floor(r)); return i + smooth(0.27, 0.73, r - i); };
  const orbit = (deg) => { const t = deg * RAD; return { x: cx + rx * Math.sin(t), y: cy + ry * Math.cos(t), d: (1 + Math.cos(t)) / 2 }; };

  function draw(dt) {
    const calm = still.matches, goal = calm ? Math.round(raw()) : held(raw());
    const before = at;
    if (calm || !dt) at = goal;
    else {
      const move = (goal - at) * (1 - Math.exp(-dt * 7)), most = dt * Math.max(2.2, Math.abs(goal - at) * 1.6);
      at += clamp(move, -most, most);
      if (Math.abs(goal - at) < 0.0004) at = goal;
      clock += dt;
    }
    rush += ((dt ? Math.min(1, Math.abs(at - before) / dt / 1.6) : 0) - rush) * (dt ? 1 - Math.exp(-dt * 6) : 1);
    tiltNow = tiltNow.map((v, i) => v + (tilt[i] - v) * (dt ? 1 - Math.exp(-dt * 6) : 1));

    cards.forEach((card, i) => {
      const k = i - at, p = orbit(clamp(k, -3.5, 3.5) * GAP), near = 1 - Math.min(1, Math.abs(k));
      const a = 1 - smooth(1.15, 2.7, Math.abs(k)) - (1 - near) * 0.32;
      const s = 0.28 + 0.72 * Math.pow(p.d, 1.7);
      card.style.visibility = a > 0.01 ? 'visible' : 'hidden';
      card.style.opacity = clamp(a).toFixed(3);
      card.style.zIndex = Math.round(p.d * 100) + 10;
      card.style.transform = `translate3d(${(p.x).toFixed(2)}px,${(p.y).toFixed(2)}px,0) translate(-50%,${(-ch / 2).toFixed(1)}px) scale(${s.toFixed(4)})`;
      card.style.setProperty('--near', near.toFixed(3));
      card.style.setProperty('--say', smooth(0.62, 0.98, near).toFixed(3));
      card.style.setProperty('--tx', (tiltNow[0] * near).toFixed(3));
      card.style.setProperty('--ty', (tiltNow[1] * near).toFixed(3));
    });

    // LISAT-01 advances a little with each step. On the last one it comes to the front, over the Earth.
    const end = smooth(LAST - 1, LAST, at), drift = calm ? 0 : Math.sin(clock * 0.35) * 2 * (1 - end);
    const wait = W < 700 ? 155 : 138, angle = lerp(lerp(START, wait, clamp(at / (LAST - 1))), 0, end);
    const spot = orbit(angle + drift), size = (0.56 + 0.44 * spot.d) * (1 - 0.14 * end), float = calm ? 0 : Math.sin(clock * 0.9) * 5;
    craft.style.transform = `translate3d(${spot.x.toFixed(2)}px,${(spot.y + float - ch * 0.03 * end).toFixed(2)}px,0) translate(-50%,-50%) scale(${size.toFixed(4)})`;
    craft.style.zIndex = front.style.zIndex = end > 0.05 ? 130 : Math.round(spot.d * 100) + 11;
    // It dims while it passes behind the title, so the words stay readable.
    craft.style.filter = spot.d < 0.5 && spot.y - craftSize * size * 0.36 < titleLow ? `opacity(${(0.2 + 0.8 * smooth(titleEnd, titleEnd + 90, spot.x - (craftSize * size) / 3)).toFixed(2)})` : 'none';
    satellite && satellite.scroll(at / LAST);

    paint(angle + drift, end, spot, craftSize * size, dt);
    root.style.setProperty('--go', (at / LAST).toFixed(4));
    const now = Math.round(at);
    if (now !== shown) { if (dt && shown >= 0 && !calm) comet = { t: 0, x: 0.55 + rnd() * 0.35, y: 0.1 + rnd() * 0.18 }; shown = now; onStep && onStep(now); }
  }

  function paint(angle, end, spot, size, dt) {
    bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
    bg.drawImage(sky, 0, 0, W, H);
    const low = H - (W < 700 ? 110 : 150);
    close.slice(0, W < 700 ? 34 : 70).forEach((s) => {
      const x = ((((s.x - at * 0.06 * s.d - tiltNow[0] * 0.008 * s.d) % 1) + 1) % 1) * W, y = s.y * low - tiltNow[1] * 7 * s.d;
      bg.fillStyle = s.c;
      // Quieter behind the words.
      const quiet = Math.abs(x - cx) < words.w && y > words.y ? 0.25 : 1;
      if (s.r > 1.05) { bg.globalAlpha = s.a * 0.55 * quiet; bg.drawImage(halo, x - s.r * 7, y - s.r * 7, s.r * 14, s.r * 14); }
      bg.globalAlpha = s.a * quiet; bg.beginPath(); bg.arc(x, y, s.r, 0, 7); bg.fill();
    });
    bg.globalAlpha = 1;
    if (comet) { // one shooting star each time the step changes
      comet.t += dt / 1.1;
      if (comet.t >= 1) comet = null;
      else {
        const x = (comet.x - comet.t * 0.3) * W, y = (comet.y + comet.t * 0.16) * H, tx = x + W * 0.09, ty = y - H * 0.048, m = bg.createLinearGradient(x, y, tx, ty), a = Math.sin(comet.t * Math.PI) * 0.85;
        m.addColorStop(0, `rgba(235,243,255,${a})`); m.addColorStop(1, 'rgba(143,176,255,0)');
        bg.strokeStyle = m; bg.lineWidth = 1.8; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(tx, ty); bg.stroke();
      }
    }
    // The orbit, brighter where it is closer.
    const g = bg.createLinearGradient(0, cy - ry, 0, cy + ry);
    g.addColorStop(0, 'rgba(143,176,255,.2)'); g.addColorStop(1, 'rgba(143,176,255,.5)');
    bg.strokeStyle = g; bg.lineWidth = 2; bg.beginPath(); bg.ellipse(cx, cy, rx, ry, 0, 0, 7); bg.stroke();
    // The orbit fades out behind the title.
    const t = titleEnd + 24, b = head.offsetTop + head.offsetHeight - 24;
    bg.globalCompositeOperation = 'destination-out'; bg.fillStyle = 'rgba(0,0,0,.24)'; for (let i = 0; i < 16; i++) bg.fillRect(0, 0, t + i * 9, b + i * 4); bg.globalCompositeOperation = 'source-over';
    // The trail behind the satellite grows when it speeds up.
    const long = (46 + 110 * rush) * (1 - end * 0.55), parts = 46;
    for (let i = 0; i < parts; i++) {
      const a = orbit(angle + (long * i) / parts), b = orbit(angle + (long * (i + 1)) / parts), c = Math.cos((angle + (long * i) / parts) * RAD) > 0 ? fg : bg;
      const f = 1 - i / parts;
      c.strokeStyle = `rgba(${Math.round(111 + 70 * f)},${Math.round(150 + 55 * f)},255,${(f * f * 0.95 * (1 - end)).toFixed(3)})`;
      c.lineCap = 'butt'; c.lineWidth = (1.2 + 4.4 * f) * (0.55 + 0.6 * a.d); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    // Blue light around the satellite.
    const c = spot.d > 0.5 ? fg : bg, glow = c.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, size * 0.85);
    glow.addColorStop(0, `rgba(96,146,255,${0.62 - 0.3 * end})`); glow.addColorStop(0.4, `rgba(70,120,240,${0.26 - 0.12 * end})`); glow.addColorStop(1, 'rgba(46,97,211,0)');
    c.fillStyle = glow; c.fillRect(spot.x - size, spot.y - size, size * 2, size * 2);
    if (!satellite) { const p = orbit(angle); fg.fillStyle = '#fff'; fg.beginPath(); fg.arc(p.x, p.y, 4 + 5 * p.d, 0, 7); fg.fill(); }
  }

  function tick(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(dt);
    if (seen && !document.hidden && !still.matches) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  const top = (i) => track.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(view).top) || 0) + i * step;
  function go(i, how) { scrollTo({ top: top(clamp(i, 0, LAST)) + 1, behavior: how || (still.matches ? 'auto' : 'smooth') }); }

  // Sideways dragging, with a finger or the mouse. Up and down is still the normal page scroll.
  const down = (e) => { if (e.button || e.target.closest('a,button')) return; drag = { x: e.clientX, y: e.clientY, from: raw(), on: false }; moved = false; };
  const move = (e) => {
    if (e.pointerType === 'mouse' && !drag) {
      const b = view.getBoundingClientRect(); tilt = [((e.clientX - b.left) / W) * 2 - 1, ((e.clientY - b.top) / H) * 2 - 1];
    }
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) { if (Math.abs(dx) < 8) return; drag.on = true; moved = true; view.setPointerCapture(e.pointerId); root.classList.add('mj-dragging'); }
    go(drag.from - dx / (parseFloat(getComputedStyle(root).getPropertyValue('--mj-w')) * 0.95), 'auto');
    drag.dx = dx;
  };
  const up = () => {
    if (drag && drag.on) { const base = Math.round(drag.from); go(Math.abs(drag.dx) > 40 ? base - Math.sign(drag.dx) * Math.max(1, Math.round(Math.abs(raw() - drag.from))) : base); }
    drag = null; root.classList.remove('mj-dragging');
  };
  const leave = () => { tilt = [0, 0]; };
  const click = (e) => {
    if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); return; }
    const card = e.target.closest('.mj-card'), i = cards.indexOf(card);
    if (i >= 0 && i !== shown) { e.preventDefault(); e.stopPropagation(); go(i); }
  };
  const keep = (e) => e.preventDefault();
  view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move);
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', leave);
  view.addEventListener('click', click, true); view.addEventListener('dragstart', keep);

  root.classList.add('mj-live');
  const size = new ResizeObserver(measure); size.observe(view); size.observe(head);
  const near = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: '100px' }); near.observe(track);
  const scrolled = () => { if (still.matches) draw(0); };
  addEventListener('scroll', scrolled, { passive: true });
  document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);
  document.fonts && document.fonts.ready.then(() => W && measure());
  measure();

  return {
    go,
    destroy() {
      cancelAnimationFrame(raf); seen = false; size.disconnect(); near.disconnect(); removeEventListener('scroll', scrolled);
      document.removeEventListener('visibilitychange', wake); still.removeEventListener('change', wake);
      view.removeEventListener('pointerdown', down); view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerup', up); view.removeEventListener('pointercancel', up); view.removeEventListener('pointerleave', leave);
      view.removeEventListener('click', click, true); view.removeEventListener('dragstart', keep);
      root.classList.remove('mj-live');
    },
  };
}
