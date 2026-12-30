"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Link } from "@/components/Link";
import { CARD_COUNT, inTab, TABS, type Tab } from "@/lib/homeCards";
import { feeCalc } from "@/lib/feeUtils";
import { analytics } from "@/services/analytics";
import { trackListingApplyNowClicked, trackPicksCardDetailsClicked, trackPicksTabSelected } from "@/services/journeyTrack";
import { getCardStatus, isApplyDisabled } from "@/utils/cardStatus";
import { redirectToCardApplication } from "@/utils/redirectHandler";

const TRACKING_SOURCE = "home_top_cards";

/** The card's lead benefit, preferring one that belongs to the open tab's category. */
const getTopBenefit = (card: any, tagId?: number): string => {
  const usps = Array.isArray(card.product_usps) ? card.product_usps : [];
  const sorted = [...usps].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
  const top = (tagId && sorted.find((u) => Number(u.tag_id) === tagId)) || sorted[0];
  return (top?.sub_description || top?.header || "").trim();
};

/** Swipeable row on phones and tablets, grid on desktop. */
const TILE_WIDTH = "w-[78vw] max-w-[300px] flex-shrink-0 snap-start lg:w-auto lg:max-w-none";

function TopCardTile({ card, tab }: { card: any; tab: Tab }) {
  const name = card.name.trim();
  const alias = card.seo_card_alias;
  const benefit = getTopBenefit(card, tab.tagId);

  const handleApply = () => {
    analytics.trackCardAction("Apply Now", name);
    trackListingApplyNowClicked(alias, TRACKING_SOURCE);
    redirectToCardApplication(card);
  };

  return (
    <li className={`${TILE_WIDTH} sm-card sm-card-hover overflow-hidden flex flex-col`}>
      <div className="relative h-40 bg-brand-surface flex items-center justify-center overflow-hidden">
        <Image
          src={card.image || card.card_bg_image || "/placeholder.svg"}
          alt={name}
          fill
          sizes="260px"
          className="object-contain p-5"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.srcset = "";
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
      </div>

      <div className="p-5 flex flex-col flex-1 gap-3">
        <h3 className="font-serif font-semibold text-lg text-brand-ink leading-snug line-clamp-2">{name}</h3>
        {benefit && <p className="text-sm text-brand-text line-clamp-2">{benefit}</p>}
        {getCardStatus(card) === "lifetime_free" ? (
          <p className="text-sm font-semibold text-brand-positive">Lifetime free</p>
        ) : (
          <p className="text-sm text-brand-muted">
            Joining {feeCalc(card.joining_fee_text).display} · Annual {feeCalc(card.annual_fee_text).display}
          </p>
        )}

        <div className="flex gap-2 mt-auto pt-1">
          <Link
            to={`/cards/${alias}`}
            onClick={() => trackPicksCardDetailsClicked(alias, name, TRACKING_SOURCE)}
            aria-label={`${name} details`}
            className="sm-btn-secondary flex-1 h-11 !px-3 !py-0"
          >
            Details
          </Link>
          {!isApplyDisabled(card) && (
            <button
              type="button"
              onClick={handleApply}
              aria-label={`Apply now for ${name}`}
              className="sm-btn-primary flex-1 h-11 !px-3 !py-0 whitespace-nowrap"
            >
              Apply now
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export default function TopCards({ cards }: { cards: any[] | null }) {
  const [tab, setTab] = useState<Tab>(TABS[0]);
  const rowRef = useRef<HTMLUListElement>(null);

  // Nothing to show (feed failed or returned no cards): hide the section.
  if (cards?.length === 0) return null;

  const tabs = cards ? TABS.filter((t) => cards.some((c) => inTab(c, t))) : TABS;
  const visible = cards?.filter((c) => inTab(c, tab)).slice(0, CARD_COUNT);

  const selectTab = (next: Tab) => {
    setTab(next);
    trackPicksTabSelected(next.label);
    rowRef.current?.scrollTo({ left: 0 });
  };

  return (
    <section aria-labelledby="top-cards-heading" className="sl-section !pt-12">
      <div className="sl-wrap">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="top-cards-heading" className="fluid-h2 !font-bold">
              Top cards
            </h2>
            <p className="mt-2 text-base text-brand-text">Choose a category to see what each card gives you and what it costs.</p>
          </div>
          <Link to={tab.seeAll} className="hidden md:inline-flex items-center gap-1 flex-shrink-0 text-sm font-semibold text-brand-primary hover:underline underline-offset-4">
            See all{tab.id === "all" ? "" : ` ${tab.label.toLowerCase()}`} cards <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>

        <div role="group" aria-label="Filter top cards" className="flex gap-2 overflow-x-auto scrollbar-hide mb-6 md:mb-8 p-1 -m-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={t.id === tab.id}
              onClick={() => selectTab(t)}
              className="sl-pill flex-shrink-0"
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul
          ref={rowRef}
          aria-busy={cards === null}
          className="flex lg:grid lg:grid-cols-4 gap-4 lg:gap-6 overflow-x-auto lg:overflow-visible snap-x snap-mandatory scrollbar-hide pb-2"
        >
          {visible
            ? visible.map((card) => <TopCardTile key={card.seo_card_alias} card={card} tab={tab} />)
            : Array.from({ length: CARD_COUNT }).map((_, i) => (
                <li key={i} aria-hidden className={`${TILE_WIDTH} sm-card h-[372px] animate-pulse overflow-hidden`}>
                  <div className="h-40 bg-brand-surface" />
                </li>
              ))}
        </ul>

        <div className="mt-6 md:hidden">
          <Link to={tab.seeAll} className="sm-btn-secondary w-full">
            See all{tab.id === "all" ? "" : ` ${tab.label.toLowerCase()}`} cards
          </Link>
        </div>
      </div>
    </section>
  );
}
