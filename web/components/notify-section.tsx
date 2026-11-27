import { RemindForm } from "./remind-form";

export function NotifySection() {
  return (
    <section id="list" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-sm tracking-[0.22em] text-muted uppercase">The link</p>
        <h2 className="display mt-4 max-w-3xl text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl">
          Leave the number you will log in with.
        </h2>
        <p className="mt-5 max-w-xl leading-relaxed text-muted">
          This page is the link for a poster, a status, or a group bio. The
          scoring app comes next. The number you leave here is the same kind of
          number a squad is built from.
        </p>
        <RemindForm />
      </div>
    </section>
  );
}
