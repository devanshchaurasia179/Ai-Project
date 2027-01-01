import type { Metadata } from "next";
import { Hero } from "@/components/landing/hero";

export const metadata: Metadata = {
  title: "LearnCut AI: Learn smarter, in shorter time",
  description:
    "Turn long lectures, notes or YouTube videos into short, engaging lessons with LearnCut AI.",
};

export default function LandingPage() {
  return (
    <main className="flex-1">
      <Hero />
      {/* Remaining sections (features, how it works, integrations, pricing) go here. */}
    </main>
  );
}
