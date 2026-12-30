"use client";

import { useEffect, useRef } from "react";
import "./opening.css";
// @ts-ignore -- plain JavaScript module, no type file
import { createMissionOpening } from "./opening.js";

export function MissionOpening() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!root.current) return;
    return createMissionOpening(root.current, { earth: "/images/mission/opening/earth.jpg" });
  }, []);

  return (
    <section ref={root} className="mo tone-void" id="ocean" aria-labelledby="mo-title">
      <div className="mo-stage">
        <canvas className="mo-earth" aria-hidden="true" />
        <canvas className="mo-fx" aria-hidden="true" />

        <div className="mo-copy">
          <div className="mo-beat" data-beat><div>
            <p className="mo-label section-label">The ocean</p>
            <h1 className="mo-title" id="mo-title">
              <span className="mo-row"><span>More ocean</span></span>{" "}
              <span className="mo-row mo-row-2"><span><b>than we can watch.</b></span></span>
            </h1>
            <p className="mo-text">
              Portugal has one of the largest maritime zones in Europe, and most of what happens out there goes unseen.
            </p>
          </div></div>
          <div className="mo-beat" data-beat><div>
            <h2 className="mo-line">From the coast, you only hear <b>the ships nearby.</b></h2>
          </div></div>
          <div className="mo-beat" data-beat><div>
            <h2 className="mo-line">From orbit, you hear <b>much further out.</b></h2>
          </div></div>
        </div>

        <p className="mo-hint" aria-hidden="true"><i /><span>Scroll</span></p>
        <div className="mo-horizon" aria-hidden="true" />
      </div>
    </section>
  );
}
