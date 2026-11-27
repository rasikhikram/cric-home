const groups = [
  {
    label: "Runs",
    value: "0  1  2  3  4  6",
    note: "A four and a six are boundaries. Five is there when the ball runs on.",
  },
  {
    label: "Extras",
    value: "Wide, no-ball, bye, leg-bye",
    note: "A wide or a no-ball is not a ball of the over. A no-ball leaves a free hit.",
  },
  {
    label: "Wickets",
    value: "Bowled, caught, LBW, stumped, hit wicket, run out",
    note: "Run out is not the bowler’s wicket. A catch does not keep the runs.",
  },
  {
    label: "Rates",
    value: "Run rate and required rate",
    note: "Both are runs per six balls. Required rate uses the runs still needed and the balls left.",
  },
];

export function ScoringLaws() {
  return (
    <section className="bg-black text-white">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <p className="text-sm tracking-[0.22em] text-gold uppercase">The ball</p>
        <h2 className="display mt-4 max-w-3xl text-5xl leading-[0.95] font-medium tracking-tight sm:text-7xl">
          The score is the balls, added up.
        </h2>
        <div className="mt-16 grid gap-12 md:grid-cols-2">
          {groups.map((group) => (
            <article key={group.label}>
              <p className="text-sm tracking-[0.16em] text-[#a3a3a3] uppercase">{group.label}</p>
              <p className="display mt-3 text-3xl leading-tight font-medium sm:text-4xl">{group.value}</p>
              <p className="mt-4 max-w-md leading-relaxed text-[#a3a3a3]">{group.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
