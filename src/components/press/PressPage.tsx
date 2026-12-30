"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import "./press.css";
// @ts-ignore -- plain JavaScript module, no type file
import { createPressPage } from "./press.js";
import { pressItems, pressFacts, type PressItem } from "./press-data";

const IMG = "/images/updates/"; // photos already published on the site
const EARTH = "/images/press/earth-night.jpg"; // Earth at night, rendered from the Mission opening
const MAIL = "mailto:geral@lisat.space?subject=Press%20enquiry%20%E2%80%94%20LISAT";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fdate = (d: string) => { const [y, m, dd] = d.split("-"); return `${+dd} ${MON[+m - 1]} ${y}`; };
const title = (it: PressItem) => it.titleEn ?? it.title; // English on the page; the original is shown as a labelled line
const TYPES: [string, string][] = [["all", "All stories"], ["News", "News"], ["Radio", "Radio"], ["Institutional", "Institutional"]];

/* Decorative circles on the Latest story card (viewBox 600 x 600) */
const CX = 300, CY = 300, R = 240, MOON = -50;
const rad = (a: number) => (a * Math.PI) / 180;
const moon = { x: (CX + R * Math.cos(rad(MOON))).toFixed(1), y: (CY + R * Math.sin(rad(MOON))).toFixed(1) };

