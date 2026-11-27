import { matchSteps } from "@/content/home";

export function MatchSteps() {
  return (
    <section id="match" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 pt-24 pb-8">
        <p className="text-sm tracking-[0.22em] text-muted uppercase">One match</p>
        <h2 className="display mt-4 max-w-3xl text-5xl leading-[0.95] font-medium tracking-tight sm:text-7xl">
          From the toss to the last ball.
        </h2>
      </div>
      <ol>
        {matchSteps.map((step, index) => (
          <li key={step.n} className="border-t border-line">
            <article className="step mx-auto grid max-w-6xl gap-6 px-5 py-16 sm:py-20 lg:grid-cols-[9rem_1fr] lg:gap-16">
              <p className="text-sm tracking-[0.18em] text-muted">
                {step.n}
                <span className="text-line"> / 06</span>
              </p>
              <div>
                <h3 className="display max-w-3xl text-4xl leading-none font-medium tracking-tight sm:text-6xl">
                  {step.title}
                </h3>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{step.body}</p>
                {index === matchSteps.length - 1 ? (
                  <a href="#features" className="mt-8 inline-flex text-sm font-medium text-ink">
                    See every starting feature
                  </a>
                ) : null}
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
