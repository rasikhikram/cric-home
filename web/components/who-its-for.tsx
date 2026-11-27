import { audiences } from "@/content/home";

export function WhoItsFor() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="display max-w-3xl text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl">
          Three people. One match.
        </h2>
        <div className="mt-16 grid gap-12 md:grid-cols-3">
          {audiences.map((item) => (
            <article key={item.who}>
              <h3 className="display text-4xl font-medium">{item.who}</h3>
              <p className="mt-4 max-w-xs leading-relaxed text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
