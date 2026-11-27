import { LiveScoreCard } from "./live-score-card";

export function Hero() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-16 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-8">
      <div className="rise">
        <h1 className="display max-w-xl text-6xl leading-[0.92] font-medium tracking-tight sm:text-7xl lg:text-8xl">
          Score the match you are playing.
        </h1>
        <p className="mt-8 max-w-md text-lg leading-relaxed text-muted">
          One phone takes every ball. The WhatsApp group follows the score.
          The player&apos;s number keeps the runs and the wickets.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="#match"
            className="inline-flex h-12 items-center rounded-xl bg-ink px-5 font-medium text-white"
          >
            Follow one match
          </a>
          <a
            href="#list"
            className="inline-flex h-12 items-center rounded-xl border border-ink px-5 text-ink"
          >
            Leave your number
          </a>
        </div>
      </div>
      <div className="rise rise-late">
        <LiveScoreCard />
      </div>
    </section>
  );
}
