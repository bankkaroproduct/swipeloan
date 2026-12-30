import { brandConfig } from "@/config/brand.config";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seoUtils";
import Navigation from "@/components/Navigation";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import BlogsGrid from "@/components/BlogsGrid";

export const metadata: Metadata = {
  title: `Blog — Credit card tips, travel rewards and financial guides | ${brandConfig.name}`,
  description:
    "Expert articles on maximising credit card rewards, travel hacking, building credit, and making smarter financial decisions. Real strategies, real savings.",
  robots: 'noindex, follow',
  alternates: { canonical: `${SITE_URL}/blogs` },
  openGraph: {
    title: `Blog — ${brandConfig.name}`,
    description: "Expert credit card tips, travel reward strategies, and financial guides.",
    type: "website",
  },
};

export default function BlogsPage() {
  return (
    <main className="min-h-screen bg-brand-page">
      <Navigation />

      <PageHero
        pill="Guides and explainers"
        title="Blogs"
        lede="Plain-English explainers on credit card fees, rewards and the fine print, written for people comparing their options."
        art="/swipeloan/blog.svg"
      />
      <BlogsGrid />
      <Footer />
    </main>
  );
}
