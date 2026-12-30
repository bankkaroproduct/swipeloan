import { getCardStatus, isApplyDisabled } from "@/utils/cardStatus";

/** Cards shown per tab on the homepage. */
export const CARD_COUNT = 8;

export type Tab = {
  id: string;
  label: string;
  /** Tag id in the partner feed; omitted for tabs that are not a spend category. */
  tagId?: number;
  seeAll: string;
};

export const TABS: Tab[] = [
  { id: "all", label: "All", seeAll: "/cards" },
  { id: "free", label: "Lifetime free", seeAll: "/cards?fee=free" },
  { id: "shopping", label: "Shopping", tagId: 2, seeAll: "/cards?category=shopping" },
  { id: "travel", label: "Travel", tagId: 12, seeAll: "/cards?category=travel" },
  { id: "dining", label: "Dining", tagId: 6, seeAll: "/cards?category=dining" },
  { id: "grocery", label: "Grocery", tagId: 7, seeAll: "/cards?category=grocery" },
  { id: "fuel", label: "Fuel", tagId: 1, seeAll: "/cards?category=fuel" },
  { id: "utility", label: "Utility bills", tagId: 14, seeAll: "/cards?category=utility" },
];

export const inTab = (card: any, tab: Tab): boolean => {
  if (tab.id === "free") return getCardStatus(card) === "lifetime_free";
  if (tab.tagId) return Array.isArray(card.tags) && card.tags.some((t: any) => Number(t?.id) === tab.tagId);
  return true;
};

/** Cards open for applications, in the feed's priority order. */
export const openCards = (all: any[]): any[] => all.filter((c) => c?.name && c?.seo_card_alias && !isApplyDisabled(c));
