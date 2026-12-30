"use client";
import { ArrowRight, Sparkles, Swords, LayoutGrid } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "@/components/Link";
import {
  trackToolsSectionViewed,
  trackHomepageSuperCardGeniusClicked,
  trackHomepageBeatMyCardClicked,
  trackHomepageCategoryCardGeniusClicked,
} from "@/services/journeyTrack";

const tools = [
  {
    icon: Sparkles,
    title: "Super Card Genius",
    description:
      "Enter what you spend each month and see cards ranked by estimated yearly savings.",
    cta: "Enter my spends",
    to: "/card-genius",
    onTrack: () => trackHomepageSuperCardGeniusClicked("Super Card Genius", "tools_section"),
  },
  {
    icon: Swords,
    title: "Beat My Card",
    description:
      "Choose the card you have now and see whether another one would save you more.",
    cta: "Check my card",
    to: "/beat-my-card",
    onTrack: () => trackHomepageBeatMyCardClicked("Beat My Card", "tools_section"),
  },
  {
    icon: LayoutGrid,
    title: "Category Card Genius",
    description:
      "Pick one category, such as fuel or groceries, and see the top three cards for it.",
    cta: "Choose a category",
    to: "/card-genius-category",
    onTrack: () => trackHomepageCategoryCardGeniusClicked("Category Card Genius", "tools_section"),
  },
];

const AdvisorToolsGrid = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewedRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          trackToolsSectionViewed();
          observer.disconnect();
        }
      });
    }, { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="sl-section">
      <div className="sl-wrap">
        <div className="sl-choose__head">
          <p className="sl-eyebrow">Card finder tools</p>
          <h2>Three ways to find your card</h2>
          <p className="sl-lede">Start with your spending, the card you already have, or a single category.</p>
        </div>
        <ul className="sl-choose__list sl-choose__list--3">
          {tools.map((tool) => (
            <li key={tool.title}>
              <Link to={tool.to} onClick={() => tool.onTrack()}>
                <span className="sl-choose__icon"><tool.icon aria-hidden /></span>
                <h3>{tool.title}</h3>
                <p>{tool.description}</p>
                <span className="sl-more">{tool.cta} <ArrowRight aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default AdvisorToolsGrid;
