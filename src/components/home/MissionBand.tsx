"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./mission-band.css";
// @ts-ignore -- plain JavaScript module, no type file
import { createSatellite } from "./satellite.js";

const FACTS = [
  ["1U", "CubeSat"],
  ["10 × 10 × 10 cm", "Form factor"],
  ["AIS", "Payload"],
  ["3", "Ground stations"],
];

export function MissionBand() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "photo">("loading");

  useEffect(() => {
    const band = root.current, view = canvas.current;
    if (!band || !view) return;
    const satellite = createSatellite(view, { faces: "/images/home/lisat-01-faces.webp", onReady: () => setState("ready") });
    if (!satellite) { setState("photo"); return; }

    const more = band.querySelector<HTMLElement>(".mb-more")!;
    const onScroll = () => {
      const box = band.getBoundingClientRect();
      satellite.scroll((innerHeight - box.top) / (innerHeight + box.height));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = band.getBoundingClientRect();
      satellite.look(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
    };
    const onEnter = (e: PointerEvent) => { if (e.pointerType === "mouse") satellite.spin(200); };
    const onLeave = () => satellite.look(0, 0);
    const onGrab = () => band.classList.add("mb-turned");
    const onLost = () => setState("photo");

    // Without the text, the line rests in the middle of the band.
    const size = new ResizeObserver(() => {
      band.style.setProperty("--mb-rest", `${Math.round(more.offsetHeight / 2)}px`);
      onScroll();
    });
    size.observe(more);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    band.addEventListener("pointermove", onMove);
    band.addEventListener("pointerenter", onEnter);
    band.addEventListener("pointerleave", onLeave);
    view.addEventListener("pointerdown", onGrab);
    view.addEventListener("satellite-lost", onLost);
    return () => {
      satellite.destroy();
      size.disconnect();
      removeEventListener("scroll", onScroll);
      band.removeEventListener("pointermove", onMove);
      band.removeEventListener("pointerenter", onEnter);
      band.removeEventListener("pointerleave", onLeave);
      view.removeEventListener("pointerdown", onGrab);
      view.removeEventListener("satellite-lost", onLost);
    };
  }, []);

  return (
    <section ref={root} className={`mb mb-is-${state}`} aria-labelledby="mb-title">
      <div className="mb-inner">
        <div className="mb-sat">
          <canvas ref={canvas} role="img" aria-label="LISAT-01, the CubeSat, turning slowly" />
          {state === "photo" && <img src="/images/home/lisat-01-light.webp" alt="" />}
        </div>

        <div className="mb-copy">
          <div className="mb-head">
            <p className="mb-label">The mission</p>
            <h2 className="mb-line" id="mb-title">
              <span>One satellite.</span> <span>A whole ocean to listen to.</span>
            </h2>
          </div>
          <div className="mb-more">
            <p className="mb-text">
              LISAT-01 is a student-built CubeSat designed to receive and process AIS signals from space.
            </p>
            <Link className="mb-link" href="/mission/lisat-01">
              Explore the mission
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>

        <ul className="mb-facts">
          {FACTS.map(([value, label]) => (
            <li key={label}><strong>{value}</strong><span>{label}</span></li>
          ))}
        </ul>
        <p className="mb-hint" aria-hidden="true">Drag to turn</p>
      </div>
    </section>
  );
}
