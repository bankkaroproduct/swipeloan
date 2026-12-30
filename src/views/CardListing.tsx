"use client";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { analytics } from "@/services/analytics";
import { Link } from "@/components/Link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, X, ArrowUpDown, CheckCircle2, Sparkles, ShoppingBag, Utensils, Fuel, Plane, Coffee, ShoppingCart, CreditCard } from "lucide-react";
import { cardService, SpendingData } from "@/services/cardService";
import { Badge } from "@/components/ui/badge";
import GeniusDialog from "@/components/GeniusDialog";
import { CompareToggleIcon } from "@/components/comparison/CompareToggleIcon";
import { ComparePill } from "@/components/comparison/ComparePill";
import { useComparison } from "@/contexts/ComparisonContext";
import { redirectToCardApplication } from "@/utils/redirectHandler";
import {
  trackListingApplyNowClicked,
  trackDiscoverPageView,
  trackDiscoverSearchBarFocused,
  trackDiscoverSearchQueryTyped,
  trackDiscoverSearchSubmitted,
  trackEligibilitySectionViewed,
  trackEligibilityPincodeFilled,
  trackEligibilityIncomeFilled,
  trackEligibilityEmploymentSelected,
  trackEligibilityDetailsFilled,
  trackEligibilityCheckClicked,
  trackEligibilityChecked,
  trackFilterPanelViewed,
  trackFilterCategorySelected,
  trackFilterFeeRangeOpened,
  trackFilterFeeRangeSelected,
  trackFilterNetworkOpened,
  trackFilterNetworkSelected,
  trackListingFiltersSelected,
  trackFiltersCleared,
  trackListingClearAllFilters,
  trackListingPageView,
  trackCardClicked,
  trackCardDetailsClicked,
  trackListingLoadMoreClicked,
  trackCompareCardAdded,
  trackCompareCardRemoved,
  trackComparePanelViewed,
  trackCompareNowClicked,
} from "@/services/journeyTrack";
import { feeCalc } from "@/lib/feeUtils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";
import confetti from 'canvas-confetti';
import { toast } from "sonner";
import { getCardAlias, getCardKey } from "@/utils/cardAlias";
import { getCardStatus, isApplyDisabled, CARD_STATUS_LABEL } from "@/utils/cardStatus";

/**
 * Frontend corrections for card_type values that are wrong in the backend data.
 * Keys are lowercase card names. Values are the correct comma-separated network string.
 */
const CARD_NETWORK_CORRECTIONS: Record<string, string> = {
  'scapia credit card':                     'Visa',
  'axis airtel credit card':                'RuPay',
  'idfc first select credit card':          'Visa',
  'idfc first select':                      'Visa',
  'hdfc pixel play credit card':            'Visa',
  'rbl shoprite credit card':               'Visa,Mastercard',
  'sbi bpcl octane credit card':            'Visa,Mastercard',
  'zaggle zagg credit card':                'Visa,RuPay',
  'idfc first classic credit card':         'Visa',
  'idfc first classic':                     'Visa',
  'idfc first swyp credit card':            'Visa,Mastercard',
  'idfc first swyp':                        'Visa,Mastercard',
  'tata neu infinity sbi card':             'Visa,RuPay',
  'indianoil rbl bank credit card':         'Visa,Mastercard',
  'jupiter edge credit card':               'RuPay',
  'hdfc biz first credit card':             'Visa,Mastercard',
  'idfc first power credit card':           'Visa,Mastercard',
  'idfc first power':                       'Visa,Mastercard',
  'sbi elite card':                         'Visa,Mastercard,AmericanExpress',
  'sbi simply save credit card':            'Visa,Mastercard',
  'au altura plus credit card':             'Visa',
  'hdfc freedom credit card':               'Visa,Mastercard',
  'idfc first wow credit card':             'Visa',
  'idfc first wow':                         'Visa',
  'hdfc moneyback plus credit card':        'Visa',
  'rbl insignia preferred credit card':     'Visa,Mastercard',
  'au nomo credit card':                    'Visa',
  'irctc sbi platinum credit card':         'RuPay',
  'sbi card miles credit card':             'Visa,Mastercard',
  'rbl bank play credit card':              'Visa,Mastercard',
  'kotak mojo platinum credit card':        'Visa,Mastercard',
  'kotak indianoil platinum card':          'Visa,RuPay',
};

/** Returns the corrected card_type string for a card, or the original if no correction exists. */
const getCardNetworks = (card: any): string => {
  const name = (card.name || card.card_name || '').toLowerCase().trim();
  return CARD_NETWORK_CORRECTIONS[name] ?? (card.card_type || '');
};

const VALID_CATEGORIES = ['all', 'fuel', 'shopping', 'online-food', 'dining', 'grocery', 'travel', 'utility'];
const normalizeCategory = (value: string | null) => {
  if (!value) return 'all';
  return VALID_CATEGORIES.includes(value) ? value : 'all';
};

