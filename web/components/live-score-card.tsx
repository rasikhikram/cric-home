const balls = ["1", "4", "•", "Wd", "6", "0"];
const runs = ["0", "1", "2", "3"];

function ballClass(ball: string) {
  if (ball === "4" || ball === "6") return "bg-gold text-black";
  if (ball === "Wd") return "bg-extra text-black";
  return "bg-black text-white";
}

export function LiveScoreCard() {
  return (
    <div className="mock-dark scoreboard rounded-[28px] border border-[#3a3114] p-5 sm:p-8">
      <div className="flex items-center justify-between text-xs tracking-[0.16em] text-muted uppercase">
        <span className="flex items-center gap-2 text-gold">
          <span className="live-dot h-2 w-2 rounded-full bg-gold" aria-hidden />
          Live
        </span>
        <span>8 overs</span>
      </div>
      <p className="mt-6 text-sm text-muted">Home XI</p>
      <div className="mt-1 flex items-end justify-between gap-4">
        <p className="display text-6xl leading-none font-medium tracking-tight sm:text-7xl">
          47<span className="text-gold">/2</span>
        </p>
        <p className="display text-3xl">4.3</p>
      </div>
      <p className="mt-3 text-sm text-muted">CRR 10.44</p>
      <div className="mt-5 rounded-2xl bg-white/5 px-4 py-3">
        <p className="text-lg text-white">Need 31 off 21</p>
        <p className="mt-1 text-sm text-gold">RRR 8.86 · 8 wickets left</p>
      </div>
      <div className="mt-6 flex gap-2">
        {balls.map((ball) => (
          <span
            key={ball}
            className={`grid h-10 w-10 place-items-center rounded-full text-sm font-medium ${ballClass(ball)}`}
          >
            {ball}
          </span>
        ))}
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-sm">
        <div>
          <dt className="text-muted">Ahmed *</dt>
          <dd className="mt-1 text-lg">18 (12)</dd>
        </div>
        <div>
          <dt className="text-muted">Bilal</dt>
          <dd className="mt-1 text-lg">9 (7)</dd>
        </div>
        <div>
          <dt className="text-muted">Usman</dt>
          <dd className="mt-1 text-lg">1.3-0-11-1</dd>
        </div>
      </dl>
      <div className="mt-5 grid grid-cols-4 gap-2 text-sm font-medium">
        {runs.map((run) => (
          <span key={run} className="grid h-12 place-items-center rounded-xl bg-black">
            {run}
          </span>
        ))}
        <span className="grid h-12 place-items-center rounded-xl bg-gold text-black">4</span>
        <span className="grid h-12 place-items-center rounded-xl bg-gold text-black">6</span>
        <span className="col-span-2 grid h-12 place-items-center rounded-xl bg-wicket">
          Wicket
        </span>
      </div>
    </div>
  );
}
