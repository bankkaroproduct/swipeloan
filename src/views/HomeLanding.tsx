"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, BadgeIndianRupee, Check, CreditCard, Fuel, Plane, Scale, Search, ShoppingBag, ShoppingCart, Swords,
  Smartphone, Utensils, type LucideIcon,
} from "lucide-react";
import Navigation from "@/components/Navigation";
import AdvisorToolsGrid from "@/components/AdvisorToolsGrid";
import Footer from "@/components/Footer";
import TopCards from "@/components/TopCards";
import PageHero from "@/components/PageHero";
import HowItWorks from "@/components/HowItWorks";
import HomeFaq from "@/components/HomeFaq";
import { Link } from "@/components/Link";
import { usePriorityCards } from "@/hooks/usePriorityCards";
import {
  trackHomePageView,
  trackHeroSearchBarFocused,
  trackSearchSubmitted,
  trackSearchQueryTyped,
  trackHeroExploreAllCardsClicked,
  trackHomepageSuperCardGeniusClicked,
} from "@/services/journeyTrack";

type Category = { icon: LucideIcon; label: string; text: string; to: string };

const CATEGORIES: Category[] = [
  { icon: ShoppingBag, label: "Shopping", text: "Get offers and rewards on shopping.", to: "/cards?category=shopping" },
  { icon: Plane, label: "Travel", text: "Explore cards with travel benefits.", to: "/cards?category=travel" },
  { icon: Fuel, label: "Fuel", text: "Get benefits on eligible fuel spends.", to: "/cards?category=fuel" },
  { icon: Utensils, label: "Dining", text: "Earn more when you eat out.", to: "/cards?category=dining" },
  { icon: ShoppingCart, label: "Grocery", text: "Save on your monthly grocery run.", to: "/cards?category=grocery" },
  { icon: BadgeIndianRupee, label: "Lifetime free", text: "Explore cards with no joining or annual fee.", to: "/cards?fee=free" },
];

const STRIP: Omit<Category, "text">[] = [
  { icon: CreditCard, label: "All cards", to: "/cards" },
  ...CATEGORIES,
  { icon: Swords, label: "Beat My Card", to: "/beat-my-card" },
];

const WHY: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CreditCard, title: "Multiple options", text: "Explore credit cards from different issuers in one place." },
  { icon: Scale, title: "Easy comparison", text: "Compare fees, rewards and benefits side by side." },
  { icon: Search, title: "Simple experience", text: "Search, filter and find relevant cards without the hassle." },
  { icon: Smartphone, title: "Digital journey", text: "Explore here, then apply online on the issuer's own site." },
];

const slug = (label: string) => `hero_${label.toLowerCase().replace(/ /g, "_")}`;

const CategoryStrip = () => (
  <div className="sl-hero__strip" style={{ marginTop: 0, background: "#fff" }}>
    <div className="sl-hero__track">
      {/* The list is rendered twice so the loop has no gap; the copy is hidden from assistive tech */}
      {[0, 1].map((copy) =>
        STRIP.map(({ icon: Icon, label, to }) => (
          <Link
            key={`${copy}-${label}`}
            to={to}
            aria-hidden={copy === 1}
            tabIndex={copy === 1 ? -1 : undefined}
            onClick={() => trackHeroExploreAllCardsClicked(slug(label))}
          >
            <span><i><Icon aria-hidden /></i>{label}</span>
          </Link>
        ))
      )}
    </div>
  </div>
);

const CardStack = () => (
  <div className="sl-cc__stack" aria-hidden="true">
    <span className="sl-cc__card sl-cc__card--c" />
    <span className="sl-cc__card sl-cc__card--b" />
    <span className="sl-cc__card sl-cc__card--a">
      <span className="sl-cc__sheen" />
      <span className="sl-cc__brand"><b>Credit</b><i>card</i></span>
      <span className="sl-cc__row"><span className="sl-cc__emv" /></span>
      <span className="sl-cc__num">1234&nbsp;&nbsp;5678&nbsp;&nbsp;9012&nbsp;&nbsp;3456</span>
      <span className="sl-cc__foot"><span className="sl-cc__holder">Cardholder name</span></span>
    </span>
  </div>
);