const Arrow = () => (
  <svg className="pr-arrow" viewBox="0 0 18 12" aria-hidden="true"><path d="M0 6h16M11 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);
const Out = () => (
  <svg className="pr-arrow pr-arrow-out" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10L10 2M4 2h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);
const RingDeco = () => (
  <svg viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="240" /><circle cx="300" cy="300" r="170" /><circle className="pr-c-moon" cx={moon.x} cy={moon.y} r="26" /></svg>
);
const ROUTES = [
  { name: "Press & media", text: "Interviews, images and information about the team or LISAT-01.", subject: "Press enquiry — LISAT" },
  { name: "Partnerships & sponsorship", text: "For companies, labs and institutions that want to support the mission.", subject: "Partnership proposal — LISAT" },
  { name: "Join the team", text: "For students who want to work on the satellite, in any department.", subject: "Joining LISAT" },
];
const v = (o: Record<string, string>) => o as React.CSSProperties;

export function PressPage() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => (root.current ? createPressPage(root.current) : undefined), []);

  const order = [...pressItems].sort((a, b) => b.date.localeCompare(a.date));
  const latest = order[0];
  const outlets = Array.from(new Set(order.map((i) => i.outlet)));
  const years = Array.from(new Set(order.map((i) => i.date.slice(0, 4)))).reverse();

  return (
    <div ref={root} className="pr" id="press">
      {/* Hero */}
      <section className="pr-sec pr-hero pr-night tone-void" aria-labelledby="pr-title">
        {/* Earth at night over Portugal, the same view as the Mission opening, with a signal going out from Lisbon */}
        <div className="pr-earth" aria-hidden="true">
          <div className="pr-earth-in">
            <img className="pr-earth-img" src={EARTH} alt="" width={2400} height={1350} />
            {/* A signal going out from Lisbon across the ocean */}
            <svg className="pr-orbit-svg" viewBox="0 0 2400 1350" preserveAspectRatio="none" aria-hidden="true"><g className="pr-waves" transform="translate(1769 626) rotate(-18) scale(1 .62)"><circle className="pr-wave" r="900" style={v({ "--i": "0" })} /><circle className="pr-wave" r="900" style={v({ "--i": "1" })} /><circle className="pr-wave" r="900" style={v({ "--i": "2" })} /><circle className="pr-wave" r="900" style={v({ "--i": "3" })} /></g></svg>
            <span className="pr-lisbon"><i /><i /><b>Lisbon</b></span>
          </div>
        </div>
        <div className="pr-wrap">
          <div data-reveal>
            <p className="pr-label pr-up">Press</p>
            <h1 className="pr-title" id="pr-title">
              <span className="pr-row"><span>LISAT</span></span>{" "}
              <span className="pr-row" style={v({ "--d": ".22s" })}><span><b>in the news.</b></span></span>
            </h1>
            <p className="pr-text pr-up" style={v({ "--d": ".5s" })}>Articles, radio and news about LISAT and LISAT-01, the satellite we’re building at Instituto Superior Técnico.</p>
            <div className="pr-btns pr-up" style={v({ "--d": ".65s" })}>
              <a className="pr-btn pr-btn-solid" href={MAIL}>Press enquiry <Arrow /></a>
              <a className="pr-btn pr-btn-line" href="#pr-coverage">See all stories</a>
            </div>
          </div>
        </div>
      </section>

      {/* Latest story (the CubeSat Portugal finalists, from the Portuguese Space Agency) */}
      <section className="pr-sec" aria-labelledby="pr-latest">
        <div className="pr-wrap" data-reveal>
          <p className="pr-label pr-up" id="pr-latest">Latest story</p>
          <a className="pr-feature pr-up" style={v({ "--d": ".15s" })} href={latest.url} target="_blank" rel="noopener">
            <div className="pr-feature-side">
              <RingDeco />
              <p className="pr-fin-head">CubeSat Portugal finalists</p>
              <ol className="pr-fin">
                <li><b>Aurora</b><span>University of Minho</span></li>
                <li><b>ICARUS</b><span>Porto Space Team</span></li>
                <li className="pr-fin-us"><b>LISAT-01</b><span>Instituto Superior Técnico</span></li>
                <li><b>TejoOne</b><span>Espaço ao Cubo</span></li>
              </ol>
            </div>
            <div className="pr-feature-body">
              <p className="pr-meta"><span className="pr-tag">{latest.type}</span><span>{fdate(latest.date)}</span><span>{latest.outlet}</span><span className="pr-lang">{latest.lang}</span></p>
              <h2 className="pr-feature-title">{title(latest)}</h2>
              <p className="pr-text">{latest.summary}</p>
              <span className="pr-link">{latest.cta} <Out /></span>
            </div>
          </a>
        </div>
      </section>

      {/* In brief */}
      <section className="pr-sec pr-band pr-night pr-brief-sec tone-void" aria-labelledby="pr-brief-title">
        <canvas className="pr-stars" aria-hidden="true" />
        <div className="pr-wrap pr-brief">
          <div data-reveal>
            <p className="pr-label pr-up">LISAT in brief</p>
            <h2 className="pr-h2" id="pr-brief-title">
              <span className="pr-row"><span>The short</span></span>{" "}
              <span className="pr-row" style={v({ "--d": ".2s" })}><span><b>version.</b></span></span>
            </h2>
            <p className="pr-about pr-up" style={v({ "--d": ".4s" })} id="pr-about">
              LISAT is a student team at Instituto Superior Técnico, in Lisbon, building LISAT-01: a 1U CubeSat that will pick up the AIS signals ships broadcast and help monitor Portugal’s waters from orbit. The mission responds to a challenge set by the Portuguese Navy, and LISAT-01 is one of four finalists in CubeSat Portugal, the Portuguese Space Agency’s competition for university students.
            </p>
          </div>
          <div data-reveal>
            <ul className="pr-facts">
              {pressFacts.map((f) => (
                <li key={f.big} className="pr-fact"><div className="pr-fact-in">
                  <button className="pr-face pr-front" type="button" aria-expanded="false">
                    <span className={f.big.length > 4 ? "pr-fact-big pr-fact-long" : "pr-fact-big"}>{f.big}</span><span className="pr-fact-text">{f.text}</span><span className="pr-sr">Show the source</span>
                  </button>
                  <div className="pr-face pr-back">
                    <span className="pr-fact-hint">Source</span>
                    <a href={f.url} target="_blank" rel="noopener" tabIndex={-1}>{f.src} ↗</a>
                    <button className="pr-fact-close" type="button" tabIndex={-1}>Back</button>
                  </div>
                </div></li>
              ))}
            </ul>
            <p className="pr-fact-tip">Tap a square to see the source.</p>
          </div>
        </div>
      </section>

      {/* Coverage */}
      <section className="pr-sec pr-band pr-mistband" id="pr-coverage" aria-labelledby="pr-cov-title">
        <div className="pr-wrap">
          <div className="pr-head" data-reveal>
            <div>
              <p className="pr-label pr-up">Coverage</p>
              <h2 className="pr-h2" id="pr-cov-title">
                <span className="pr-row"><span>Every story</span></span>{" "}
                <span className="pr-row" style={v({ "--d": ".2s" })}><span><b>so far.</b></span></span>
              </h2>
            </div>
            <p className="pr-text pr-up" style={v({ "--d": ".4s" })}>Choose a type, then open a story to see what it covers.</p>
          </div>
          <div className="pr-filters" data-reveal>
            <div className="pr-tiles" role="group" aria-label="Filter by type">
              {TYPES.map(([t, name]) => (
                <button key={t} className="pr-tile" type="button" data-type={t} aria-pressed={t === "all"}>{name}</button>
              ))}
            </div>
          </div>
          <ul className="pr-list">
            {order.map((it) => (
              <li key={it.id} className="pr-item" id={`pr-${it.id}`} data-type={it.type} data-year={it.date.slice(0, 4)}>
                <button className="pr-item-btn" type="button" aria-expanded="false" aria-controls={`pr-${it.id}-more`}>
                  <span className="pr-item-date">{fdate(it.date)}</span>
                  <span className="pr-item-outlet">{it.outlet}</span>
                  <span className="pr-item-title">{title(it)} <span className="pr-lang">{it.lang}</span></span>
                  <span className="pr-item-side"><span className="pr-tag">{it.type}</span><span className="pr-plus" aria-hidden="true" /></span>
                </button>
                <div className="pr-item-more" id={`pr-${it.id}-more`}><div><div className="pr-item-more-in"><div>
                  <p className="pr-text">{it.summary}{it.meta ? <> <span className="pr-item-date">· {it.meta}</span></> : null}</p>
                  {it.titleEn ? <p className="pr-orig">Published in Portuguese. Original title: <span lang="pt">{it.title}</span></p> : null}
                  <a className="pr-link" href={it.url} target="_blank" rel="noopener">{it.cta} <Out /></a>
                </div></div></div></div>
              </li>
            ))}
          </ul>
          <p className="pr-empty" hidden>No stories match this filter yet.</p>
          <p className="pr-note">Titles of stories published in Portuguese are translated into English. The tag next to each title shows the language of the story.</p>
        </div>
      </section>

      {/* From the team: a real photo, full width */}
      <section className="pr-band pr-photo tone-void" aria-labelledby="pr-team">
        <Image className="pr-photo-img" src={IMG + "smallsat-02.jpg"} alt="LISAT presenting the project at SmallSat Europe 2026 in Amsterdam" fill sizes="100vw" />
        <div className="pr-wrap" data-reveal>
          <p className="pr-label pr-up" id="pr-team">From the team</p>
          <p className="pr-meta pr-up" style={v({ "--d": ".1s" })}><span className="pr-tag">Paper</span><span>27 May 2026</span><span>SmallSat Europe 2026, Amsterdam</span><span className="pr-lang">EN</span></p>
          <h2 className="pr-h2 pr-photo-title">
            <span className="pr-row" style={v({ "--d": ".15s" })}><span>LISAT-01: a student nanosatellite</span></span>{" "}
            <span className="pr-row" style={v({ "--d": ".3s" })}><span><b>for maritime monitoring.</b></span></span>
          </h2>
          <p className="pr-text pr-up" style={v({ "--d": ".45s" })}>Our paper on the mission, presented as a poster by Team Leader Vicente Aroso Ribeiro at Europe’s largest small satellite conference.</p>
          <div className="pr-btns pr-up" style={v({ "--d": ".55s" })}>
            <a className="pr-btn pr-btn-solid" href="https://2026.smallsateurope.com/paper/lisat-01-a-student-nanosatellite-for-maritime-monitoring/" target="_blank" rel="noopener">View the paper <Out /></a>
            <a className="pr-btn pr-btn-ghost" href="/updates/smallsat-europe-2026">Read our update <Arrow /></a>
          </div>
        </div>
      </section>

      {/* Contact: full-width blue band, straight into the footer */}
      {/* Get in touch: the footer link points here (/press#press-contact). Details from the Contact page. */}
      <section className="pr-sec pr-band pr-contact tone-void" id="press-contact" aria-labelledby="pr-contact-title">
        <div className="pr-wrap pr-contact-grid">
          <div data-reveal>
            <p className="pr-label pr-up">Get in touch</p>
            <h2 className="pr-h2" id="pr-contact-title">
              <span className="pr-row"><span>Writing about</span></span>{" "}
              <span className="pr-row" style={v({ "--d": ".2s" })}><span><b>LISAT?</b></span></span>
            </h2>
            <p className="pr-text pr-up" style={v({ "--d": ".35s" })}>Press, partnerships or joining the team: every message goes to the same inbox.</p>
            <a className="pr-contact-mail pr-up" style={v({ "--d": ".45s" })} href="mailto:geral@lisat.space">geral@lisat.space</a>
            <dl className="pr-contact-info pr-up" style={v({ "--d": ".55s" })}>
              <div><dt>Phone</dt><dd><a href="tel:+351926847850">+351 926 847 850</a></dd></div>
              <div><dt>Address</dt><dd>Instituto Superior Técnico, Taguspark, Av. Prof. Dr. Cavaco Silva, 2744-016 Porto Salvo</dd></div>
              <div><dt>Follow</dt><dd><a href="https://www.instagram.com/lisat.space" target="_blank" rel="noopener">Instagram</a> · <a href="https://www.linkedin.com/company/lisat-space" target="_blank" rel="noopener">LinkedIn</a></dd></div>
            </dl>
          </div>
          <div data-reveal>
            <p className="pr-routes-head pr-up">What is it about?</p>
            <ul className="pr-routes pr-up" style={v({ "--d": ".2s" })}>
              {ROUTES.map((r) => (
                <li key={r.name}>
                  <a className="pr-route" href={`mailto:geral@lisat.space?subject=${encodeURIComponent(r.subject)}`}>
                    <span className="pr-route-name">{r.name}</span>
                    <span className="pr-route-text">{r.text}</span>
                    <span className="pr-route-go" aria-hidden="true"><Arrow /></span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
