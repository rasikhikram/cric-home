import Image from "next/image";
import type { ReactNode } from "react";

export const fieldClass =
  "h-12 w-full rounded-xl border border-line bg-white px-3 text-base text-ink outline-none placeholder:text-[#8a918c] focus:border-ink";

export const primaryClass =
  "inline-flex h-12 items-center justify-center rounded-xl bg-ink px-4 font-medium text-white";

export const quietClass =
  "inline-flex h-12 items-center justify-center rounded-xl border border-line bg-white px-4 text-ink";

export function AppFrame({
  children,
  onHome,
  action,
}: {
  children: ReactNode;
  onHome?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col md:border-x md:border-line">
      <header className="flex items-center justify-between px-4 py-3">
        {onHome ? (
          <button type="button" onClick={onHome} className="block">
            <Image src="/logo-nav.png" alt="CricHome" width={1311} height={414} className="h-8 w-auto" />
          </button>
        ) : (
          <a href="/">
            <Image src="/logo-nav.png" alt="CricHome" width={1311} height={414} className="h-8 w-auto" />
          </a>
        )}
        {action}
      </header>
      {children}
    </div>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#0c2e22]/40">
      {onClose ? (
        <button type="button" className="absolute inset-0" aria-label="Close" onClick={onClose} />
      ) : null}
      <div className="relative z-10 max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display text-2xl">{title}</h2>
          {onClose ? (
            <button type="button" onClick={onClose} className="text-sm text-muted">
              Close
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
