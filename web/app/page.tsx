import { FeatureGrid } from "@/components/feature-grid";
import { Hero } from "@/components/hero";
import { MatchSteps } from "@/components/match-steps";
import { NotifySection } from "@/components/notify-section";
import { ScoringLaws } from "@/components/scoring-laws";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatItIs } from "@/components/what-it-is";
import { WhoItsFor } from "@/components/who-its-for";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <Hero />
        <WhatItIs />
        <MatchSteps />
        <ScoringLaws />
        <FeatureGrid />
        <WhoItsFor />
        <NotifySection />
      </main>
      <SiteFooter />
    </>
  );
}
