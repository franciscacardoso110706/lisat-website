/* LISAT · Press page. Adds the interaction to markup that is already on the page:
   the Earth in the opening, the filters, the expandable list, the fact squares and "Copy text".
   Call createPressPage(rootElement). It returns a function that removes everything it added. */
export function createPressPage(root) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const off = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); off.push(() => el.removeEventListener(ev, fn, opt)); };
  const $$ = (s, el = root) => Array.from(el.querySelectorAll(s));

  /* Reveal once, as each block enters the screen */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("pr-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
  $$("[data-reveal]").forEach((el) => (reduce ? el.classList.add("pr-in") : io.observe(el)));
  off.push(() => io.disconnect());

  /* ---------- List: open / close ---------- */
  const items = $$(".pr-item");
  const openItem = (li, open) => {
    li.classList.toggle("pr-open", open);
    li.querySelector(".pr-item-btn").setAttribute("aria-expanded", String(open));
  };
  items.forEach((li) => on(li.querySelector(".pr-item-btn"), "click", () => openItem(li, !li.classList.contains("pr-open"))));

  /* ---------- Filters: type tiles + years ---------- */
  let type = "all", year = "all";
  const tiles = $$(".pr-tile"), years = $$(".pr-year");
  const empty = root.querySelector(".pr-empty");
  const apply = () => {
    let shown = 0, i = 0;
    items.forEach((li) => {
      const ok = (type === "all" || li.dataset.type === type) && (year === "all" || li.dataset.year === year);
      if (!ok) { li.hidden = true; openItem(li, false); return; }
      li.hidden = false; shown++;
      if (!reduce) {
        li.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, delay: 60 * i++, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
      }
    });
    if (empty) empty.hidden = shown > 0;
  };
  tiles.forEach((t) => on(t, "click", () => {
    type = t.dataset.type;
    tiles.forEach((x) => x.setAttribute("aria-pressed", String(x === t)));
    apply();
  }));
  years.forEach((b) => on(b, "click", () => {
    year = b.dataset.year;
    years.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    apply();
  }));

  /* ---------- Earth in the opening: cover the section and keep Lisbon in view ---------- */
  const earth = root.querySelector(".pr-earth"), earthIn = root.querySelector(".pr-earth-in");
  if (earth && earthIn) {
    const LX = 0.737, LY = 0.464, AR = 2400 / 1350;
    const fit = () => {
      const W = earth.clientWidth, H = earth.clientHeight, narrow = W < 860;
      /* wide screens: cover the section; phones: a wide crop on top, Lisbon above the title */
      const w = narrow ? W * 2.4 : Math.max(W, H * AR) * 1.06, h = w / AR;
      const x = Math.min(0, Math.max(W - w, W * (narrow ? 0.7 : 0.74) - w * LX));
      const y = narrow ? Math.min(0, 210 - h * LY) : Math.min(0, Math.max(H - h, H * 0.42 - h * LY));
      Object.assign(earthIn.style, { width: w + "px", height: h + "px", left: x + "px", top: y + "px" });
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(earth); off.push(() => ro.disconnect());
    if (!reduce && matchMedia("(pointer: fine)").matches) {
      let raf = 0;
      on(root.querySelector(".pr-hero"), "pointermove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = earth.getBoundingClientRect();
          const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
          earth.style.setProperty("--px", (-dx * 18).toFixed(1) + "px");
          earth.style.setProperty("--py", (-dy * 12).toFixed(1) + "px");
        });
      });
    }
  }

  /* ---------- Fact squares: turn over to show the source ---------- */
  $$(".pr-fact-in").forEach((box) => {
    const front = box.querySelector(".pr-front"), link = box.querySelector(".pr-back a"), back = box.querySelector(".pr-fact-close");
    const set = (open) => {
      box.classList.toggle("pr-flip", open);
      front.setAttribute("aria-expanded", String(open));
      link.tabIndex = back.tabIndex = open ? 0 : -1;
      front.tabIndex = open ? -1 : 0;
      (open ? link : front).focus({ preventScroll: true });
    };
    on(front, "click", () => set(true));
    on(back, "click", () => set(false));
  });

  /* ---------- Copy the short description ---------- */
  const toast = root.querySelector(".pr-toast");
  $$("[data-copy]").forEach((btn) => on(btn, "click", async () => {
    const text = root.querySelector(btn.dataset.copy).innerText.trim();
    try { await navigator.clipboard.writeText(text); }
    catch {
      const r = document.createRange(); r.selectNodeContents(root.querySelector(btn.dataset.copy));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand("copy"); s.removeAllRanges();
    }
    if (toast) { toast.classList.add("pr-show"); setTimeout(() => toast.classList.remove("pr-show"), 1800); }
  }));

  /* ---------- Night sky: same stars as the Updates page ---------- */
  $$(".pr-stars").forEach((cv) => off.push(stars(cv, reduce)));

  /* ---------- Photo settles slowly when it comes into view ---------- */
  $$(".pr-photo").forEach((sec) => {
    if (reduce) return;
    const pio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { sec.classList.add("pr-seen"); pio.disconnect(); } }, { threshold: 0.15 });
    pio.observe(sec); off.push(() => pio.disconnect());
  });

  return () => off.forEach((f) => f());
}

function stars(cv, still) {
  const ctx = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const list = Array.from({ length: 260 }, () => {
    const big = rnd() > 0.88;
    return { x: rnd(), y: rnd(), r: big ? 1.5 + rnd() * 0.6 : 0.5 + rnd() * 0.75, a: big ? 0.95 : 0.3 + rnd() * 0.55, big, z: 0.4 + rnd() * 0.6, p: rnd() * 6.3 };
  });
  let W = 0, H = 0, raf = 0, live = false;
  const t0 = performance.now();
  const draw = (now) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    const n = Math.min(list.length, Math.round((W * H) / 5200));
    for (let i = 0; i < n; i++) {
      const s = list[i];
      const x = (((s.x * 1.1 + (still ? 0 : t * 0.0009 * s.z)) % 1.1) - 0.05) * W, y = s.y * H;
      const tw = s.big && !still ? 0.75 + 0.25 * Math.sin(t * 1.3 + s.p) : 1;
      if (s.big) { ctx.globalAlpha = 0.13 * s.a * tw; ctx.beginPath(); ctx.arc(x, y, s.r * 3.6, 0, 7); ctx.fill(); }
      ctx.globalAlpha = s.a * tw; ctx.beginPath(); ctx.arc(x, y, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  };
  const loop = (now) => { draw(now); if (live) raf = requestAnimationFrame(loop); };
  const ro = new ResizeObserver(size); ro.observe(cv);
  const io = new IntersectionObserver(([e]) => {
    const want = e.isIntersecting && !still;
    if (want && !live) { live = true; raf = requestAnimationFrame(loop); }
    if (!want) { live = false; cancelAnimationFrame(raf); }
  });
  io.observe(cv);
  return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
