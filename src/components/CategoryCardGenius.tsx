"use client";
import PageHero from "@/components/PageHero";
import { analytics } from "@/services/analytics";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Utensils, Fuel, Plane, Coffee, ShoppingCart, CreditCard, ChevronDown, TrendingUp, Sparkles, Loader2 } from "lucide-react";
import { cardService, SpendingData } from "@/services/cardService";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { SpendingInput } from "./ui/spending-input";
import { useRouter } from "next/navigation";
import { redirectToCardApplication } from "@/utils/redirectHandler";
import { toast } from "sonner";
import { enrichCardGeniusResults, CardGeniusResult } from "@/lib/cardGenius";
import { feeCalc } from "@/lib/feeUtils";
import { sanitizeHtml } from "@/lib/sanitize";
import { getCardStatus, isApplyDisabled, CARD_STATUS_LABEL } from '@/utils/cardStatus';
import {
  trackCcgCategorySelected,
  trackCcgSpendsFilled,
  trackCcgCalculateClicked,
  trackCcgResultsView,
  trackCcgResultCardClicked,
  trackCcgApplyNowClicked,
  trackCcgResetClicked,
} from "@/services/journeyTrack";
import { useState, useEffect, useRef } from "react";


const formatCategoryName = (raw: string | null | undefined): string => {
  if (!raw) return "";
  return raw
    .toString()
    .trim()
    .replace(/[_]+/g, " ") // underscores -> spaces
    .replace(/\s+/g, " ") // collapse multiple spaces
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

interface CategoryQuestion {
  field: keyof SpendingData;
  question: string;
  emoji: string;
  min: number;
  max: number;
  step: number;
  showCurrency?: boolean;
  showRupee?: boolean;
  suffix?: string;
  optional?: boolean;
}

interface CategoryConfig {
  id: string;
  name: string;
  icon: any;
  color: string;
  questions: CategoryQuestion[];
}
// General tips only: no statistics or savings claims without proof on file (guardrails section 10)
const creditCardFacts = [
  "Reward rates often differ by category, so one card rarely suits every spend.",
  "Lifetime free means no joining or annual fee. Interest and late fees can still apply.",
  "Many annual fees are waived once you cross a yearly spend set by the bank.",
  "Paying the full amount due by the due date avoids interest on purchases.",
  "Lounge access can depend on how much you spent in the previous quarter.",
  "Reward points can be worth different amounts depending on how you redeem them.",
  "Applying for many cards at once can lower your credit score.",
  "Fuel and rent spends are often excluded from rewards. Check the exclusions list.",
];
const categories: CategoryConfig[] = [{
  id: 'shopping',
  name: 'Shopping',
  icon: ShoppingBag,
  color: 'text-brand-accent',
  questions: [{
    field: 'amazon_spends',
    question: 'How much do you spend on Amazon in a month?',
    emoji: '🛍️',
    min: 0,
    max: 100000,
    step: 500
  }, {
    field: 'flipkart_spends',
    question: 'How much do you spend on Flipkart in a month?',
    emoji: '📦',
    min: 0,
    max: 100000,
    step: 500
  }, {
    field: 'other_online_spends',
    question: 'How much do you spend on other online shopping?',
    emoji: '💸',
    min: 0,
    max: 50000,
    step: 500
  }, {
    field: 'other_offline_spends',
    question: 'How much do you spend at local shops or offline stores monthly?',
    emoji: '🏪',
    min: 0,
    max: 100000,
    step: 1000
  }]
}, {
  id: 'bills',
  name: 'Paying bills',
  icon: CreditCard,
  color: 'text-brand-accent',
  questions: [{
    field: 'mobile_phone_bills',
    question: 'How much do you spend on recharging your mobile or Wi-Fi monthly?',
    emoji: '📱',
    min: 0,
    max: 10000,
    step: 100
  }, {
    field: 'electricity_bills',
    question: "What's your average monthly electricity bill?",
    emoji: '⚡️',
    min: 0,
    max: 10000,
    step: 100
  }, {
    field: 'water_bills',
    question: 'And what about your monthly water bill?',
    emoji: '💧',
    min: 0,
    max: 5000,
    step: 100
  }]
}, {
  id: 'fuel',
  name: 'Fuel',
  icon: Fuel,
  color: 'text-brand-accent',
  questions: [{
    field: 'fuel',
    question: 'How much do you spend on fuel in a month?',
    emoji: '⛽',
    min: 0,
    max: 20000,
    step: 500
  }]
}, {
  id: 'travel',
  name: 'Flight & hotel',
  icon: Plane,
  color: 'text-brand-accent',
  questions: [{
    field: 'flights_annual',
    question: 'How much do you spend on flights in a year?',
    emoji: '✈️',
    min: 0,
    max: 500000,
    step: 5000
  }, {
    field: 'hotels_annual',
    question: 'How much do you spend on hotel stays in a year?',
    emoji: '🛌',
    min: 0,
    max: 300000,
    step: 5000
  }, {
    field: 'domestic_lounge_usage_quarterly',
    question: 'How often do you visit domestic airport lounges in a year?',
    emoji: '🇮🇳',
    min: 0,
    max: 50,
    step: 1,
    showCurrency: false,
    suffix: ' visits',
    optional: true
  }, {
    field: 'international_lounge_usage_quarterly',
    question: 'Plus, what about international airport lounges?',
    emoji: '🌎',
    min: 0,
    max: 50,
    step: 1,
    showCurrency: false,
    suffix: ' visits',
    optional: true
  }]
}, {
  id: 'food_delivery',
  name: 'Food delivery',
  icon: Coffee,
  color: 'text-brand-accent',
  questions: [{
    field: 'online_food_ordering',
    question: 'How much do you spend on food delivery apps in a month?',
    emoji: '🛵🍜',
    min: 0,
    max: 30000,
    step: 500
  }]
}, {
  id: 'grocery',
  name: 'Grocery',
  icon: ShoppingCart,
  color: 'text-brand-accent',
  questions: [{
    field: 'grocery_spends_online',
    question: 'How much do you spend on groceries (Blinkit, Zepto etc.) every month?',
    emoji: '🥦',
    min: 0,
    max: 50000,
    step: 500
  }]
}, {
  id: 'dining',
  name: 'Dining out',
  icon: Utensils,
  color: 'text-brand-accent',
  questions: [{
    field: 'dining_or_going_out',
    question: 'How much do you spend on dining out in a month?',
    emoji: '🥗',
    min: 0,
    max: 30000,
    step: 500
  }]
}];
const CGCAT_KEYS = {
  responses: 'cgcat_responses',
  selectedCategory: 'cgcat_selectedCategory',
  showQuestions: 'cgcat_showQuestions',
  currentQuestionIndex: 'cgcat_currentQuestionIndex',
  results: 'cgcat_results',
} as const;

const cgcatSsGet = <T,>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; }
};
const cgcatSsSet = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
};
const cgcatSsClear = (...keys: string[]) => {
  if (typeof window === 'undefined') return;
  keys.forEach(k => sessionStorage.removeItem(k));
};

