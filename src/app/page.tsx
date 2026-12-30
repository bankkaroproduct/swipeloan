import { Suspense } from "react";
import type { Metadata } from "next";
import HomeLanding from "@/views/HomeLanding";
import { brandConfig } from "@/config/brand.config";
import { getHomeCards } from "@/lib/homeCards.server";
import { SITE_URL } from "@/lib/seoUtils";

export const metadata: Metadata = {
  title: `Compare credit cards in India | ${brandConfig.name}`,
  description:
    `Compare credit cards on ${brandConfig.name}. See fees, rewards, lounge access and estimated savings, then apply with the issuer.`,
  robots: "index, follow",
  ...(SITE_URL && { alternates: { canonical: SITE_URL } }),
};

/** Rebuild the page in the background at most every 10 minutes, so visitors never wait on the card feed. */
export const revalidate = 600;

export default async function Home() {
  const cards = await getHomeCards();

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <HomeLanding preloadedCards={cards} />
    </Suspense>
  );
}
