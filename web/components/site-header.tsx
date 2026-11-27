import Image from "next/image";

const links = [
  { href: "#match", label: "The match", className: "hidden hover:text-ink sm:inline" },
  { href: "#features", label: "Features", className: "hidden hover:text-ink md:inline" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[#f4f0e6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#top" className="flex items-center">
          <Image
            src="/logo-nav.png"
            alt="CricHome"
            width={1311}
            height={414}
            priority
            className="h-11 w-auto"
          />
        </a>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <a href="/play" className="font-medium text-ink">
            Score
          </a>
          {links.map((link) => (
            <a key={link.href} href={link.href} className={link.className}>
              {link.label}
            </a>
          ))}
          <a
            href="#list"
            className="rounded-full bg-ink px-4 py-2 font-medium text-white"
          >
            Get the link
          </a>
        </nav>
      </div>
    </header>
  );
}