const CategoryCardGenius = () => {
  const router = useRouter();
  const resultsRef = useRef<HTMLDivElement>(null);
  const resultsViewTrackedRef = useRef(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
const [showQuestions, setShowQuestions] = useState<boolean>(false);
const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
const [responses, setResponses] = useState<Record<string, number>>({});
const [loading, setLoading] = useState(false);
const [results, setResults] = useState<CardGeniusResult[]>([]);

useEffect(() => {
  setSelectedCategory(cgcatSsGet(CGCAT_KEYS.selectedCategory, null));
  setShowQuestions(cgcatSsGet(CGCAT_KEYS.showQuestions, false));
  setCurrentQuestionIndex(cgcatSsGet(CGCAT_KEYS.currentQuestionIndex, 0));
  setResponses(cgcatSsGet(CGCAT_KEYS.responses, {}));
  setResults(cgcatSsGet(CGCAT_KEYS.results, []));
}, []);
  const [currentFactIndex, setCurrentFactIndex] = useState(0);
  const [cardCatalog, setCardCatalog] = useState<any[]>([]);
  const [cardCatalogLoading, setCardCatalogLoading] = useState(false);

  // Rotate facts during loading
  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setCurrentFactIndex(prev => (prev + 1) % creditCardFacts.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [loading]);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const fetchCatalog = async () => {
      const baseParams = {
        slug: "",
        banks_ids: [],
        card_networks: [],
        annualFees: "",
        credit_score: "",
        sort_by: "",
        free_cards: "",
        eligiblityPayload: {},
        cardGeniusPayload: []
      };

      try {
        setCardCatalogLoading(true);
        const response = await cardService.getCardListing(baseParams, controller.signal);
        if (!isMounted) return;

        const data = Array.isArray(response?.data?.cards)
          ? response.data.cards
          : Array.isArray(response?.data)
            ? response.data
            : [];
        setCardCatalog(Array.isArray(data) ? data : []);
      } catch (error: any) {
        if (error?.name === 'AbortError') {
          return;
        }
        console.error('Failed to preload card catalog:', error);
      } finally {
        if (isMounted) {
          setCardCatalogLoading(false);
        }
      }
    };

    fetchCatalog();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Persist spend flow state to sessionStorage so navigation away and back restores values
  useEffect(() => { cgcatSsSet(CGCAT_KEYS.responses, responses); }, [responses]);
  useEffect(() => { cgcatSsSet(CGCAT_KEYS.selectedCategory, selectedCategory); }, [selectedCategory]);
  useEffect(() => { cgcatSsSet(CGCAT_KEYS.showQuestions, showQuestions); }, [showQuestions]);
  useEffect(() => { cgcatSsSet(CGCAT_KEYS.currentQuestionIndex, currentQuestionIndex); }, [currentQuestionIndex]);
  useEffect(() => { cgcatSsSet(CGCAT_KEYS.results, results); }, [results]);

  const selectedCategoryData = categories.find(c => c.id === selectedCategory);
  const currentQuestion = selectedCategoryData?.questions[currentQuestionIndex];
  const handleCategorySelect = (categoryId: string) => {
    analytics.trackGeniusStart(categoryId);
    trackCcgCategorySelected(categoryId);
    // Clear persisted data for the old category before starting fresh
    cgcatSsClear(...Object.values(CGCAT_KEYS));
    setSelectedCategory(categoryId);
    setShowQuestions(true);
    setCurrentQuestionIndex(0);
    setResponses({});
    setResults([]);
    resultsViewTrackedRef.current = false;
  };
  const handleNext = () => {
    if (!selectedCategoryData) return;

    // Track analytics for the answer
    const currentQ = selectedCategoryData.questions[currentQuestionIndex];
    if (currentQ) {
      analytics.trackGeniusStep(currentQ.field, responses[currentQ.field]);
    }

    if (currentQuestionIndex < selectedCategoryData.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleCalculate();
    }
  };
  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  const handleCalculate = async () => {
    if (!selectedCategoryData) return;

    trackCcgCalculateClicked(selectedCategory || 'unknown');

    const requiredQuestions = selectedCategoryData.questions.filter(q => !q.optional);
    const questionsToCheck = requiredQuestions.length > 0 ? requiredQuestions : selectedCategoryData.questions;
    const hasValue = questionsToCheck.some(q => {
      const val = responses[q.field];
      return typeof val === 'number' && val > 0;
    });

    if (!hasValue) {
      toast.error("Please fill at least one required field before viewing your results.");
      setCurrentQuestionIndex(0);
      return;
    }
    trackCcgSpendsFilled(selectedCategory || 'unknown', responses);
    setLoading(true);
    setCurrentFactIndex(0);
    try {
      const payload: SpendingData = {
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
        insurance_health_annual: 0,
        life_insurance: 0,
        offline_grocery: 0,
        rent: 0,
        school_fees: 0,
        ...responses
      };

      const response = await cardService.calculateCardGenius(payload);
      const savingsArray = Array.isArray(response?.data?.savings)
        ? response.data.savings
        : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.cards)
            ? response.data.cards
            : [];

      if (!savingsArray.length) {
        toast.error("We couldn't find matching cards. Try adjusting your inputs.");
        setResults([]);
        return;
      }

      const enriched = await enrichCardGeniusResults({
        savings: savingsArray,
        responses,
        fetchDetails: true
      });

      const topCards = enriched.slice(0, 3);

      setResults(topCards);
      analytics.trackGeniusComplete(selectedCategory || 'unknown', topCards.length);
      if (!resultsViewTrackedRef.current) {
        resultsViewTrackedRef.current = true;
        trackCcgResultsView(
          selectedCategory || 'unknown',
          topCards.length,
          topCards[0]?.card_name || 'unknown'
        );
      }

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 100);
    } catch (error) {
      console.error('Error calculating:', error);
      toast.error("Something went wrong while crunching the numbers. Please retry.");
    } finally {
      setLoading(false);
    }
  };
  const resetCalculator = () => {
    trackCcgResetClicked();
    cgcatSsClear(...Object.values(CGCAT_KEYS));
    setSelectedCategory(null);
    setShowQuestions(false);
    setCurrentQuestionIndex(0);
    setResponses({});
    setResults([]);
    resultsViewTrackedRef.current = false;
  };
  const getTotalSpending = () => {
    return Object.values(responses).reduce((sum, val) => sum + val, 0);
  };
  const findCatalogMatch = (card: any) => {
    if (!Array.isArray(cardCatalog) || cardCatalog.length === 0) {
      return null;
    }

    const probes = [card.seo_card_alias, card.card_alias, card.slug, card.card_name, card.name]
      .filter(Boolean)
      .map((value: string) => value.toString().trim().toLowerCase());

    return cardCatalog.find((catalogCard: any) => {
      const catalogAliases = [catalogCard.seo_card_alias, catalogCard.card_alias, catalogCard.slug, catalogCard.name]
        .filter(Boolean)
        .map((value: string) => value.toString().trim().toLowerCase());

      return catalogAliases.some(alias => probes.includes(alias));
    }) || null;
  };
  const handleViewDetails = (card: any, index?: number) => {
    try {
      const matchingCard = findCatalogMatch(card);
      analytics.trackGeniusResultClick(matchingCard?.card_name || card.card_name || 'unknown');
      analytics.trackCardAction('View Details', matchingCard?.card_name || card.card_name || 'unknown');

      const alias = matchingCard?.seo_card_alias || matchingCard?.card_alias || matchingCard?.slug || card.seo_card_alias || card.card_alias || card.slug;
      trackCcgResultCardClicked(
        alias,
        matchingCard?.card_name || card.card_name || card.name || 'unknown',
        selectedCategory || 'unknown',
        typeof index === 'number' ? index + 1 : undefined
      );
      if (alias) {
        router.push(`/cards/${alias}`);
      } else {
        console.warn('No alias found to navigate', {
          card
        });
      }
    } catch (error) {
      console.error('Error navigating to card details:', error);
    }
  };
  const handleApplyNow = (card: any) => {
    try {
      const matchingCard = findCatalogMatch(card) || card;
      analytics.trackGeniusResultClick(matchingCard.card_name || matchingCard.name || card.card_name || 'unknown');
      analytics.trackCardAction('Apply Now', matchingCard.card_name || matchingCard.name || card.card_name || 'unknown');
      trackCcgApplyNowClicked(
        matchingCard.card_name || matchingCard.name || card.card_name || 'unknown',
        matchingCard.seo_card_alias || matchingCard.card_alias || matchingCard.slug || card.seo_card_alias || card.card_alias || card.slug,
        selectedCategory || 'unknown'
      );

      redirectToCardApplication(matchingCard);
    } catch (error) {
      console.error('Error applying for card:', error);
      handleViewDetails(card);
    }
  };
  return <>
    <PageHero
      pill="Card tools"
      title={<>The top cards for <span className="sl-mark">one category</span></>}
      lede="Pick where you spend, answer a few questions, and see three cards ranked by estimated yearly savings."
    />
    <section className="pt-10 pb-12 sm:pb-20 bg-brand-page">
    <div className="section-shell">
      {/* Category Selection - Always visible */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4 mb-8 sm:mb-12">
        {categories.map(category => <button key={category.id} onClick={() => handleCategorySelect(category.id)} className={`sm-card sm-card-hover p-4 sm:p-6 transition-all text-center group relative overflow-hidden touch-target ${selectedCategory === category.id ? 'border-brand-primary bg-brand-surface' : ''}`}>
          <div className="absolute inset-0 bg-brand-surface opacity-0 group-hover:opacity-100 transition-opacity" />
          <category.icon className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 mx-auto mb-2 sm:mb-3 ${category.color} relative z-10`} strokeWidth={1.5} />
          <p className="text-xs sm:text-sm font-semibold text-brand-ink relative z-10">{category.name}</p>
        </button>)}
      </div>

      {/* Results Section */}
      {results && results.length > 0 ? <div ref={resultsRef} className="animate-fade-in scroll-mt-20">
        <div className="text-center mb-8">
          <div className="sm-chip inline-flex items-center gap-2 px-4 py-2 mb-4">
            <TrendingUp className="w-4 h-4" strokeWidth={1.5} />
            <span className="font-semibold">Your personalised results</span>
          </div>
          <h3 className="text-3xl md:text-4xl font-serif font-semibold text-brand-ink mb-3">Top 3 cards just for you</h3>
          <p className="text-base text-brand-text">
            Based on your ₹{getTotalSpending().toLocaleString('en-IN')} monthly {selectedCategoryData?.name.toLowerCase()} spending
          </p>
        </div>

        <div className="cards-grid mb-8 sm:mb-12">
          {results.map((card: any, index: number) => <div key={card.id || index} className="sm-card sm-card-hover overflow-hidden transition-all duration-300 relative">
            {index === 0 && <div className="absolute top-4 right-4 z-10">
              <Badge className="rounded-full bg-brand-surface text-brand-ink border border-brand-line px-3 py-1 text-xs font-semibold hover:bg-brand-surface">
                🏆 Best Match
              </Badge>
            </div>}

            {getCardStatus(card) && <div className="absolute top-4 left-4 z-10">
              <span className="bg-brand-surface text-brand-ink rounded px-2 py-0.5 text-xs">
                {CARD_STATUS_LABEL[getCardStatus(card)!]}
              </span>
            </div>}

            {/* Card Image */}
            <div className="relative h-64 overflow-hidden bg-brand-surface">
              <img src={card.card_bg_image || '/placeholder.svg'} alt={card.card_name} className="w-full h-full object-contain p-8" onError={e => { e.currentTarget.src = '/placeholder.svg'; }} />
            </div>

            <div className="p-6">
              {/* Card Name */}
              <h3 className="text-xl md:text-2xl font-serif font-semibold text-brand-ink mb-4 min-h-[3rem] line-clamp-2">{card.card_name}</h3>

              {/* Savings Highlight - Prominent */}
              <div className="bg-brand-surface border border-brand-line rounded-panel p-5 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
                    <span className="sm-eyebrow">You'll Save</span>
                  </div>
                  <Badge variant="outline" className="rounded-full text-xs text-brand-ink border-brand-line">Per year</Badge>
                </div>
                <p className="text-3xl md:text-4xl font-serif font-semibold text-brand-ink mb-2">
                  ₹{Math.round(card.net_savings ?? 0).toLocaleString('en-IN')}
                </p>
                <div className="space-y-1 text-xs text-brand-muted font-medium">
                  {card.total_savings_yearly ? (
                    <p>Base savings: ₹{Math.round(card.total_savings_yearly).toLocaleString('en-IN')}</p>
                  ) : null}
                  {card.total_extra_benefits ? <p>Milestones: +₹{Math.round(card.total_extra_benefits).toLocaleString('en-IN')}</p> : null}
                  {card.airport_lounge_value > 0 && (
                    <>
                      {card.domestic_lounge_value > 0 && (
                        <p>Domestic lounges: +₹{Math.round(card.domestic_lounge_value).toLocaleString('en-IN')} ({Math.min(responses['domestic_lounge_usage_quarterly'] || 0, card.domestic_lounges_unlocked || 0)} visits × ₹750)</p>
                      )}
                      {card.international_lounge_value > 0 && (
                        <p>International lounges: +₹{Math.round(card.international_lounge_value).toLocaleString('en-IN')} ({Math.min(responses['international_lounge_usage_quarterly'] || 0, card.international_lounges_unlocked || 0)} visits × ₹1,250)</p>
                      )}
                    </>
                  )}
                  {(feeCalc(card.joining_fee_text).withGST + feeCalc(card.annual_fee_text).withGST) > 0 ? <p>Fees deducted: -₹{(feeCalc(card.joining_fee_text).withGST + feeCalc(card.annual_fee_text).withGST).toLocaleString('en-IN')}</p> : null}
                </div>
              </div>

              {/* Fees */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-brand-surface rounded-panel mb-4">
                <div className="relative group cursor-default">
                  <p className="text-xs text-brand-muted">Joining fee</p>
                  <p className="font-semibold text-brand-ink">{feeCalc(card.joining_fee_text).display}</p>
                  {feeCalc(card.joining_fee_text).tooltip && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50 bg-brand-ink text-white text-xs rounded px-2 py-1 whitespace-nowrap pointer-events-none">
                      {feeCalc(card.joining_fee_text).tooltip}
                    </div>
                  )}
                </div>
                <div className="relative group cursor-default">
                  <p className="text-xs text-brand-muted">Annual fee</p>
                  <p className="font-semibold text-brand-ink">{feeCalc(card.annual_fee_text).display}</p>
                  {feeCalc(card.annual_fee_text).tooltip && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-50 bg-brand-ink text-white text-xs rounded px-2 py-1 whitespace-nowrap pointer-events-none">
                      {feeCalc(card.annual_fee_text).tooltip}
                    </div>
                  )}
                </div>
              </div>

              {/* Savings Breakdown */}
              {(card.spending_breakdown && Object.keys(card.spending_breakdown).length > 0) || (card.airport_lounge_value && card.airport_lounge_value > 0) ? (
                <details className="mb-4 bg-white border border-brand-line rounded-panel p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-primary hover:text-brand-primary-hover flex items-center gap-2">
                    <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                    See detailed savings breakdown
                  </summary>
                  <div className="mt-3 space-y-3">
                    {/* Spending Category Breakdown */}
                    {card.spending_breakdown && Object.entries(card.spending_breakdown).map(([key, data]: [string, any]) => {
                      const savingsValue = Number(data?.savings ?? data?.total_savings ?? 0);
                      const spendValue = Number(data?.spend ?? data?.spending ?? 0);
                      if (!savingsValue && !spendValue) return null;

                      // Always format category name nicely (API may return underscored keys)
                      const rawName =
                        typeof data?.on === "string" && data.on.trim().length > 0
                          ? data.on
                          : key;
                      const categoryName = formatCategoryName(rawName);

                      return (
                        <div key={key} className="bg-white rounded-panel p-4 border border-brand-line">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <h4 className="text-sm font-semibold text-brand-ink mb-1">
                                {categoryName}
                              </h4>
                              {spendValue > 0 && (
                                <p className="text-xs text-brand-muted">
                                  On ₹{spendValue.toLocaleString('en-IN')} spend
                                </p>
                              )}
                            </div>
                            <div className="text-right ml-4">
                              <span className="text-lg font-serif font-semibold text-brand-ink">
                                +₹{Math.round(savingsValue).toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>

                          {(() => {
                            if (!Array.isArray(data?.explanation)) return null;
                            const meaningfulBlocks = data.explanation
                              .filter((block: any) => typeof block === 'string' && block.trim() !== '' && block.trim() !== '0');
                            if (!meaningfulBlocks.length) return null;
                            const combinedHtml = meaningfulBlocks
                              .map(block => `<p>${block}</p>`)
                              .join('');
                            return (
                              <div className="mt-3 pt-3 border-t border-brand-line">
                                <div
                                  className="text-xs text-brand-text leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-strong:text-brand-ink prose-strong:font-semibold"
                                  dangerouslySetInnerHTML={{
                                    __html: sanitizeHtml(combinedHtml)
                                  }}
                                />
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}

                    {/* Airport Lounge Breakdown */}
                    {card.airport_lounge_value > 0 && (
                      <div className="mt-4 pt-4 border-t border-brand-line">
                        <h3 className="sm-eyebrow mb-3">
                          Airport lounge benefits
                        </h3>

                        <div className="space-y-3">
                          {card.domestic_lounge_value > 0 && (
                            <div className="bg-white rounded-panel p-4 border border-brand-line">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex-1">
                                  <h4 className="text-sm font-semibold text-brand-ink mb-1">
                                    Domestic Airport Lounges 🇮🇳
                                  </h4>
                                  <p className="text-xs text-brand-muted">
                                    {Math.min(responses['domestic_lounge_usage_quarterly'] || 0, card.domestic_lounges_unlocked || 0)} visits × ₹750
                                    {card.domestic_lounges_unlocked && card.domestic_lounges_unlocked > 0 && (
                                      <span className="ml-1">(Card allows up to {card.domestic_lounges_unlocked} visits)</span>
                                    )}
                                  </p>
                                </div>
                                <div className="text-right ml-4">
                                  <span className="text-lg font-serif font-semibold text-brand-ink">
                                    +₹{card.domestic_lounge_value.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {card.international_lounge_value > 0 && (
                            <div className="bg-white rounded-panel p-4 border border-brand-line">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex-1">
                                  <h4 className="text-sm font-semibold text-brand-ink mb-1">
                                    International Airport Lounges 🌎
                                  </h4>
                                  <p className="text-xs text-brand-muted">
                                    {Math.min(responses['international_lounge_usage_quarterly'] || 0, card.international_lounges_unlocked || 0)} visits × ₹1,250
                                    {card.international_lounges_unlocked && card.international_lounges_unlocked > 0 && (
                                      <span className="ml-1">(Card allows up to {card.international_lounges_unlocked} visits)</span>
                                    )}
                                  </p>
                                </div>
                                <div className="text-right ml-4">
                                  <span className="text-lg font-serif font-semibold text-brand-ink">
                                    +₹{card.international_lounge_value.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}

                          {card.airport_lounge_value > 0 && (
                            <div className="bg-brand-surface rounded-panel p-4 border border-brand-line">
                              <div className="flex justify-between items-center">
                                <span className="font-semibold text-brand-ink">
                                  Total lounge value
                                </span>
                                <span className="text-xl font-serif font-semibold text-brand-ink">
                                  +₹{card.airport_lounge_value.toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </details>
              ) : null}

              {/* CTA Buttons */}
              <div className="space-y-2">
                {!isApplyDisabled(card) && <Button className="w-full" size="lg" onClick={() => handleApplyNow(card)}>
                  Apply now
                </Button>}
                <Button variant="outline" className="w-full" size="sm" onClick={() => handleViewDetails(card, index)}>
                  View details
                </Button>
              </div>
            </div>
          </div>)}
        </div>
      </div> : loading ? (/* Loading State with Fun Facts */
        <div className="max-w-2xl mx-auto text-center animate-fade-in">
          <div className="sm-card p-6 sm:p-12">
            <div className="mb-8">
              <Loader2 className="w-16 h-16 mx-auto text-brand-accent animate-spin" strokeWidth={1.5} />
            </div>
            <h3 className="text-xl md:text-2xl font-serif font-semibold text-brand-ink mb-4">Crunching the numbers...</h3>
            <p className="text-brand-text mb-8">
              Comparing cards against the spending you entered
            </p>
            <div className="bg-brand-surface rounded-panel p-6 min-h-[100px] flex items-center justify-center">
              <p className="text-base font-medium text-brand-ink animate-fade-in">
                {creditCardFacts[currentFactIndex]}
              </p>
            </div>
          </div>
        </div>) : showQuestions && selectedCategoryData && currentQuestion ? (/* Questions Section */
          <div className="max-w-3xl mx-auto animate-fade-in">
            {/* Progress */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-brand-muted">
                  Question {currentQuestionIndex + 1} of {selectedCategoryData.questions.length}
                </span>
                <span className="text-sm font-semibold text-brand-ink">
                  {Math.round((currentQuestionIndex + 1) / selectedCategoryData.questions.length * 100)}% Complete
                </span>
              </div>
              <div className="w-full h-2 bg-brand-surface rounded-full overflow-hidden">
                <div className="h-full bg-brand-primary rounded-full transition-all duration-500" style={{
                  width: `${(currentQuestionIndex + 1) / selectedCategoryData.questions.length * 100}%`
                }} />
              </div>
            </div>

            {/* Question */}
            <SpendingInput question={currentQuestion.question} emoji={currentQuestion.emoji} value={responses[currentQuestion.field] || 0} onChange={value => setResponses(prev => ({
              ...prev,
              [currentQuestion.field]: value
            }))} min={currentQuestion.min} max={currentQuestion.max} step={currentQuestion.step} showCurrency={currentQuestion.showCurrency ?? true} showRupee={currentQuestion.showRupee ?? true} suffix={currentQuestion.suffix || ""} />

            {/* Navigation */}
            <div className="flex gap-4 mt-8">
              <Button variant="outline" size="lg" onClick={handlePrev} disabled={currentQuestionIndex === 0} className="flex-1">
                Previous
              </Button>
              <Button size="lg" onClick={handleNext} disabled={loading} className="flex-1">
                {currentQuestionIndex === selectedCategoryData.questions.length - 1 ? <>
                  Show my results
                  <Sparkles className="ml-2 w-4 h-4" strokeWidth={1.5} />
                </> : 'Next'}
              </Button>
            </div>

            <div className="text-center mt-6">
              <button onClick={resetCalculator} className="text-brand-muted hover:text-brand-primary font-medium transition-colors text-sm">
                ← Choose Different Category
              </button>
            </div>
          </div>) : (/* Initial State - Instructions */
        <div className="max-w-2xl mx-auto text-center sm-card p-6 sm:p-8">
          <p className="text-base text-brand-text mb-6">
            💡 <strong className="font-semibold text-brand-ink">How it works:</strong> Pick a category above, answer quick questions about your spending,
            and instantly see the top 3 cards that'll save you the most money
          </p>
          <div className="flex items-center justify-center gap-6 sm:gap-8 text-sm text-brand-text flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-brand-surface border border-brand-line text-brand-accent font-serif font-semibold flex items-center justify-center text-lg">1</div>
              <span className="font-medium">Choose category</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-brand-surface border border-brand-line text-brand-accent font-serif font-semibold flex items-center justify-center text-lg">2</div>
              <span className="font-medium">Answer questions</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-brand-surface border border-brand-line text-brand-accent font-serif font-semibold flex items-center justify-center text-lg">3</div>
              <span className="font-medium">Get top 3 cards</span>
            </div>
          </div>
        </div>)}
    </div>
  </section>
  </>;
};
export default CategoryCardGenius;