const CardListing = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [cards, setCards] = useState<any[]>([]);
  // Bank filter is applied client-side on loaded cards (the listing API doesn't take bank ids)
  const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
  // Cards only carry bank_id; names come from the init bundle's bank_data
  const [bankNames, setBankNames] = useState<Record<string, string>>({});

  useEffect(() => {
    cardService.getInitBundle()
      .then(res => {
        const map: Record<string, string> = {};
        (res?.data?.bank_data || []).forEach((b: any) => {
          if (b?.id != null && b?.name) map[String(b.id)] = String(b.name).trim();
        });
        setBankNames(map);
      })
      .catch(err => console.error('Failed to load bank list:', err));
  }, []);

  const getBankName = (card: any): string =>
    (card.banks?.name || bankNames[String(card.bank_id)] || '').trim();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
  const [displayCount, setDisplayCount] = useState(12);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [eligibilityOpen, setEligibilityOpen] = useState(false);
  const [eligibilitySubmitted, setEligibilitySubmitted] = useState(false);
  const [eligibleCardAliases, setEligibleCardAliases] = useState<string[]>([]);
  const [showGeniusDialog, setShowGeniusDialog] = useState(false);
  const [geniusSpendingData, setGeniusSpendingData] = useState<SpendingData | null>(null);
  const [cardSavings, setCardSavings] = useState<Record<string, Record<string, number>>>({});
  const [showStickyEligibility, setShowStickyEligibility] = useState(false);
  const [showStickyFilter, setShowStickyFilter] = useState(false);
  const lastScrollY = useRef(0);
  const heroRef = useRef<HTMLElement | null>(null);
  const eligibilityRef = useRef<HTMLDivElement | null>(null);
  const filtersRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef<HTMLDivElement | null>(null);

  // Comparison context (for mobile "View Compare" action)
  const { selectedCards, isSelected } = useComparison();

  // Get category from URL params, default to "all"
  const initialCategory = normalizeCategory(searchParams.get('category'));

  // Filters - sort_by will be sent to API
  const [filters, setFilters] = useState({
    banks_ids: [] as number[],
    card_networks: [] as string[],
    annualFees: searchParams.get("fee") === "free" ? "free" : "",
    credit_score: "",
    sort_by: "priority",
    // Empty string by default, can be "recommended", "annual_savings", or "annual_fees"
    free_cards: false,
    category: initialCategory // all, fuel, shopping, online-food, dining, grocery, travel, utility
  });

  // Category to slug mapping — values must match what the backend /cardgenius/cards API expects
  const categoryToSlug: Record<string, string> = {
    'all': '',
    'fuel': 'best-fuel-credit-card',
    'shopping': 'best-shopping-credit-card',
    'online-food': 'online-food-ordering',
    'dining': 'best-dining-credit-card',
    'grocery': 'best-cards-grocery-shopping',
    'travel': 'best-travel-credit-card',
    'utility': 'best-utility-credit-card'
  };

  // Eligibility payload
  const [eligibility, setEligibility] = useState({
    pincode: "",
    inhandIncome: "",
    empStatus: "salaried"
  });
  const abortControllerRef = useRef<AbortController | null>(null);
  useEffect(() => {
    fetchCards();
  }, [filters]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Journey: Discover page view on mount
  useEffect(() => {
    trackDiscoverPageView();
  }, []);

  // Journey: fire section-viewed events once via IntersectionObserver
  const eligibilityViewedRef = useRef(false);
  const filterPanelViewedRef = useRef(false);
  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    if (eligibilityRef.current) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !eligibilityViewedRef.current) {
            eligibilityViewedRef.current = true;
            trackEligibilitySectionViewed();
            obs.disconnect();
          }
        });
      }, { threshold: 0.3 });
      obs.observe(eligibilityRef.current);
      observers.push(obs);
    }

    if (filtersRef.current) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !filterPanelViewedRef.current) {
            filterPanelViewedRef.current = true;
            trackFilterPanelViewed();
            obs.disconnect();
          }
        });
      }, { threshold: 0.3 });
      obs.observe(filtersRef.current);
      observers.push(obs);
    }

    return () => observers.forEach((o) => o.disconnect());
  }, [loading]);

  // Journey: listing page view once cards are loaded and shown
  const listingViewedRef = useRef(false);
  useEffect(() => {
    if (!loading && cards.length > 0 && !listingViewedRef.current) {
      listingViewedRef.current = true;
      trackListingPageView(cards.length, Math.min(displayCount, filteredCards.length));
    }
  }, [loading, cards.length]);

  // Scroll listener for sticky elements
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      const isScrollingUp = currentY < lastScrollY.current;
      lastScrollY.current = currentY;

      setShowStickyEligibility(isScrollingUp && currentY > 300 && !eligibilitySubmitted);
      setShowStickyFilter(currentY > 60);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [eligibilitySubmitted]);

  const scrollToSection = (ref: React.RefObject<HTMLElement | HTMLDivElement>) => {
    if (!ref.current) return;
    const offset = window.innerWidth < 1024 ? 70 : 0;
    const top = ref.current.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const fetchCards = async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setLoading(true);

      // Build base payload with active filters
      const baseParams: any = {
        slug: categoryToSlug[filters.category] ?? '',
        banks_ids: filters.banks_ids || [],
        card_networks: filters.card_networks || [],
        annualFees: filters.annualFees === "free" ? "" : filters.annualFees || "",
        credit_score: filters.credit_score || "",
        sort_by: filters.sort_by || "priority",
        free_cards: filters.annualFees === "free" ? "true" : "",
        cardGeniusPayload: []
      };

      // Handle eligiblityPayload based on user input
      if (eligibilitySubmitted && eligibility.pincode && eligibility.inhandIncome && eligibility.empStatus) {
        // User filled all fields - send actual values
        baseParams.eligiblityPayload = {
          pincode: eligibility.pincode,
          inhandIncome: eligibility.inhandIncome,
          empStatus: eligibility.empStatus
        };
      } else {
        // First load or no eligibility - send empty object
        baseParams.eligiblityPayload = {};
      }
      const response = await cardService.getCardListing(baseParams, controller.signal);
      let incomingCards: any[] = [];
      if (response.status === 'success' && response.data && Array.isArray(response.data.cards)) {
        incomingCards = response.data.cards;
      } else if (response.data && Array.isArray(response.data)) {
        incomingCards = response.data;
      } else {
        console.error('Unexpected response format:', response);
        toast.error("Failed to load cards");
      }

      // Client-side safety filters (in case backend doesn't filter)
      // 1) Card Network
      if (Array.isArray(incomingCards) && filters.card_networks?.length) {
        const wanted = filters.card_networks.map(n => n.replace(/\s+/g, '').toLowerCase());
        incomingCards = incomingCards.filter((card: any) => {
          const typeStr = getCardNetworks(card).toString();
          const parts = typeStr.split(',').map((p: string) => p.replace(/\s+/g, '').toLowerCase());
          // Keep card if any selected network matches any part
          return wanted.some(w => parts.includes(w));
        });
      }

      // 2) Annual Fee range - Fix lifetime free filter
      if (Array.isArray(incomingCards) && filters.annualFees) {
        const val = filters.annualFees as string;

        // Special case for "free" - check both joining fee and annual fee
        if (val === 'free') {
          incomingCards = incomingCards.filter((card: any) => {
            const joiningFeeRaw = card.joining_fee_text ?? card.joining_fee ?? card.joiningFee ?? '0';
            const annualFeeRaw = card.annual_fee_text ?? card.annual_fee ?? card.annualFees ?? '0';
            const joiningFee = parseInt(joiningFeeRaw?.toString().replace(/[^0-9]/g, ''), 10);
            const annualFee = parseInt(annualFeeRaw?.toString().replace(/[^0-9]/g, ''), 10);
            const joiningFeeNum = Number.isFinite(joiningFee) ? joiningFee : 0;
            const annualFeeNum = Number.isFinite(annualFee) ? annualFee : 0;
            return joiningFeeNum === 0 && annualFeeNum === 0;
          });
        } else {
          // Handle range filters
          let min = 0;
          let max = Number.POSITIVE_INFINITY;
          if (val.includes('-')) {
            const [a, b] = val.split('-');
            min = parseInt(a, 10) || 0;
            const parsedMax = parseInt(b, 10);
            max = Number.isNaN(parsedMax) ? Number.POSITIVE_INFINITY : parsedMax;
          } else if (val.endsWith('+')) {
            min = parseInt(val, 10) || 0;
            max = Number.POSITIVE_INFINITY;
          }
          incomingCards = incomingCards.filter((card: any) => {
            const feeRaw = card.annual_fee_text ?? card.annual_fee ?? card.annualFees ?? '0';
            const fee = parseInt(feeRaw?.toString().replace(/[^0-9]/g, ''), 10);
            const feeNum = Number.isFinite(fee) ? fee : 0;
            return feeNum >= min && feeNum <= max;
          });
        }
      }

      // 3) Credit Score buckets (maximum score)
      if (Array.isArray(incomingCards) && filters.credit_score) {
        if (filters.credit_score.includes('-')) {
          // Handle range format like "0-600", "0-650", etc.
          const [minStr, maxStr] = filters.credit_score.split('-');
          const maxScore = parseInt(maxStr, 10) || Number.POSITIVE_INFINITY;
          incomingCards = incomingCards.filter((card: any) => {
            const scoreRaw = card.crif ?? card.credit_score ?? '';
            const score = parseInt(scoreRaw?.toString().replace(/[^0-9]/g, ''), 10);
            const scoreNum = Number.isFinite(score) ? score : 0;
            return scoreNum <= maxScore;
          });
        }
      }

      // 4) Sort by priority (always, regardless of category)
      // Lower priority number = higher priority (priority 1 comes before priority 66)
      if (Array.isArray(incomingCards)) {
        incomingCards.sort(compareCardsByPriority);
      }
      setCards(Array.isArray(incomingCards) ? [...incomingCards] : []);
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        return;
      }
      console.error('Failed to fetch cards:', error);
      toast.error("Failed to load cards. Please try again.");
      setCards([]);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };
  const handleSearch = () => {
    // Search is handled on frontend only
    if (searchQuery) {
      analytics.trackSearch(searchQuery);
    }
    trackDiscoverSearchSubmitted(searchQuery);
    setDisplayCount(12);
  };

  const parsePriorityValue = (value: any): number => {
    if (value === null || value === undefined) return Number.POSITIVE_INFINITY;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const parsed = parseInt(String(value).replace(/[^0-9-]/g, ''), 10);
    return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
  };

  const getPriorityValue = (card: any, category: string): number => {
    if (category && category !== 'all') {
      const categorySlug = categoryToSlug[category];
      const categoryPriority = card?.category_priority?.[categorySlug];
      if (categoryPriority !== undefined && categoryPriority !== null) {
        return parsePriorityValue(categoryPriority);
      }
    }
    return parsePriorityValue(card?.priority);
  };

  // Frontend search filter
  const compareCardsByPriority = (a: any, b: any) => {
    const aPriorityValue = getPriorityValue(a, filters.category);
    const bPriorityValue = getPriorityValue(b, filters.category);
    if (aPriorityValue !== bPriorityValue) {
      return aPriorityValue - bPriorityValue;
    }

    // Tie-breaker 1: Higher ratings first
    const aRating = parseFloat(a.rating) || 0;
    const bRating = parseFloat(b.rating) || 0;
    if (aRating !== bRating) {
      return bRating - aRating;
    }

    // Tie-breaker 2: alphabetical order
    return (a.name || '').localeCompare(b.name || '');
  };

  const sortedCards = useMemo(() => {
    if (!Array.isArray(cards)) return [];
    return [...cards].sort(compareCardsByPriority);
  }, [cards, filters.category]);

  // Banks present in the currently loaded cards, with card counts
  const bankOptions = useMemo(() => {
    const counts = new Map<string, number>();
    (Array.isArray(cards) ? cards : []).forEach(card => {
      const name = getBankName(card);
      if (name) counts.set(name, (counts.get(name) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [cards, bankNames]);

  const toggleBank = (bank: string, checked: boolean) => {
    if (checked) {
      trackListingFiltersSelected('banks', bank);
      analytics.trackFilterChange('banks', bank);
    }
    setSelectedBanks(prev => checked ? [...prev, bank] : prev.filter(b => b !== bank));
    setDisplayCount(12);
  };

  const filteredCards = useMemo(() => {
    // 1) Apply search filter
    let base = sortedCards.filter(card => {
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      const cardName = (card.name || '').toLowerCase();
      const bankName = getBankName(card).toLowerCase();
      const cardType = (card.card_type || '').toLowerCase();
      const benefits = (card.benefits || '').toLowerCase();
      return cardName.includes(query) || bankName.includes(query) || cardType.includes(query) || benefits.includes(query);
    });

    // 1b) Apply bank filter
    if (selectedBanks.length > 0) {
      const bankSet = new Set(selectedBanks);
      base = base.filter(card => bankSet.has(getBankName(card)));
    }

    // 2) Filter out cards with zero savings when a category is active and savings data is loaded
    if (filters.category !== 'all') {
      const categorySavings = cardSavings[filters.category];
      if (categorySavings && Object.keys(categorySavings).length > 0) {
        base = base.filter(card => {
          const cardKey = getCardKey(card);
          const saving = categorySavings[String(card.id)] ?? categorySavings[cardKey] ?? 0;
          return saving > 0;
        });
      }
    }

    // 3) Apply eligibility filter purely on frontend (seo_card_alias mapping)
    if (eligibilitySubmitted && eligibleCardAliases.length > 0) {
      const eligibleSet = new Set(eligibleCardAliases.map(String));
      base = base.filter(card => {
        const alias = getCardAlias(card) || card.seo_card_alias || card.card_alias;
        return alias && eligibleSet.has(String(alias));
      });
    }

    return base;
  }, [sortedCards, searchQuery, selectedBanks, bankNames, eligibilitySubmitted, eligibleCardAliases, filters.category, cardSavings]);
  const loadMore = () => {
    trackListingLoadMoreClicked();
    setIsLoadingMore(true);
    setTimeout(() => {
      setDisplayCount(prev => prev + 12);
      setIsLoadingMore(false);
    }, 500);
  };
  const syncCategoryParam = (categoryValue: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (categoryValue === 'all') {
      params.delete('category');
    } else {
      params.set('category', categoryValue);
    }
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleFilterChange = (filterType: string, value: string | boolean) => {
    trackListingFiltersSelected(filterType, String(value));
    if (filterType === 'category' && typeof value === 'string') {
      const normalized = normalizeCategory(value);
      trackFilterCategorySelected(normalized);
      setFilters((prev: any) => ({
        ...prev,
        category: normalized
      }));
      syncCategoryParam(normalized);
      setDisplayCount(12);
      return;
    }

    if (filterType === 'annualFees') {
      trackFilterFeeRangeSelected(String(value));
    }

    analytics.trackFilterChange(filterType, String(value));

    setFilters((prev: any) => ({
      ...prev,
      [filterType]: value
    }));
  };

  useEffect(() => {
    const urlCategory = normalizeCategory(searchParams.get('category'));
    setFilters(prev => {
      if (prev.category === urlCategory) return prev; // no change
      return { ...prev, category: urlCategory };
    });
  }, [searchParams]);
  const clearFilters = () => {
    trackFiltersCleared();
    trackListingClearAllFilters();
    syncCategoryParam('all');
    setFilters({
      banks_ids: [],
      card_networks: [],
      annualFees: "",
      credit_score: "",
      sort_by: "priority",
      free_cards: false,
      category: "all"
    });
    setSearchQuery("");
    setSelectedBanks([]);
    setDisplayCount(12);

    // Reset eligibility data
    setEligibilitySubmitted(false);
    setEligibleCardAliases([]);
    setEligibility({
      pincode: "",
      inhandIncome: "",
      empStatus: "salaried"
    });

    // Trigger API call without eligibility
    fetchCards();
  };
  const handleEligibilitySubmit = async () => {
    trackEligibilityCheckClicked();
    trackEligibilityDetailsFilled(eligibility.pincode, eligibility.inhandIncome, eligibility.empStatus);
    // Validate inputs
    if (!eligibility.pincode || eligibility.pincode.length !== 6) {
      toast.error("Please enter a valid 6-digit pincode");
      return;
    }
    if (!eligibility.inhandIncome || parseInt(eligibility.inhandIncome) < 1000) {
      toast.error("Please enter a valid monthly income");
      return;
    }
    try {
      // Call dedicated eligibility API to determine which cards are eligible
      const eligibilityPayload = {
        pincode: eligibility.pincode,
        inhandIncome: eligibility.inhandIncome,
        empStatus: eligibility.empStatus
      };
      const response = await fetch('https://bk-api.bankkaro.com/sp/api/cg-eligiblity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eligibilityPayload)
      });

      const data = await response.json();

      if (data?.status && Array.isArray(data.data)) {
        const eligibleCards = data.data.filter((card: any) => card.eligible === true);
        const aliases = eligibleCards
          .map((card: any) => card.seo_card_alias || card.card_alias)
          .filter(Boolean);

        setEligibleCardAliases(aliases);
        trackEligibilityChecked(eligibility.pincode, eligibility.inhandIncome, eligibility.empStatus, aliases.length);
        setEligibilitySubmitted(true);
        setEligibilityOpen(false);

        // Refetch cards with eligibility criteria and other filters
        await fetchCards();

        if (aliases.length > 0) {
          // Compute counts from the listing page's own card array (same source as page header)
          // so the toast and header always agree. The eligibility API may have a different
          // card inventory than what's actually shown on this page.
          const aliasSet = new Set(aliases);
          const totalInPage = (cards || []).length;
          const eligibleInPage = (cards || []).filter((card: any) => {
            const alias = getCardAlias(card) || card.seo_card_alias || card.card_alias;
            return alias && aliasSet.has(String(alias));
          }).length;
          const ineligibleInPage = totalInPage - eligibleInPage;

          toast.success("Eligibility criteria applied", {
            description: `${ineligibleInPage} cards filtered out. Showing ${eligibleInPage} eligible cards.`
          });
          confetti({
            particleCount: 60,
            spread: 50,
            origin: {
              y: 0.6
            }
          });
        } else {
          toast.error("No Eligible Cards", {
            description: "No cards match your eligibility criteria"
          });
        }
      } else {
        toast.error("No Eligible Cards", {
          description: "No cards match your eligibility criteria"
        });
      }
      setEligibilitySubmitted(true); // Ensure submitted is set
      analytics.trackEvent({ category: 'Engagement', action: 'Check Eligibility', label: 'Listing Page Success' });
    } catch (error) {
      console.error('Eligibility check error:', error);
      toast.error("We couldn't check eligibility right now. Please try again.");
    }
  };
  const handleGeniusSubmit = async (spendingData: SpendingData) => {
    analytics.trackGeniusStart('Listing Genius - ' + filters.category);
    try {
      const currentCategory = filters.category;

      // Create fresh payload with ONLY the current category's spending data
      const freshPayload: SpendingData = {
        amazon_spends: 0,
        flipkart_spends: 0,
        other_online_spends: 0,
        other_offline_spends: 0,
        grocery_spends_online: 0,
        online_food_ordering: 0,
        fuel: 0,
        dining_or_going_out: 0,
        flights_annual: 0,
        hotels_annual: 0,
        domestic_lounge_usage_quarterly: 0,
        international_lounge_usage_quarterly: 0,
        mobile_phone_bills: 0,
        electricity_bills: 0,
        water_bills: 0,

        insurance_car_or_bike_annual: 0,
        rent: 0,
        school_fees: 0,
        ...spendingData // Only current category data will have non-zero values
      };
      setGeniusSpendingData(freshPayload);
      toast.success("Calculating savings...", {
        description: "Finding the best cards for your spending pattern"
      });
      const response = await cardService.calculateCardGenius(freshPayload);
      if (response.status === 'success' && response.data) {
        const savings: Record<string, number> = {};

        // Prefer explicit savings array
        let items: any[] = [];
        if (Array.isArray(response.data?.savings)) {
          items = response.data.savings;
        } else if (Array.isArray(response.data)) {
          items = response.data;
        } else if (Array.isArray(response.data?.cards)) {
          items = response.data.cards;
        } else if (typeof response.data === 'object') {
          // Some APIs return shape objects; flatten arrays only
          items = Object.values(response.data).flat().filter((v: any) => Array.isArray(v)).flat();
        }
        items.forEach((item: any) => {
          const valueRaw = item.total_savings_yearly ?? item.total_savings ?? item.net_savings ?? item.annual_savings ?? item.savings ?? 0;
          const value = Number(valueRaw);
          // Allow 0 savings - only skip if NaN or not a finite number
          if (Number.isNaN(value) || !Number.isFinite(value)) return;
          const id = item.card_id ?? item.cardId ?? item.id ?? item.card?.id;
          const alias = getCardAlias(item);
          if (id != null) {
            const prev = savings[String(id)];
            savings[String(id)] = typeof prev === 'number' ? Math.max(prev, value) : value;
          }
          if (alias) {
            const key = String(alias);
            const prev = savings[key];
            savings[key] = typeof prev === 'number' ? Math.max(prev, value) : value;
          }
        });

        // Store savings under current category, overwriting previous values
        setCardSavings(prev => ({
          ...prev,
          [currentCategory]: savings
        }));
        toast.success("Savings calculated", {
          description: `Found savings for ${Object.keys(savings).length} cards`
        });
        confetti({
          particleCount: 100,
          spread: 70,
          origin: {
            y: 0.6
          }
        });
      }
    } catch (error) {
      console.error('Failed to calculate genius:', error);
      toast.error("Failed to calculate savings. Please try again.");
    }
  };
  const handleApplyClick = async (card: any) => {
    analytics.trackCardAction('Apply Now', card.name);
    trackListingApplyNowClicked(card.seo_card_alias);
    await redirectToCardApplication(card);
  };

  // Filter sidebar component
  const FilterSidebar = () => <div className="space-y-3">
    {/* Category Filter - Open by default */}
    <Collapsible defaultOpen={true}>
      <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2 hover:bg-brand-surface rounded-panel transition-colors text-left touch-target">
        <h3 className="sm-eyebrow">Category</h3>
        <ChevronDown className="w-4 h-4 text-brand-accent transition-transform ui-expanded:rotate-180" strokeWidth={1.5} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2 space-y-2 pl-1">
        {[{
          id: 'all',
          label: 'All cards',
          icon: CreditCard
        }, {
          id: 'fuel',
          label: 'Fuel',
          icon: Fuel
        }, {
          id: 'shopping',
          label: 'Shopping',
          icon: ShoppingBag
        }, {
          id: 'online-food',
          label: 'Food delivery',
          icon: ShoppingCart
        }, {
          id: 'dining',
          label: 'Dining',
          icon: Utensils
        }, {
          id: 'grocery',
          label: 'Grocery',
          icon: Coffee
        }, {
          id: 'travel',
          label: 'Travel',
          icon: Plane
        }].map(cat => <label key={cat.id} className="filter-option flex items-center gap-3 cursor-pointer px-4 py-3 transition-colors touch-target rounded-md bg-white border-brand-line hover:border-brand-outline hover:bg-brand-surface has-[:checked]:bg-brand-surface has-[:checked]:border-brand-primary">
          <input type="radio" name="category" className="accent-brand-primary w-5 h-5" checked={filters.category === cat.id} onChange={() => handleFilterChange('category', cat.id)} />
          <cat.icon className="w-4 h-4 text-brand-accent" strokeWidth={1.5} />
          <span className="text-sm text-brand-text flex-1">{cat.label}</span>
        </label>)}
      </CollapsibleContent>
    </Collapsible>

    {/* Annual Fee Range - Collapsed by default */}
    <Collapsible defaultOpen={false} onOpenChange={(open) => { if (open) trackFilterFeeRangeOpened(); }}>
      <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2 hover:bg-brand-surface rounded-panel transition-colors text-left touch-target">
        <h3 className="sm-eyebrow">Annual fee range</h3>
        <ChevronDown className="w-4 h-4 text-brand-accent transition-transform ui-expanded:rotate-180" strokeWidth={1.5} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2 space-y-2 pl-1">
        {[{
          label: 'All fees',
          value: ''
        }, {
          label: 'Lifetime free (₹0)',
          value: 'free'
        }, {
          label: '₹1 - ₹1,000',
          value: '1-1000'
        }, {
          label: '₹1,001 - ₹2,000',
          value: '1001-2000'
        }, {
          label: '₹2,001 - ₹5,000',
          value: '2001-5000'
        }, {
          label: '₹5,001+',
          value: '5001+'
        }].map(fee => <label key={fee.value} className="filter-option flex items-center gap-3 cursor-pointer px-4 py-3 transition-colors touch-target rounded-md bg-white border-brand-line hover:border-brand-outline hover:bg-brand-surface has-[:checked]:bg-brand-surface has-[:checked]:border-brand-primary">
          <input type="radio" name="annualFee" className="accent-brand-primary w-5 h-5" checked={filters.annualFees === fee.value} onChange={() => handleFilterChange('annualFees', fee.value)} />
          <span className="text-sm text-brand-text">{fee.label}</span>
        </label>)}
      </CollapsibleContent>
    </Collapsible>

    {/* Credit Score - Collapsed by default - COMMENTED OUT */}
    {/* <Collapsible defaultOpen={false}>
        <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/50 rounded-lg transition-colors">
          <h3 className="font-semibold">Credit score</h3>
          <ChevronDown className="w-4 h-4 text-brand-accent transition-transform ui-expanded:rotate-180" strokeWidth={1.5} />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3 space-y-2">
          {[
            { label: 'All scores', value: '' },
            { label: 'Below 600', value: '0-600' },
            { label: 'Up to 650', value: '0-650' },
            { label: 'Up to 750', value: '0-750' },
            { label: 'Up to 800', value: '0-800' }
          ].map((score) => (
            <label key={score.value} className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                name="creditScore" 
                className="accent-brand-primary"
                checked={filters.credit_score === score.value}
                onChange={() => handleFilterChange('credit_score', score.value)}
              />
              <span className="text-sm">{score.label}</span>
            </label>
          ))}
        </CollapsibleContent>
       </Collapsible> */}

    {/* Card Network - Collapsed by default */}
    <Collapsible defaultOpen={false} onOpenChange={(open) => { if (open) trackFilterNetworkOpened(); }}>
      <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2 hover:bg-brand-surface rounded-panel transition-colors text-left touch-target">
        <h3 className="sm-eyebrow">Card network</h3>
        <ChevronDown className="w-4 h-4 text-brand-accent transition-transform ui-expanded:rotate-180" strokeWidth={1.5} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2 space-y-2 pl-1">
        {['VISA', 'Mastercard', 'RuPay', 'AmericanExpress'].map(network => <label key={network} className="filter-option flex items-center gap-3 cursor-pointer px-4 py-3 transition-colors touch-target rounded-md bg-white border-brand-line hover:border-brand-outline hover:bg-brand-surface has-[:checked]:bg-brand-surface has-[:checked]:border-brand-primary">
          <input type="checkbox" className="accent-brand-primary w-5 h-5" checked={filters.card_networks.includes(network)} onChange={e => {
            if (e.target.checked) {
              trackFilterNetworkSelected(network);
              trackListingFiltersSelected('card_networks', network);
            }
            setFilters((prev: any) => ({
              ...prev,
              card_networks: e.target.checked ? [...prev.card_networks, network] : prev.card_networks.filter((n: string) => n !== network)
            }));
          }} />
          <span className="text-sm text-brand-text">{network === 'AmericanExpress' ? 'American Express' : network}</span>
        </label>)}
      </CollapsibleContent>
    </Collapsible>

    {/* Bank - Collapsed by default */}
    {bankOptions.length > 0 && <Collapsible defaultOpen={selectedBanks.length > 0}>
      <CollapsibleTrigger className="flex items-center justify-between w-full px-3 py-2 hover:bg-brand-surface rounded-panel transition-colors text-left touch-target">
        <h3 className="sm-eyebrow">Bank{selectedBanks.length > 0 ? ` (${selectedBanks.length})` : ''}</h3>
        <ChevronDown className="w-4 h-4 text-brand-accent transition-transform ui-expanded:rotate-180" strokeWidth={1.5} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-2 space-y-2 pl-1 max-h-80 overflow-y-auto pr-1">
        {bankOptions.map(bank => <label key={bank.name} className="filter-option flex items-center gap-3 cursor-pointer px-4 py-3 transition-colors touch-target rounded-md bg-white border-brand-line hover:border-brand-outline hover:bg-brand-surface has-[:checked]:bg-brand-surface has-[:checked]:border-brand-primary">
          <input type="checkbox" className="accent-brand-primary w-5 h-5" checked={selectedBanks.includes(bank.name)} onChange={e => toggleBank(bank.name, e.target.checked)} />
          <span className="text-sm text-brand-text flex-1">{bank.name}</span>
          <span className="text-xs text-brand-muted">{bank.count}</span>
        </label>)}
      </CollapsibleContent>
    </Collapsible>}

  </div>;
  return <div className="min-h-screen bg-brand-page">
    <Navigation />

    {/* Hero Search */}
    <div ref={heroRef as React.RefObject<HTMLDivElement>}>
      <PageHero
        pill="Credit cards"
        title={<>Find the right <span className="sl-mark">credit card</span></>}
        lede="Filter by category, fee and network, then check your eligibility before you apply."
      >
        <form className="sl-find mt-7" role="search" onSubmit={e => { e.preventDefault(); handleSearch(); }}>
          <Search aria-hidden />
          <input
            type="text"
            aria-label="Search by card name"
            placeholder="Search by card name"
            value={searchQuery}
            onFocus={() => trackDiscoverSearchBarFocused()}
            onChange={e => {
              setSearchQuery(e.target.value);
              trackDiscoverSearchQueryTyped(e.target.value);
            }}
          />
          {searchQuery && (
            <button type="button" aria-label="Clear search" onClick={() => { setSearchQuery(""); handleSearch(); }} className="grid place-items-center w-11 h-11 text-brand-muted hover:text-brand-primary">
              <X className="w-5 h-5" />
            </button>
          )}
          <button type="submit" className="sl-btn sl-btn--primary">Search</button>
        </form>
      </PageHero>
    </div>


    {/* Main Content */}
    <section className="flex-1 bg-brand-page border-t border-brand-line">
      <div className="section-shell h-full flex flex-col">
        <div className="flex flex-col lg:flex-row gap-8 h-full overflow-visible py-6">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block w-72 flex-shrink-0">
            <div className="bg-white rounded-panel border border-brand-line p-6 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-serif font-semibold text-xl md:text-2xl text-brand-ink">Filters</h2>
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs rounded-md text-brand-primary hover:bg-brand-surface">
                  Clear all
                </Button>
              </div>
              <FilterSidebar />
            </div>
          </aside>

          {/* Card Grid */}
          <div className="flex-1 flex flex-col overflow-visible">
            {/* Eligibility Section - Collapsible on Mobile, Always Visible on Desktop */}
            <div ref={eligibilityRef} className="mb-4 sm:mb-6">
              {/* Mobile: Collapsible */}
              <div className="lg:hidden">
                <Collapsible open={eligibilityOpen} onOpenChange={setEligibilityOpen}>
                  <div className="bg-white rounded-panel border border-brand-line overflow-hidden">
                    <CollapsibleTrigger className="w-full p-3 sm:p-4 flex items-center justify-between hover:bg-brand-surface transition-colors touch-target">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-brand-accent flex-shrink-0" strokeWidth={1.5} />
                        <div className="text-left">
                          <h3 className="font-serif font-semibold text-base text-brand-ink">Check eligibility</h3>
                          <p className="text-[11px] sm:text-xs text-brand-muted">Quick 3-field check</p>
                        </div>
                      </div>
                      <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-brand-accent transition-transform ui-state-open:rotate-180" strokeWidth={1.5} />
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className="p-3 sm:p-4 pt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-end">
                          <div>
                            <Input
                              type="text"
                              inputMode="numeric"
                              placeholder="Pincode"
                              maxLength={6}
                              value={eligibility.pincode}
                              onChange={e => setEligibility(prev => ({
                                ...prev,
                                pincode: e.target.value.replace(/\D/g, '')
                              }))}
                              onBlur={e => trackEligibilityPincodeFilled(e.target.value)}
                              className="h-11 text-sm rounded-[12px] bg-white border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10"
                            />
                          </div>
                          <div>
                            <Input
                              type="number"
                              placeholder="Monthly income"
                              value={eligibility.inhandIncome}
                              onChange={e => setEligibility(prev => ({
                                ...prev,
                                inhandIncome: e.target.value
                              }))}
                              onBlur={e => trackEligibilityIncomeFilled(e.target.value)}
                              className="h-11 text-sm rounded-[12px] bg-white border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10"
                            />
                          </div>
                          <div>
                            <Select value={eligibility.empStatus} onValueChange={value => {
                              setEligibility(prev => ({
                                ...prev,
                                empStatus: value
                              }));
                              trackEligibilityEmploymentSelected(value);
                            }}>
                              <SelectTrigger className="h-11 text-sm rounded-[12px] bg-white border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10">
                                <SelectValue placeholder="Employment" />
                              </SelectTrigger>
                              <SelectContent className="bg-white border-brand-line rounded-panel z-50">
                                <SelectItem value="salaried">Salaried</SelectItem>
                                <SelectItem value="self_employed">Self-Employed</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <Button
                            onClick={handleEligibilitySubmit}
                            size="lg"
                            className="sm-btn-primary h-11 gap-2 w-full"
                          >
                            <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                            <span>{eligibilitySubmitted ? "Applied" : "Check"}</span>
                          </Button>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              </div>

              {/* Desktop: Always Visible */}
              <div className="hidden lg:block bg-white rounded-panel border border-brand-line p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-brand-text">Pincode</label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="Enter 6-digit pincode"
                      maxLength={6}
                      value={eligibility.pincode}
                      onChange={e => setEligibility(prev => ({
                        ...prev,
                        pincode: e.target.value.replace(/\D/g, '')
                      }))}
                      onBlur={e => trackEligibilityPincodeFilled(e.target.value)}
                      className="h-12 rounded-[12px] border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-brand-text">Monthly income (₹)</label>
                    <Input
                      type="number"
                      placeholder="e.g. 50,000"
                      value={eligibility.inhandIncome}
                      onChange={e => setEligibility(prev => ({
                        ...prev,
                        inhandIncome: e.target.value
                      }))}
                      onBlur={e => trackEligibilityIncomeFilled(e.target.value)}
                      className="h-12 rounded-[12px] border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-brand-text">Employment status</label>
                    <Select value={eligibility.empStatus} onValueChange={value => {
                      setEligibility(prev => ({
                        ...prev,
                        empStatus: value
                      }));
                      trackEligibilityEmploymentSelected(value);
                    }}>
                      <SelectTrigger className="h-12 rounded-[12px] border-brand-line-strong focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border-brand-line rounded-panel z-50">
                        <SelectItem value="salaried">Salaried</SelectItem>
                        <SelectItem value="self_employed">Self-Employed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleEligibilitySubmit}
                    size="lg"
                    className="sm-btn-primary h-12 gap-2"
                    variant={eligibilitySubmitted ? "default" : "default"}
                  >
                    <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                    {eligibilitySubmitted ? "Eligibility applied" : "Check eligibility"}
                  </Button>
                </div>
              </div>
            </div>


            {/* AI Card Genius Promo - Desktop Only */}
            {filters.category !== 'all' && (() => {
              const categoryLabels: Record<string, string> = {
                'fuel': 'Fuel',
                'shopping': 'Shopping',
                'online-food': 'Food delivery',
                'dining': 'Dining',
                'grocery': 'Grocery',
                'travel': 'Travel',
                'utility': 'Utility'
              };
              const categoryName = categoryLabels[filters.category] || 'Category';
              return <div className="hidden lg:block mb-4 bg-brand-surface border border-brand-line rounded-panel p-4">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-1">
                    <span className="sm-icon-chip flex-shrink-0"><Sparkles className="h-4 w-4 text-brand-accent" strokeWidth={1.5} /></span>
                    <div>
                      <h3 className="font-serif font-semibold text-base text-brand-ink">
                        Pro tip: Try our AI Card Genius
                      </h3>
                      <p className="text-xs text-brand-text">
                        Exploring {categoryName} cards? See your yearly savings instantly.
                      </p>
                    </div>
                  </div>
                  <Button onClick={() => setShowGeniusDialog(true)} size="sm" className="sm-btn-primary whitespace-nowrap">
                    Enter my spends
                  </Button>
                </div>
              </div>;
            })()}

            {/* Desktop Filter Info */}
            <div className="hidden lg:flex items-center justify-between mb-4">
              <p className="text-sm text-brand-muted">
                Showing {Math.min(displayCount, filteredCards.length)} of {filteredCards.length} cards
              </p>
            </div>

            {/* Mobile Filter Info Bar - Just show count */}
            <div ref={filtersRef} className="lg:hidden mb-3">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs sm:text-sm text-brand-muted">
                  <span className="font-semibold text-brand-ink">{filteredCards.length}</span> cards found
                </p>
                {(filters.category !== 'all' || filters.card_networks.length > 0 || selectedBanks.length > 0 || filters.annualFees || eligibilitySubmitted) && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-brand-primary hover:text-brand-primary-hover font-semibold"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Hidden sheet trigger for programmatic open */}
              <Sheet>
                <SheetTrigger asChild>
                  <button id="mobile-filter-trigger" className="hidden"></button>
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[70vh] rounded-t-[16px] px-0 bg-white border-t border-brand-line">
                  <div className="drag-handle" />
                  <SheetHeader className="text-left mb-4 px-4">
                    <div className="flex items-center justify-between">
                      <SheetTitle className="font-serif font-semibold text-xl text-brand-ink">Filters</SheetTitle>
                      <span className="text-xs text-brand-muted">{filteredCards.length} cards</span>
                    </div>
                  </SheetHeader>
                  <div className="overflow-y-auto h-[calc(70vh-140px)] px-4 space-y-5 pb-24">
                    <FilterSidebar />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-brand-line p-4">
                    <div className="flex gap-3">
                      <SheetClose asChild>
                        <Button variant="outline" className="sm-btn-secondary flex-1 h-11" onClick={clearFilters}>
                          Clear
                        </Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button className="sm-btn-primary flex-1 h-11">
                          Show {filteredCards.length} Cards
                        </Button>
                      </SheetClose>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            {/* Active Filters */}
            {(filters.category !== 'all' || filters.card_networks.length > 0 || selectedBanks.length > 0 || filters.free_cards || filters.annualFees || filters.credit_score || eligibilitySubmitted || geniusSpendingData || searchQuery) && <div className="mb-4 flex flex-wrap gap-2">
              {searchQuery && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                Search: {searchQuery}
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => {
                  setSearchQuery("");
                  handleSearch();
                }} />
              </Badge>}
              {filters.category !== 'all' && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                Category: {(() => {
                  const categoryLabels: Record<string, string> = {
                    'fuel': 'Fuel',
                    'shopping': 'Shopping',
                    'online-food': 'Food delivery',
                    'dining': 'Dining',
                    'grocery': 'Grocery',
                    'travel': 'Travel',
                    'utility': 'Utility'
                  };
                  return categoryLabels[filters.category] || filters.category;
                })()}
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => handleFilterChange('category', 'all')} />
              </Badge>}
              {filters.card_networks.map(network => (
                <Badge key={network} variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                  {network === 'AmericanExpress' ? 'American Express' : network}
                  <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => {
                    setFilters(prev => ({
                      ...prev,
                      card_networks: prev.card_networks.filter(n => n !== network)
                    }));
                  }} />
                </Badge>
              ))}
              {selectedBanks.map(bank => (
                <Badge key={bank} variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                  {bank}
                  <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => toggleBank(bank, false)} />
                </Badge>
              ))}
              {filters.free_cards && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                Lifetime free
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => handleFilterChange('free_cards', false)} />
              </Badge>}
              {filters.annualFees && !filters.free_cards && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                Fee: ₹{filters.annualFees}
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => handleFilterChange('annualFees', '')} />
              </Badge>}
              {filters.credit_score && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                Credit Score: {filters.credit_score}
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => handleFilterChange('credit_score', '')} />
              </Badge>}
              {eligibilitySubmitted && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                <CheckCircle2 className="w-3 h-3" />
                Eligibility applied
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={async () => {
                  setEligibilitySubmitted(false);
                  setEligibility({
                    pincode: "",
                    inhandIncome: "",
                    empStatus: "salaried"
                  });
                  await fetchCards();
                  toast.success("Eligibility filter removed");
                }} />
              </Badge>}
              {geniusSpendingData && <Badge variant="secondary" className="gap-2 rounded-full bg-brand-surface text-brand-primary border border-brand-line font-medium">
                <Sparkles className="w-3 h-3" />
                Category Genius applied
                <X strokeWidth={1.5} className="w-3 h-3 cursor-pointer" onClick={() => {
                  setGeniusSpendingData(null);
                  setCardSavings({});
                  toast.success("Category genius filter removed");
                }} />
              </Badge>}
            </div>}

            {/* Cards Grid - Scrollable */}
            <div ref={cardsRef} className="flex-1">
              {loading ? <div className="text-center py-16">
                <div className="inline-block w-10 h-10 sm:w-12 sm:h-12 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 sm:mt-6 text-sm sm:text-base text-brand-text">Loading cards...</p>
              </div> : filteredCards.length === 0 ? <div className="text-center py-16 px-4">
                <p className="font-serif font-semibold text-xl md:text-2xl text-brand-ink mb-4">No cards found matching your criteria</p>
                <Button variant="outline" className="sm-btn-secondary mt-4 touch-target" onClick={clearFilters}>
                  Clear all filters
                </Button>
              </div> : <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 pb-6">
                  {filteredCards.slice(0, displayCount).map((card, index) => <div key={card.id || index} className="card-item sm-card sm-card-hover overflow-hidden transition-colors flex flex-col h-full">
                    <div className="card-image-container relative h-40 sm:h-44 md:h-48 bg-brand-surface flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {/* Compare Toggle Icon - Top Right */}
                      <div className="absolute top-3 right-3 z-20" onClickCapture={() => {
                        const cardId = getCardKey(card);
                        if (isSelected(cardId)) {
                          trackCompareCardRemoved(cardId, card.name);
                        } else {
                          trackCompareCardAdded(cardId, card.name, 'listing');
                        }
                      }}>
                        <CompareToggleIcon card={card} />
                      </div>

                      {/* Savings Badge */}
                      {filters.category !== 'all' && (() => {
                        const categorySavings = cardSavings[filters.category] || {};
                        const cardKey = getCardKey(card);
                        const saving = categorySavings[String(card.id)] ?? categorySavings[cardKey] ?? 0;
                        if (saving === 0) {
                          return <div className="absolute top-3 left-3 bg-white text-brand-muted border border-brand-line px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold z-10">
                            <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                            ₹0 savings a year
                          </div>;
                        }
                        return <div className="absolute top-3 left-3 bg-white text-brand-ink border border-brand-positive px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold z-10">
                          <Sparkles className="w-4 h-4 text-brand-positive" strokeWidth={1.5} />
                          Save ₹{saving.toLocaleString('en-IN')} a year
                        </div>;
                      })()}

                      {/* Eligibility Badge - Only show for cards that are actually eligible (and not already showing savings or LTF) */}
                      {eligibilitySubmitted && eligibleCardAliases.length > 0 && !(() => {
                        const categorySavings = cardSavings[filters.category] || {};
                        const cardKey = getCardKey(card);
                        const saving = categorySavings[String(card.id)] ?? categorySavings[cardKey];
                        return saving !== undefined && saving !== null;
                      })() && !((card.joining_fee_text === "0" || card.joining_fee_text?.toLowerCase?.() === "free") && (card.annual_fee_text === "0" || card.annual_fee_text?.toLowerCase?.() === "free")) && (() => {
                        const alias = getCardAlias(card) || card.seo_card_alias || card.card_alias;
                        return alias && eligibleCardAliases.includes(String(alias));
                      })() && (
                          <Badge className="absolute bottom-3 right-3 bg-brand-surface hover:bg-brand-surface text-brand-ink border border-brand-line rounded-full gap-1 z-10">
                            <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                            Eligible
                          </Badge>
                        )}

                      {/* Status Badge: Discontinued / Invite Only / LTF */}
                      {(() => {
                        const status = getCardStatus(card);
                        if (!status) return null;
                        // Suppress LTF specifically when a category saving is shown (existing behavior).
                        if (status === 'lifetime_free') {
                          const categorySavings = cardSavings[filters.category] || {};
                          const cardKey = getCardKey(card);
                          const saving = categorySavings[String(card.id)] ?? categorySavings[cardKey];
                          if (saving) return null;
                        }
                        return <Badge className="absolute bottom-3 right-3 sm-chip bg-white text-brand-ink border border-brand-line hover:bg-white z-10">{CARD_STATUS_LABEL[status]}</Badge>;
                      })()}

                      <img src={card.card_bg_image || card.image || '/placeholder.svg'} alt={card.name} className="w-full h-full object-contain scale-110" onClick={() => trackCardClicked(getCardAlias(card) || card.seo_card_alias, card.name, card.banks?.name, index)} onError={e => {
                        e.currentTarget.src = '/placeholder.svg';
                      }} />
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col flex-grow gap-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getCardNetworks(card)
                          ? getCardNetworks(card).split(',').map((n: string) => n.trim()).filter(Boolean).map((network: string) => (
                              <Badge key={network} variant="outline" className="text-xs rounded-full border-brand-line text-brand-ink font-medium">
                                {network === 'AmericanExpress' ? 'Amex' : network}
                              </Badge>
                            ))
                          : <Badge variant="outline" className="text-xs rounded-full border-brand-line text-brand-ink font-medium">Credit card</Badge>
                        }
                        {card.banks?.name && (
                          <span className="text-xs text-brand-muted">
                            {card.banks.name}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-serif font-semibold text-xl md:text-2xl text-brand-ink leading-snug line-clamp-2">{card.name}</h3>
                        {(card.reward_rate || card.welcome_bonus) && <p className="text-xs text-brand-text line-clamp-2 md:hidden">
                          {card.reward_rate || card.welcome_bonus}
                        </p>}
                      </div>

                      <div className="grid grid-cols-2 gap-3 md:gap-4 p-3 md:p-4 bg-brand-surface rounded-panel">
                        <div className="flex flex-col relative group cursor-default">
                          <p className="sm-caption mb-1">Joining</p>
                          <p className="font-serif font-semibold text-lg text-brand-ink">{feeCalc(card.joining_fee_text).display}</p>
                          {feeCalc(card.joining_fee_text).tooltip && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50 bg-brand-ink text-white text-xs rounded px-2 py-1 whitespace-nowrap pointer-events-none">
                              {feeCalc(card.joining_fee_text).tooltip}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col relative group cursor-default">
                          <p className="sm-caption mb-1">Annual</p>
                          <p className="font-serif font-semibold text-lg text-brand-ink">{feeCalc(card.annual_fee_text).display}</p>
                          {feeCalc(card.annual_fee_text).tooltip && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50 bg-brand-ink text-white text-xs rounded px-2 py-1 whitespace-nowrap pointer-events-none">
                              {feeCalc(card.annual_fee_text).tooltip}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col md:flex-row gap-2 mt-auto">
                        <Link to={`/cards/${getCardAlias(card) || card.id}`} className={isApplyDisabled(card) ? "w-full" : "md:flex-1 w-full"} onClick={() => {
                          analytics.trackCardAction('View Details', card.name);
                          trackCardDetailsClicked(getCardAlias(card) || card.seo_card_alias, card.name, index);
                          trackCardClicked(getCardAlias(card) || card.seo_card_alias, card.name, card.banks?.name, index);
                        }}>
                          <Button variant="outline" className="sm-btn-secondary w-full h-11 md:h-10">
                            Details
                          </Button>
                        </Link>
                        {!isApplyDisabled(card) && (
                          <Button className="sm-btn-primary md:flex-1 h-11 md:h-10 w-full" onClick={() => handleApplyClick(card)}>
                            Apply&nbsp;now
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>)}
                </div>

                {/* Load More Button */}
                {displayCount < filteredCards.length && <div className="text-center mt-6 sm:mt-8 px-4 sm:px-0">
                  <Button
                    size="lg"
                    className="sm-btn-secondary w-full sm:w-auto sm:min-w-[280px] touch-target h-12 sm:h-14"
                    variant="outline"
                    onClick={loadMore}
                    disabled={isLoadingMore}
                  >
                    {isLoadingMore ? <>
                      <div className="inline-block w-4 h-4 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mr-2"></div>
                      <span className="text-sm sm:text-base">Loading...</span>
                    </> : <>
                      <span className="text-sm sm:text-base">Load more cards</span>
                      <span className="ml-2 text-xs sm:text-sm opacity-70">({filteredCards.length - displayCount} remaining)</span>
                    </>}
                  </Button>
                </div>}
              </>}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Sticky Eligibility Bar (Top) - Shows on scroll */}
    {showStickyEligibility && !eligibilitySubmitted && (
      <div className="lg:hidden fixed top-20 left-0 right-0 z-40 bg-white border-b border-brand-line animate-in slide-in-from-top duration-300">
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-accent" strokeWidth={1.5} />
            <span className="text-xs font-semibold text-brand-ink">Check eligibility</span>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEligibilityOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="sm-btn-primary h-8 !px-4 !py-0"
          >
            Quick check
          </Button>
        </div>
      </div>
    )}

    {/* Floating Try Genius Widget (Bottom-Right) - Shows when category selected */}
    {filters.category !== 'all' && !showGeniusDialog && (
      <button
        onClick={() => setShowGeniusDialog(true)}
        className="lg:hidden fixed bottom-20 right-4 z-50 bg-brand-primary text-white rounded-full hover:shadow-glow p-3 sm:p-4 flex items-center gap-2 animate-in zoom-in duration-300 touch-target group transition-all"
        style={{ bottom: showStickyFilter ? '80px' : '20px' }}
      >
        <div className="relative">
          <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" strokeWidth={1.5} />
          <div className="absolute -top-1 -right-1 w-2 h-2 bg-white rounded-full animate-pulse" />
        </div>
        <span className="font-semibold text-sm whitespace-nowrap">Try genius</span>
      </button>
    )}

    {/* Sticky Filter Button (Bottom) - Shows on scroll */}
    {showStickyFilter && (
      <div className="lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom duration-300 px-4 w-full">
        <div className="bg-white/95 backdrop-blur-md border border-brand-line-strong rounded-full px-5 py-3 flex items-center justify-center gap-3">
          {/* Filters trigger */}
          <button
            onClick={() => document.getElementById('mobile-filter-trigger')?.click()}
            className="flex items-center gap-2 text-brand-ink text-sm font-semibold h-11 px-1"
          >
            <Filter className="w-4 h-4 text-brand-accent" strokeWidth={1.5} />
            <span>Filters</span>
            {(filters.category !== 'all' || filters.card_networks.length > 0 || selectedBanks.length > 0 || filters.annualFees || eligibilitySubmitted) && (
              <span className="ml-1 px-2 py-0.5 bg-brand-primary text-white text-xs rounded-full font-semibold">
                {[filters.category !== 'all', filters.card_networks.length > 0, selectedBanks.length > 0, filters.annualFees, eligibilitySubmitted].filter(Boolean).length}
              </span>
            )}
          </button>

          {/* Divider */}
          {selectedCards.length > 0 && (
            <>
              <span className="h-5 w-px bg-brand-surface" />
              <button
                onClick={() => {
                  trackComparePanelViewed(selectedCards.length);
                  window.dispatchEvent(new Event('openComparison'));
                }}
                className="text-brand-primary font-semibold text-sm h-11 px-1"
              >
                View compare
              </button>
            </>
          )}
        </div>
      </div>
    )}

    {/* Genius Dialog */}
    <GeniusDialog open={showGeniusDialog} onOpenChange={setShowGeniusDialog} category={filters.category} onSubmit={handleGeniusSubmit} />

{/* Comparison Pill - visible on mobile & desktop */}
    <ComparePill />

    <Footer />
  </div>;
};
export default CardListing;