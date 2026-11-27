import { launchFeatures } from "@/content/home";

export function FeatureGrid() {
  return (
    <section id="features" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <p className="text-sm tracking-[0.22em] text-muted uppercase">First version</p>
        <h2 className="display mt-4 max-w-3xl text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl">
          What the app does on day one.
        </h2>
        <dl className="mt-16 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          {launchFeatures.map(([title, detail]) => (
            <div key={title} className="border-t border-line pt-4">
              <dt className="text-lg font-medium">{title}</dt>
              <dd className="mt-2 max-w-md leading-relaxed text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
