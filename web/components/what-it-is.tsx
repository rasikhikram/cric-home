export function WhatItIs() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <h2 className="display text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl">
          A scoring book for the match on your ground.
        </h2>
        <div className="max-w-md space-y-4 text-lg leading-relaxed text-muted">
          <p>
            Two team names, the overs, the squad, and every ball after the toss.
            That is the first version.
          </p>
          <p>
            It does not sell kits, book a court, or run a points table. Those
            wait until matches are being scored every week.
          </p>
        </div>
      </div>
    </section>
  );
}
