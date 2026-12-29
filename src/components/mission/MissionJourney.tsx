"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import "./mission-journey.css";
import { NOW, steps } from "./journey-data";
// @ts-ignore -- plain JavaScript modules, no type files
import { createJourney } from "./journey.js";
// @ts-ignore
import { createSatellite } from "./journey-satellite.js";

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
  </svg>
);

export function MissionJourney() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const journey = useRef<{ go: (i: number) => void; destroy: () => void } | null>(null);
  const [now, setNow] = useState(0);
  const [picked, setPicked] = useState<number[]>(() => steps.map(() => 0));

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    const satellite = createSatellite(canvas.current, {
      faces: "/images/mission/lisat-01-faces-small.webp",
      onReady: () => root.current?.classList.add("mj-ready"),
    });
    const made = createJourney(root.current, { satellite, onStep: setNow });
    journey.current = made;
    return () => { made.destroy(); satellite?.destroy(); };
  }, []);

  const go = (i: number) => journey.current?.go(i);
  const pick = (step: number, photo: number) => setPicked((all) => all.map((p, i) => (i === step ? photo : p)));
  const onKey = (e: KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: steps.length - 1 };
    const to = keys[e.key];
    if (to === undefined || to < 0 || to >= steps.length) return;
    e.preventDefault();
    go(to);
    root.current?.querySelectorAll<HTMLButtonElement>(".mj-date")[to]?.focus({ preventScroll: true });
  };

  return (
    <section ref={root} id="journey" className="mj" aria-labelledby="mj-title">
      <div className="mj-track" style={{ "--mj-steps": steps.length } as CSSProperties}>
        <div className="mj-view">
          <header className="mj-head">
            <p className="mj-label">The journey</p>
            <h2 className="mj-title" id="mj-title">From an idea to orbit.</h2>
          </header>

          <div className="mj-scene">
            <canvas className="mj-back" aria-hidden="true" />
            <ol className="mj-cards">
              {steps.map((step, i) => {
                const on = i === now;
                return (
                  <li key={step.date} className={`mj-card${on ? " mj-on" : ""}`}>
                    <div className="mj-photo">
                      {step.photos.map((photo, n) => (
                        <Image key={photo.src} src={photo.src} alt={photo.alt} fill sizes="(min-width: 700px) 400px, 66vw"
                          className={n === picked[i] ? "mj-shown" : ""} aria-hidden={n !== picked[i]} draggable={false} />
                      ))}
                      <div className="mj-foot">
                        <p className="mj-caption">{step.photos[picked[i]].caption}</p>
                        {step.photos.length > 1 && (
                        <div className="mj-thumbs" role="group" aria-label={`Photos, ${step.date}`}>
                          {step.photos.map((photo, n) => (
                            <button key={photo.src} type="button" tabIndex={on ? 0 : -1} aria-pressed={n === picked[i]}
                              aria-label={photo.caption} onClick={() => pick(i, n)}>
                              <Image src={photo.src} alt="" fill sizes="64px" draggable={false} />
                            </button>
                          ))}
                        </div>
                      )}
                      </div>
                    </div>
                    <div className="mj-text">
                      <p className="mj-when">{step.date}{i === NOW && <span>We are here</span>}</p>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                      {step.link && (
                        <Link href={step.link.href} tabIndex={on ? 0 : -1}
                          {...(step.link.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                          {step.link.label}<Arrow />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            <canvas className="mj-front" aria-hidden="true" />
            <canvas ref={canvas} className="mj-craft" aria-hidden="true" />
          </div>

          <nav className="mj-rail" aria-label="Steps of the journey" onKeyDown={onKey}>
            <button type="button" className="mj-arrow mj-prev" aria-label="Previous step" disabled={now === 0} onClick={() => go(now - 1)}><Arrow /></button>
            <div className="mj-dates">
              {steps.map((step, i) => (
                <button key={step.date} type="button" className={`mj-date${i <= now ? " mj-past" : ""}${i > NOW ? " mj-next" : ""}`}
                  aria-current={i === now ? "step" : undefined} aria-label={`${step.date}: ${step.title}`} onClick={() => go(i)}>
                  <span>{step.short}</span>
                </button>
              ))}
            </div>
            <button type="button" className="mj-arrow" aria-label="Next step" disabled={now === steps.length - 1} onClick={() => go(now + 1)}><Arrow /></button>
          </nav>
        </div>
      </div>
    </section>
  );
}
