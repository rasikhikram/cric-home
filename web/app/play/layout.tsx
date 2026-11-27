import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Score a match · CricHome",
  description:
    "Ball-by-ball scoring for a local cricket match. Run rate and required rate update on every ball.",
};

export default function PlayLayout({ children }: LayoutProps<"/play">) {
  return children;
}