const HomeLanding = ({ preloadedCards }: { preloadedCards: any[] | null }) => {
  const cards = usePriorityCards(preloadedCards);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    trackHomePageView();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    trackSearchSubmitted(q);
    router.push(q ? `/cards?q=${encodeURIComponent(q)}` : "/cards");
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-page">
      <Navigation />

      <main className="flex-1">
        <PageHero
          pill="Credit cards"
          title={<>Compare. Choose. <span className="sl-mark">Apply.</span></>}
          lede="Find a credit card that matches how you spend. See fees, rewards and estimated yearly savings before you apply."
          art="/swipeloan/credit-cards.svg"
        >
          <form className="sl-find mt-7" role="search" onSubmit={handleSearch}>
            <Search aria-hidden />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); trackSearchQueryTyped(e.target.value); }}
              onFocus={() => trackHeroSearchBarFocused()}
              aria-label="Search by card name or bank"
              placeholder="Search card or bank"
            />
            <button type="submit" className="sl-btn sl-btn--primary">Search</button>
          </form>
          <div className="sl-hero__actions !mt-4">
            <Link to="/cards" className="sl-btn sl-btn--ghost" onClick={() => trackHeroExploreAllCardsClicked("hero_all_cards")}>
              View all cards <ArrowRight aria-hidden />
            </Link>
          </div>
        </PageHero>

        <CategoryStrip />

        <TopCards cards={cards} />

        {/* ── Categories ── */}
        <section className="sl-section">
          <div className="sl-wrap">
            <div className="sl-section__head sl-section__head--center">
              <h2>Find a card by what you want from it</h2>
            </div>
            <ul className="sl-cc__grid">
              {CATEGORIES.map(({ icon: Icon, label, text, to }) => (
                <li key={label}>
                  <span className="sl-cc__icon"><Icon aria-hidden /></span>
                  <h3><Link to={to} onClick={() => trackHeroExploreAllCardsClicked(`category_${label.toLowerCase().replace(/ /g, "_")}`)}>{label}</Link></h3>
                  <p>{text}</p>
                  <span className="sl-cc__go" aria-hidden="true"><ArrowRight /></span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Compare panel ── */}
        <section className="sl-section">
          <div className="sl-wrap">
            <div className="sl-cc__compare">
              <span className="sl-cc__compare-glow" aria-hidden="true" />
              <div>
                <h2>Compare cards easily</h2>
                <p>Pick up to three cards and see the important details side by side.</p>
                <ul className="sl-cc__chips">
                  {["Fees", "Rewards", "Cashback", "Benefits", "Eligibility"].map((c) => (
                    <li key={c}><Check aria-hidden />{c}</li>
                  ))}
                </ul>
                <Link to="/cards" className="sl-btn sl-btn--primary sl-btn--glow" onClick={() => trackHeroExploreAllCardsClicked("compare_panel")}>
                  <span>Choose cards to compare</span><ArrowRight aria-hidden />
                </Link>
              </div>
              <CardStack />
            </div>
          </div>
        </section>

        <HowItWorks />

        <AdvisorToolsGrid />

        {/* ── Why choose us ── */}
        <section className="sl-section">
          <div className="sl-wrap">
            <div className="sl-trust">
              <span className="sl-trust__glow" aria-hidden="true" />
              <div className="sl-trust__head"><h2>Why choose us?</h2></div>
              <ul className="sl-trust__grid">
                {WHY.map(({ icon: Icon, title, text }, i) => (
                  <li key={title}>
                    <div className="sl-trust__top">
                      <span className="sl-trust__icon"><Icon aria-hidden /></span>
                      <span className="sl-trust__num" aria-hidden="true">0{i + 1}</span>
                    </div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Find your match ── */}
        <section className="section-shell pb-9">
          <div className="sl-app sl-app--slim brand-on-dark">
            <span className="sl-app__glow" aria-hidden="true" />
            <div className="sl-app__text">
              <h2>Not sure which card to choose?</h2>
              <p>Tell us what you spend each month and see cards ranked by estimated yearly savings.</p>
              <div className="sl-app__badges">
                <Link
                  to="/card-genius"
                  className="sl-btn sl-btn--primary sl-btn--glow"
                  onClick={() => trackHomepageSuperCardGeniusClicked("Super Card Genius", "find_your_match")}
                >
                  <span>Find my card</span><ArrowRight aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <HomeFaq />
      </main>

      <Footer />
    </div>
  );
};

export default HomeLanding;
