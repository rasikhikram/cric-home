"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SiteFooter() {
  const reduced = useSyncExternalStore(subscribe, prefersReducedMotion, () => false);

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-line">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_center,rgba(245,197,24,0.22),transparent_68%)]" />
      <div className="relative mx-auto max-w-6xl px-5 pt-6 pb-8">
        <div className="relative h-36 sm:h-44">
          <svg viewBox="0 0 1200 180" className="h-full w-full" aria-hidden>
            <path
              id="crease"
              d="M80 150 C 280 28, 920 28, 1120 150"
              fill="none"
              stroke="#f5c518"
              strokeWidth="2.5"
              strokeDasharray="7 12"
            />
            {reduced ? (
              <circle cx="760" cy="62" r="13" fill="#f5c518" />
            ) : (
              <g>
                <circle r="13" fill="#f5c518" />
                <animateMotion
                  dur="9s"
                  repeatCount="indefinite"
                  keyPoints="0;1;1"
                  keyTimes="0;0.72;1"
                  calcMode="linear"
                >
                  <mpath href="#crease" />
                </animateMotion>
              </g>
            )}
          </svg>
        </div>

        <div className="relative z-10 -mt-6 flex justify-center gap-2" aria-hidden>
          <span className="h-9 w-1.5 rounded-sm bg-ink" />
          <span className="h-11 w-1.5 rounded-sm bg-ink" />
          <span className="h-9 w-1.5 rounded-sm bg-ink" />
        </div>

        <p className="display relative z-10 mt-4 text-center text-[17vw] leading-[0.78] font-medium tracking-[-0.05em] sm:text-[9.5rem]">
          <span className="text-ink">CRIC</span>
          <span className="text-gold">HOME</span>
        </p>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6 text-sm">
          <div>
            <p className="text-ink">Ball by ball, for the match at home.</p>
          </div>
          <div className="flex gap-6 text-muted">
            <a href="#match" className="hover:text-ink">
              The match
            </a>
            <a href="#features" className="hover:text-ink">
              Features
            </a>
            <a href="#top" className="text-ink hover:text-[#146b45]">
              Back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
