import type { Metadata } from "next";
import { Bricolage_Grotesque, Outfit } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "CricHome — Score the match you play",
  description:
    "CricHome is ball-by-ball scoring for local cricket. One phone number scores the match, the WhatsApp group follows live, and that same number keeps every player's record.",
  openGraph: {
    title: "CricHome",
    description:
      "Score a local cricket match ball by ball. Share a live link. Keep the record on the player's phone number.",
    images: [{ url: "/og-share.png", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
