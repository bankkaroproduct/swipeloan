"use client";
import { useState, useEffect, useRef } from "react";
import { analytics } from "@/services/analytics";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SpendingInput } from "@/components/ui/spending-input";
import { ArrowLeft, ArrowRight, Loader2, Trophy, TrendingUp, Award, Sparkles, ChevronDown, Shield, CheckCircle2, Zap, Home } from "lucide-react";
import { cardService, SpendingData } from "@/services/cardService";
import { toast } from "sonner";
import { CardSearchDropdown } from "@/components/CardSearchDropdown";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { redirectToCardApplication } from "@/utils/redirectHandler";
import { trackBmcApplyNowClicked, trackBmcPageView, trackBmcCardSelected, trackBmcSpendsFilled, trackBmcRevealCardClicked, trackBmcResultsView, trackBmcResultCardClicked, trackBmcResetClicked } from "@/services/journeyTrack";
import { Badge } from "@/components/ui/badge";
import Navigation from "@/components/Navigation";
import PageHero from "@/components/PageHero";
import Footer from "@/components/Footer";
import { getCardStatus, isApplyDisabled, CARD_STATUS_LABEL } from '@/utils/cardStatus';
interface CategorySavings {
  category: string;
  emoji: string;
  userSaving: number;
  geniusSaving: number;
}
interface Card {
  id: number;
  name: string;
  seo_card_alias: string;
  image: string;
  banks?: {
    name: string;
  };
  annual_saving?: number;
  total_savings_yearly?: number;
  joining_fee?: string;
  joining_fees?: string;
  joining_fee_text?: string;
  joining_fee_offset?: string;
  card_type?: string;
  annual_fee?: string;
  annual_fee_text?: string;
  annual_fee_waiver?: string;
  reward_rate?: string;
  welcome_bonus?: string;
  milestone_benefits_only?: number;
  total_extra_benefits?: number;
  key_benefits?: string[];
  spending_breakdown_array?: SpendingBreakdownItem[];
  network_url?: string;
  cg_network_url?: string;
  ck_store_url?: string;
  sourceable?: boolean;
  invite_only?: boolean;
}
interface SpendingBreakdownItem {
  on: string;
  spend: number;
  points_earned: number;
  savings: number;
  explanation?: string;
  conv_rate?: number;
  maxCap?: number;
}
interface SpendingQuestion {
  field: keyof SpendingData;
  question: string;
  emoji: string;
  min: number;
  max: number;
  step: number;
  isCount?: boolean;
}
const questions: SpendingQuestion[] = [{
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
}, {
  field: 'grocery_spends_online',
  question: 'How much do you spend on groceries (Blinkit, Zepto etc.) every month?',
  emoji: '🥦',
  min: 0,
  max: 50000,
  step: 500
}, {
  field: 'offline_grocery',
  question: 'How much do you spend on groceries at physical stores monthly?',
  emoji: '🛒',
  min: 0,
  max: 50000,
  step: 500
}, {
  field: 'online_food_ordering',
  question: 'How much do you spend on food delivery apps in a month?',
  emoji: '🛵🍜',
  min: 0,
  max: 30000,
  step: 500
}, {
  field: 'fuel',
  question: 'How much do you spend on fuel in a month?',
  emoji: '⛽',
  min: 0,
  max: 20000,
  step: 500
}, {
  field: 'dining_or_going_out',
  question: 'How much do you spend on dining out in a month?',
  emoji: '🥗',
  min: 0,
  max: 30000,
  step: 500
}, {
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
  isCount: true
}, {
  field: 'international_lounge_usage_quarterly',
  question: 'Plus, what about international airport lounges?',
  emoji: '🌎',
  min: 0,
  max: 50,
  step: 1,
  isCount: true
}, {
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
  max: 20000,
  step: 500
}, {
  field: 'water_bills',
  question: 'And what about your monthly water bill?',
  emoji: '💧',
  min: 0,
  max: 5000,
  step: 100
}, {
  field: 'insurance_car_or_bike_annual',
  question: 'How much do you pay for car or bike insurance annually?',
  emoji: '🚗',
  min: 0,
  max: 50000,
  step: 1000
}, {
  field: 'insurance_health_annual',
  question: 'How much do you pay for health insurance annually?',
  emoji: '🏥',
  min: 0,
  max: 100000,
  step: 1000
}, {
  field: 'life_insurance',
  question: 'How much do you pay for life insurance annually?',
  emoji: '🛡️',
  min: 0,
  max: 200000,
  step: 1000
}, {
  field: 'rent',
  question: 'How much do you pay for house rent every month?',
  emoji: '🏠',
  min: 0,
  max: 100000,
  step: 1000
}, {
  field: 'school_fees',
  question: 'How much do you pay in school fees monthly?',
  emoji: '🎓',
  min: 0,
  max: 50000,
  step: 1000
}];
const BeatMyCard = () => {
  const router = useRouter();
  const [step, setStep] = useState<'select' | 'questions' | 'results'>('select');
  const [cards, setCards] = useState<Card[]>([]);
  const [filteredCards, setFilteredCards] = useState<Card[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState<SpendingData>({});
  const [isCalculating, setIsCalculating] = useState(false);
  const [userCardData, setUserCardData] = useState<Card | null>(null);
  const [geniusCardData, setGeniusCardData] = useState<Card | null>(null);
  const [categorySavings, setCategorySavings] = useState<CategorySavings[]>([]);
  const resultsViewTracked = useRef(false);
  useEffect(() => {
    trackBmcPageView('beat_my_card');
    fetchCards();
  }, []);
  const fetchCards = async () => {
    setIsLoading(true);
    try {
      const response = await cardService.getPartnerCards();
      let cardData: Card[] = [];
      if (response.status === "success" && response.data) {
        if (Array.isArray(response.data.cards)) {
          cardData = response.data.cards;
        } else if (Array.isArray(response.data)) {
          cardData = response.data;
        }
      }
      setCards(cardData);
      setFilteredCards(cardData);
    } catch (error) {
      toast.error("Failed to fetch cards");
      console.error('API error:', error instanceof Error ? error.message : 'Unknown error');
      setCards([]);
      setFilteredCards([]);
    } finally {
      setIsLoading(false);
    }
  };
  const handleCardSelect = (card: Card) => {
    analytics.trackBeatStart(card.name);
    trackBmcCardSelected(card.name, card.seo_card_alias);
    setSelectedCard(card);
    setStep('questions');
  };
  const handleNext = async () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      await calculateResults();
      // Scroll to top smoothly after results are shown
      setTimeout(() => {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }, 100);
    }
  };
  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  const handleSkip = () => {
    // Skip current question (leave value as 0 or undefined)
    handleNext();
  };
  const handleSkipAll = () => {
    const hasAnySpend = Object.entries(responses).some(
      ([key, val]) => !key.includes('lounge_usage') && typeof val === 'number' && val > 0
    );
    if (!hasAnySpend) {
      toast.error("Please answer at least one question so we can find the right card for you");
      return;
    }
    calculateResults();
  };
  const handleApplyNow = async (card: Card | null) => {
    if (!card) return;
    analytics.trackCardAction('Apply Now', card.name);
    analytics.trackBeatSelect(card.name);
    trackBmcApplyNowClicked(selectedCard?.name, card.seo_card_alias, card.name);
    await redirectToCardApplication(card);
  };
  const calculateResults = async () => {
    if (!selectedCard) {
      toast.error("No card selected");
      return;
    }
    trackBmcRevealCardClicked(selectedCard.name);
    trackBmcSpendsFilled(responses);
    resultsViewTracked.current = false;
    setIsCalculating(true);
    try {
      // Ensure all required fields are present with default value of 0
      const completePayload: SpendingData = {
        amazon_spends: responses.amazon_spends || 0,
        flipkart_spends: responses.flipkart_spends || 0,
        other_online_spends: responses.other_online_spends || 0,
        other_offline_spends: responses.other_offline_spends || 0,
        grocery_spends_online: responses.grocery_spends_online || 0,
        offline_grocery: responses.offline_grocery || 0,
        online_food_ordering: responses.online_food_ordering || 0,
        fuel: responses.fuel || 0,
        dining_or_going_out: responses.dining_or_going_out || 0,
        flights_annual: responses.flights_annual || 0,
        hotels_annual: responses.hotels_annual || 0,
        domestic_lounge_usage_quarterly: responses.domestic_lounge_usage_quarterly || 0,
        international_lounge_usage_quarterly: responses.international_lounge_usage_quarterly || 0,
        mobile_phone_bills: responses.mobile_phone_bills || 0,
        electricity_bills: responses.electricity_bills || 0,
        water_bills: responses.water_bills || 0,

        insurance_car_or_bike_annual: responses.insurance_car_or_bike_annual || 0,
        insurance_health_annual: responses.insurance_health_annual || 0,
        life_insurance: responses.life_insurance || 0,
        rent: responses.rent || 0,
        school_fees: responses.school_fees || 0
      };
      const calculateResponse = await cardService.calculateCardGenius(completePayload);

      // API returns: { status: "success", data: { success: true, savings: [...] } }
      if (calculateResponse.status === "success" && calculateResponse.data?.success && calculateResponse.data?.savings && calculateResponse.data.savings.length > 0) {
        const savingsArray = calculateResponse.data.savings;
        // Sort by total_savings to get the top card
        const sortedCards = [...savingsArray].sort((a: any, b: any) => {
          const aSaving = a.total_savings || 0;
          const bSaving = b.total_savings || 0;
          return bSaving - aSaving;
        });
        if (sortedCards.length === 0) {
          toast.error("No savings data returned. Please adjust your spending inputs and try again.");
          return;
        }
        const topCard = sortedCards[0];
        if (!topCard) {
          toast.error("We couldn't find a better card match. Please try again.");
          return;
        }

        // Find the user's selected card in the results by matching seo_card_alias or card_alias
        const userCardInResults = savingsArray.find((card: any) =>
          card.seo_card_alias === selectedCard.seo_card_alias ||
          card.card_alias === selectedCard.seo_card_alias
        );
        if (!userCardInResults) {
          console.error("User's card not found in results. Selected:", selectedCard.seo_card_alias);
          toast.error("Your selected card was not found in the results");
          setStep('select');
          setCurrentStep(0);
          setResponses({});
          return;
        }
        // Try to fetch detailed data for both cards, but use API data as fallback
        let userCardData = null;
        let geniusCardData = null;
        try {
          const [userCard, geniusCard] = await Promise.all([cardService.getCardDetailsByAlias(selectedCard.seo_card_alias).catch(err => {
            console.error("User card fetch failed:", err);
            return null;
          }), cardService.getCardDetailsByAlias(topCard.seo_card_alias).catch(err => {
            console.error("Genius card fetch failed:", err);
            return null;
          })]);

          // User's card data - prioritize image from API response
          if (userCard?.status === "success" && userCard.data?.[0]) {
            userCardData = {
              ...userCard.data[0],
              image: userCardInResults.image || userCard.data[0].image,
              // Use API image first
              annual_saving: userCardInResults.total_savings_yearly || userCardInResults.total_savings || userCardInResults.net_savings || 0,
              total_savings_yearly: userCardInResults.total_savings_yearly || userCardInResults.total_savings || 0,
              spending_breakdown_array: userCardInResults.spending_breakdown_array || []
            };
          } else {
            // Fallback to selected card data with API savings and image
            userCardData = {
              ...selectedCard,
              image: userCardInResults.image || selectedCard.image,
              // Use API image first
              name: userCardInResults.card_name || selectedCard.name,
              annual_saving: userCardInResults.total_savings_yearly || userCardInResults.total_savings || userCardInResults.net_savings || 0,
              total_savings_yearly: userCardInResults.total_savings_yearly || userCardInResults.total_savings || 0,
              spending_breakdown_array: userCardInResults.spending_breakdown_array || []
            };
          }

          // Genius card data - prioritize image from API response
          if (geniusCard?.status === "success" && geniusCard.data?.[0]) {
            geniusCardData = {
              ...geniusCard.data[0],
              image: topCard.image || geniusCard.data[0].image,
              // Use API image first
              annual_saving: topCard.total_savings_yearly || topCard.total_savings || topCard.net_savings || 0,
              total_savings_yearly: topCard.total_savings_yearly || topCard.total_savings || 0,
              spending_breakdown_array: topCard.spending_breakdown_array || []
            };
          } else {
            // Fallback: Create card data from API response with API image
            geniusCardData = {
              id: topCard.id,
              name: topCard.card_name,
              seo_card_alias: topCard.seo_card_alias,
              image: topCard.image || '',
              // Use API image directly
              annual_saving: topCard.total_savings_yearly || topCard.total_savings || topCard.net_savings || 0,
              total_savings_yearly: topCard.total_savings_yearly || topCard.total_savings || 0,
              spending_breakdown_array: topCard.spending_breakdown_array || [],
              banks: {
                name: topCard.card_name.split(' ')[0]
              } // Extract bank name from card name
            };
          }

          // Calculate category-wise savings
          const categoryBreakdown = calculateCategorySavings(responses, userCardData, geniusCardData);
          setCategorySavings(categoryBreakdown);
          setUserCardData(userCardData);
          setGeniusCardData(geniusCardData);

          if (userCardData && geniusCardData) {
            const savingsDiff = (geniusCardData.annual_saving || 0) - (userCardData.annual_saving || 0);
            analytics.trackBeatCompare(userCardData.name, geniusCardData.name, savingsDiff);
            if (!resultsViewTracked.current) {
              trackBmcResultsView(userCardData.name, geniusCardData.name, savingsDiff);
              resultsViewTracked.current = true;
            }
          }

          setStep('results');
        } catch (error) {
          console.error("Error processing card data:", error);
          toast.error("Failed to process card comparison");
        }
      } else {
        console.error("Invalid API response structure:", calculateResponse);
        toast.error("No results found. Please try again.");
      }
    } catch (error) {
      toast.error("Failed to calculate results");
      console.error('Calculate Results Error:', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsCalculating(false);
    }
  };
  const calculateCategorySavings = (spending: SpendingData, userCard: Card, geniusCard: Card): CategorySavings[] => {
    const categories: CategorySavings[] = [];

    // Map of spending categories to display names and emojis
    const categoryMap: {
      [key: string]: {
        name: string;
        emoji: string;
      };
    } = {
      amazon_spends: {
        name: 'Amazon shopping',
        emoji: '🛍️'
      },
      flipkart_spends: {
        name: 'Flipkart shopping',
        emoji: '📦'
      },
      other_online_spends: {
        name: 'Online shopping',
        emoji: '💸'
      },
      other_offline_spends: {
        name: 'Offline shopping',
        emoji: '🏪'
      },
      grocery_spends_online: {
        name: 'Groceries (online)',
        emoji: '🥦'
      },
      offline_grocery: {
        name: 'Groceries (offline)',
        emoji: '🛒'
      },
      online_food_ordering: {
        name: 'Food delivery',
        emoji: '🛵'
      },
      fuel: {
        name: 'Fuel',
        emoji: '⛽'
      },
      dining_or_going_out: {
        name: 'Dining out',
        emoji: '🥗'
      },
      flights_annual: {
        name: 'Flight bookings',
        emoji: '✈️'
      },
      hotels_annual: {
        name: 'Hotel stays',
        emoji: '🛌'
      },
      mobile_phone_bills: {
        name: 'Mobile & WiFi',
        emoji: '📱'
      },
      electricity_bills: {
        name: 'Electricity',
        emoji: '⚡'
      },
      water_bills: {
        name: 'Water',
        emoji: '💧'
      },

      insurance_car_or_bike_annual: {
        name: 'Vehicle insurance',
        emoji: '🚗'
      },
      insurance_health_annual: {
        name: 'Health insurance',
        emoji: '🏥'
      },
      life_insurance: {
        name: 'Life insurance',
        emoji: '🛡️'
      },
      rent: {
        name: 'House rent',
        emoji: '🏠'
      },
      school_fees: {
        name: 'School fees',
        emoji: '🎓'
      }
    };

    // Create lookup maps for both cards' spending breakdown
    const userBreakdownMap = new Map<string, number>();
    const geniusBreakdownMap = new Map<string, number>();

    // Populate user card savings by category
    if (userCard.spending_breakdown_array) {
      userCard.spending_breakdown_array.forEach(item => {
        if (item.on && item.savings) {
          userBreakdownMap.set(item.on, item.savings);
        }
      });
    }

    // Populate genius card savings by category
    if (geniusCard.spending_breakdown_array) {
      geniusCard.spending_breakdown_array.forEach(item => {
        if (item.on && item.savings) {
          geniusBreakdownMap.set(item.on, item.savings);
        }
      });
    }

    // Build category comparison list
    const allCategories = new Set([...userBreakdownMap.keys(), ...geniusBreakdownMap.keys()]);
    allCategories.forEach(categoryKey => {
      if (categoryMap[categoryKey]) {
        const categoryInfo = categoryMap[categoryKey];
        const userSaving = Math.round(userBreakdownMap.get(categoryKey) || 0);
        const geniusSaving = Math.round(geniusBreakdownMap.get(categoryKey) || 0);

        // Only show categories with meaningful savings
        if (userSaving > 0 || geniusSaving > 0) {
          categories.push({
            category: categoryInfo.name,
            emoji: categoryInfo.emoji,
            userSaving: userSaving,
            geniusSaving: geniusSaving
          });
        }
      }
    });

    // Sort by the higher saving value between the two cards
    return categories.sort((a, b) => Math.max(b.userSaving, b.geniusSaving) - Math.max(a.userSaving, a.geniusSaving));
  };
  const isUserWinner = userCardData && geniusCardData && userCardData.annual_saving >= geniusCardData.annual_saving;

  // Render card selection
  if (step === 'select') {
    return <>
      <Navigation />
      <div className="min-h-screen bg-brand-page pb-16">
        <PageHero
          pill="Card tools"
          title={<>Beat <span className="sl-mark">My Card</span></>}
          lede="Choose the card you have now and see whether another one would save you more."
        />
        <div className="section-shell pt-10">
          <div className="max-w-4xl mx-auto min-h-[320px]">
            <CardSearchDropdown cards={filteredCards} selectedCard={selectedCard} onCardSelect={handleCardSelect} onClearSelection={() => setSelectedCard(null)} isLoading={isLoading} />
          </div>
        </div>
      </div>
      <Footer />
    </>;
  }

  // Render questionnaire
  if (step === 'questions') {
    const question = questions[currentStep];
    const progress = (currentStep + 1) / questions.length * 100;
    return <>
      <Navigation />
      <div className="min-h-screen bg-brand-page pt-24 pb-16">
        <div className="container mx-auto px-4 py-8">
          {/* Header with Navigation */}
          <div className="flex items-center justify-between mb-8">
            <Button variant="ghost" onClick={() => router.push('/')} className="gap-2">
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </Button>

            <Button variant="ghost" onClick={() => setStep('select')} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Card selection
            </Button>
          </div>

          <div className="max-w-2xl mx-auto">
            {/* Progress bar */}
            <div className="mb-8">
              <div className="flex justify-between text-sm text-brand-muted mb-2">
                <span>Question {currentStep + 1} of {questions.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <div className="h-2 bg-brand-surface rounded-full overflow-hidden">
                <div className="h-full bg-brand-primary rounded-full transition-all duration-300" style={{
                  width: `${progress}%`
                }} />
              </div>
            </div>

            {/* Question card */}
            <div className="sm-card p-4 sm:p-6 mb-6">
              <SpendingInput question={question.question} emoji={question.emoji} value={responses[question.field] || 0} onChange={value => setResponses({
                ...responses,
                [question.field]: value
              })} min={question.min} max={question.max} step={question.step} showRupee={!question.isCount} />
            </div>

            {/* Navigation buttons */}
            <div className="flex flex-col items-center gap-3 mt-8">
              <div className="flex items-center justify-between w-full gap-4">
                <Button variant="outline" onClick={handlePrev} disabled={currentStep === 0} className="px-6 sm:px-8 h-12">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Previous
                </Button>

                <Button variant="ghost" onClick={handleSkipAll} disabled={isCalculating} className="text-brand-text hover:text-brand-primary hover:bg-transparent font-medium text-sm px-0">
                  {isCalculating ? "Calculating..." : "Skip all"}
                </Button>

                <Button onClick={handleNext} disabled={isCalculating} className="px-6 sm:px-8 h-12">
                  {isCalculating ? <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Calculating...
                  </> : currentStep === questions.length - 1 ? <>
                    See results
                    <Sparkles className="ml-2 h-4 w-4" />
                  </> : <>
                    Next
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>}
                </Button>
              </div>

              <Button variant="ghost" onClick={handleSkip} className="text-sm text-brand-muted hover:text-brand-primary hover:bg-transparent px-0 h-auto">
                Skip this question →
              </Button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>;
  }

  // Render results
  if (step === 'results' && userCardData && geniusCardData) {
    const savingsDifference = Math.abs(geniusCardData.annual_saving - userCardData.annual_saving);
    const monthlySavings = Math.max(Math.round(savingsDifference / 12), 0);
    const maxSavings = Math.max(userCardData.annual_saving, geniusCardData.annual_saving);
    const userAnnualText = userCardData.annual_saving?.toLocaleString('en-IN') || '0';
    const geniusAnnualText = geniusCardData.annual_saving?.toLocaleString('en-IN') || '0';
    const savingsPercent = userCardData.annual_saving > 0 ? ((geniusCardData.annual_saving - userCardData.annual_saving) / userCardData.annual_saving) * 100 : 100;
    const heroGradient = isUserWinner ? 'bg-brand-surface' : 'bg-white';
    const heroTitle = isUserWinner ? 'Your current card is the better fit' : 'We found a card that could save you more';
    const heroSubtitle = isUserWinner
      ? `Your ${userCardData.name} already earns ₹${userAnnualText} every year.`
      : `Switch to ${geniusCardData.name} and unlock ₹${savingsDifference.toLocaleString('en-IN')} more annually.`;
    const comparisonBars = [
      {
        label: 'Your card',
        value: userCardData.annual_saving || 0,
        accent: 'bg-brand-surface text-brand-ink'
      },
      {
        label: 'Recommended card',
        value: geniusCardData.annual_saving || 0,
        accent: 'bg-brand-primary text-white'
      }
    ];
    const extractNumeric = (input: string) => Number(input.replace(/[^0-9.-]/g, ''));
    const formatCurrencyValue = (value?: number | string) => {
      if (value === null || value === undefined) return 'Not available';
      if (typeof value === 'number') {
        if (value === 0) return '₹0';
        return `₹${Math.round(value).toLocaleString('en-IN')}`;
      }
      const trimmed = value.trim();
      if (!trimmed) return 'Not available';
      const numeric = extractNumeric(trimmed);
      if (!Number.isNaN(numeric)) {
        if (numeric === 0) return '₹0';
        return `₹${Math.round(numeric).toLocaleString('en-IN')}`;
      }
      return trimmed;
    };
    const formatFeeValue = (value?: string | number) => {
      if (value === null || value === undefined) return 'Not available';
      if (typeof value === 'number') {
        if (value === 0) return 'Free';
        return `₹${value.toLocaleString('en-IN')}`;
      }
      const trimmed = value.trim();
      if (!trimmed) return 'Not available';
      const numeric = extractNumeric(trimmed);
      if (!Number.isNaN(numeric)) {
        return numeric === 0 ? 'Free' : `₹${numeric.toLocaleString('en-IN')}`;
      }
      return trimmed;
    };
    const formatTextValue = (value?: string) => {
      if (!value || !value.trim()) return 'Not available';
      return value.trim();
    };
    const formatFee = (val: any): string => {
      const base = Math.round(Number(val) || 0);
      if (base === 0) return 'Free';
      const withGST = Math.round(base * 1.18);
      return `₹${withGST.toLocaleString('en-IN')} (₹${base.toLocaleString('en-IN')} + GST)`;
    };
    const userMilestoneValue = userCardData.milestone_benefits_only ?? userCardData.total_extra_benefits;
    const geniusMilestoneValue = geniusCardData.milestone_benefits_only ?? geniusCardData.total_extra_benefits;
    const comparisonRows = [
      {
        label: 'Milestone / miles benefit',
        helper: 'Vouchers or miles earned after hitting spend targets',
        user: formatCurrencyValue(userMilestoneValue),
        genius: formatCurrencyValue(geniusMilestoneValue)
      },
      {
        label: 'Joining fee',
        helper: 'One-time fee in the first year',
        user: formatFee(userCardData.joining_fee_text ?? userCardData.joining_fee ?? userCardData.joining_fees),
        genius: formatFee(geniusCardData.joining_fee_text ?? geniusCardData.joining_fee ?? geniusCardData.joining_fees),
      },
      {
        label: 'Joining fee waiver',
        helper: 'How the joining fee gets reversed',
        user: formatTextValue(userCardData.joining_fee_offset),
        genius: formatTextValue(geniusCardData.joining_fee_offset)
      },
      {
        label: 'Annual fee',
        helper: 'Yearly renewal fee from year two',
        user: formatFee(userCardData.annual_fee_text ?? userCardData.annual_fee),
        genius: formatFee(geniusCardData.annual_fee_text ?? geniusCardData.annual_fee),
      },
      {
        label: 'Annual fee waiver',
        helper: 'Spend condition to get annual fee waived',
        user: formatTextValue(userCardData.annual_fee_waiver),
        genius: formatTextValue(geniusCardData.annual_fee_waiver)
      }
    ].filter(row => row.user !== 'Not available' || row.genius !== 'Not available');
    const trustSignals = [
      {
        icon: <Shield className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />,
        title: 'Estimated savings',
        subtitle: 'Based on the spends you entered'
      },
      {
        icon: <Zap className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />,
        title: 'The issuer decides',
        subtitle: 'Approval depends on their checks'
      },
      {
        icon: <CheckCircle2 className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />,
        title: 'Check the terms',
        subtitle: 'Confirm fees before you apply'
      }
    ];

    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-brand-page pt-24 pb-16">
          <div className="section-shell max-w-6xl mx-auto space-y-10">
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={() => {
                  trackBmcResetClicked();
                  setStep('select');
                  setCurrentStep(0);
                  setResponses({});
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Change card selection
              </Button>
            </div>

            {/* Celebration Hero */}
            <section className={`relative overflow-hidden rounded-card border border-brand-line ${heroGradient} text-brand-ink p-6 sm:p-10`}>
              <div className="hidden" />
              <div className="hidden" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
                <div className="flex-1 space-y-4">
                  <div className="inline-flex items-center gap-2 bg-brand-surface border border-brand-line text-brand-ink rounded-full px-4 py-2 text-xs font-semibold">
                    <Trophy className="w-4 h-4 text-brand-accent" strokeWidth={1.5} />
                    {isUserWinner ? 'Good match' : 'Card Genius recommendation'}
                  </div>
                  <h1 className="text-4xl md:text-5xl leading-tight tracking-[-0.025em] font-serif font-semibold text-brand-ink">{heroTitle}</h1>
                  <p className="text-base text-brand-text max-w-2xl">{heroSubtitle}</p>
                </div>
                <div className="flex-1 bg-white border border-brand-line rounded-panel p-6">
                  <p className="sm-eyebrow mb-2">
                    {isUserWinner ? 'Your yearly rewards' : 'Extra savings this year'}
                  </p>
                  <div className="flex items-end gap-4">
                    <p className="text-3xl md:text-4xl font-serif font-semibold text-brand-ink">
                      ₹{(isUserWinner ? userCardData.annual_saving : savingsDifference).toLocaleString('en-IN')}
                    </p>
                    {!isUserWinner && (
                      <span className="text-brand-muted text-sm mb-2">≈ ₹{monthlySavings.toLocaleString('en-IN')}/mo</span>
                    )}
                  </div>
                  {!isUserWinner && (
                    <div className="mt-4 inline-flex items-center gap-2 bg-brand-surface text-brand-ink px-4 py-2 rounded-full text-sm font-semibold">
                      <TrendingUp className="w-4 h-4 text-brand-positive" strokeWidth={1.5} />
                      {savingsPercent.toFixed(1)}% higher than your current card
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Comparison */}
            <section className="sm-card p-6 space-y-6">
              <h2 className="text-3xl md:text-4xl font-serif font-semibold text-brand-ink">Annual savings comparison</h2>
              <div className="space-y-6">
                {comparisonBars.map((bar, idx) => {
                  const percent = maxSavings > 0 ? Math.max((bar.value / maxSavings) * 100, 12) : 12;
                  return (
                    <div key={bar.label} className="space-y-2">
                      <div className="flex items-center justify-between text-sm font-semibold text-brand-text">
                        <span>{bar.label}</span>
                        <span className="text-xl font-serif font-semibold text-brand-ink">₹{bar.value.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="h-12 bg-brand-surface rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${bar.accent} flex items-center justify-end pr-4 text-sm font-semibold`}
                          style={{ width: `${percent}%` }}
                        >
                          {idx === 0 && maxSavings > 0 ? `${Math.round((bar.value / maxSavings) * 100)}%` : idx === 1 ? '100%' : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Card Comparison */}
            <section className="grid lg:grid-cols-2 gap-8">
              {[userCardData, geniusCardData].map((card, index) => {
                const isWinnerCard = (index === 0 && isUserWinner) || (index === 1 && !isUserWinner);
                return (
                  <div
                    key={card.id || index}
                    onClick={index === 1 ? () => trackBmcResultCardClicked(card.seo_card_alias, card.name) : undefined}
                    className={`relative bg-white border rounded-card p-6 transition-all ${isWinnerCard ? 'border-brand-primary' : 'border-brand-line'
                      }`}
                  >
                    {isWinnerCard && (
                      <div className="absolute -top-4 left-6 bg-brand-surface text-brand-ink border border-brand-line px-4 py-1 rounded-full text-xs font-semibold flex items-center gap-2">
                        <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                        Winner choice
                      </div>
                    )}
                    <div className="bg-brand-surface rounded-panel p-6 mb-5">
                      <img
                        src={card.image}
                        alt={card.name}
                        className="w-full h-48 object-contain"
                        onError={e => {
                          e.currentTarget.src = '/placeholder.svg';
                        }}
                      />
                    </div>
                    <div className="space-y-1 text-center mb-6">
                      <p className="sm-caption">{card.banks?.name || 'Credit Card'}</p>
                      <h3 className="text-xl md:text-2xl font-serif font-semibold text-brand-ink">{card.name}</h3>
                      {index === 1 && getCardStatus(card) && (
                        <Badge className="rounded-full bg-brand-surface text-brand-ink border-transparent hover:bg-brand-surface font-semibold">
                          {CARD_STATUS_LABEL[getCardStatus(card)!]}
                        </Badge>
                      )}
                      {card.card_type && (
                        <span className="sm-chip inline-flex items-center px-3 py-1">
                          {card.card_type}
                        </span>
                      )}
                    </div>
                    <div className="rounded-panel bg-brand-surface p-5 text-center space-y-2 mb-6">
                      <p className="sm-eyebrow">Annual savings</p>
                      <p className="text-3xl md:text-4xl font-serif font-semibold text-brand-ink">₹{card.annual_saving?.toLocaleString('en-IN') || '0'}</p>
                      <p className="text-sm text-brand-muted">≈ ₹{Math.round((card.annual_saving || 0) / 12).toLocaleString('en-IN')}/month</p>
                    </div>
                    <div className="space-y-3 text-sm text-brand-text">
                      {card.joining_fees && (
                        <div className="flex justify-between border-b border-brand-line pb-2">
                          <span>Joining fee</span>
                          <strong className="font-semibold text-brand-ink">₹{card.joining_fees}</strong>
                        </div>
                      )}
                      {card.annual_fee && (
                        <div className="flex justify-between border-b border-brand-line pb-2">
                          <span>Annual fee</span>
                          <strong className="font-semibold text-brand-ink">₹{card.annual_fee}</strong>
                        </div>
                      )}
                      {card.welcome_bonus && (
                        <div className="flex justify-between">
                          <span>Welcome bonus</span>
                          <strong className="font-semibold text-brand-ink">{card.welcome_bonus}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Data-backed highlights */}
            {comparisonRows.length > 0 && (
              <section className="sm-card p-6 space-y-6">
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl md:text-2xl font-serif font-semibold text-brand-ink">{isUserWinner ? 'How your card stacks up' : 'Why switch to this card'}</h3>
                  <p className="text-sm text-brand-muted">Pulled directly from each card’s actual fees, waivers, and milestone benefits.</p>
                </div>
                <div className="overflow-hidden rounded-panel border border-brand-line">
                  <div className="grid grid-cols-[1.2fr,1fr,1fr] bg-brand-surface text-[11px] font-semibold text-brand-accent">
                    <div className="px-4 py-3">Metric</div>
                    <div className="px-4 py-3 text-center">Your card</div>
                    <div className="px-4 py-3 text-center">Recommended card</div>
                  </div>
                  {comparisonRows.map(row => (
                    <div key={row.label} className="grid grid-cols-[1.2fr,1fr,1fr] border-t border-brand-line">
                      <div className="px-4 py-4">
                        <p className="font-semibold text-brand-ink">{row.label}</p>
                        {row.helper && <p className="text-xs text-brand-muted mt-1">{row.helper}</p>}
                      </div>
                      <div className="px-4 py-4 text-center font-medium text-brand-ink">{row.user}</div>
                      <div className="px-4 py-4 text-center font-medium text-brand-ink">{row.genius}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Category breakdown */}
            {categorySavings.length > 0 && (
              <div className="max-w-4xl mx-auto">
                <Accordion type="single" collapsible className="bg-white border border-brand-line rounded-card">
                  <AccordionItem value="breakdown" className="border-none">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-3">
                        <div className="sm-icon-chip">
                          <TrendingUp className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
                        </div>
                        <div className="text-left">
                          <h3 className="text-xl font-serif font-semibold text-brand-ink">Category-wise breakdown</h3>
                          <p className="text-sm text-brand-muted">See exactly where the extra savings come from</p>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-4">
                        {categorySavings.map((category, idx) => {
                          const difference = category.geniusSaving - category.userSaving;
                          return (
                            <div key={idx} className="rounded-panel border border-brand-line bg-brand-surface p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <span className="text-2xl">{category.emoji}</span>
                                  <p className="font-semibold text-brand-ink">{category.category}</p>
                                </div>
                                {difference > 0 && (
                                  <span className="text-xs font-semibold text-brand-ink bg-white border border-brand-positive px-3 py-1 rounded-full">
                                    +₹{difference.toLocaleString('en-IN')} more
                                  </span>
                                )}
                              </div>
                              <div className="grid sm:grid-cols-2 gap-4 mt-3">
                                {[{ label: 'Your card', value: category.userSaving, accent: 'bg-brand-line-strong' }, { label: 'Recommended card', value: category.geniusSaving, accent: 'bg-brand-positive' }].map(column => (
                                  <div key={column.label} className="space-y-2">
                                    <p className="sm-caption">{column.label}</p>
                                    <p className="text-xl font-serif font-semibold text-brand-ink">₹{column.value.toLocaleString('en-IN')}</p>
                                    <div className="h-2 bg-white rounded-full overflow-hidden">
                                      <div className={`h-full rounded-full ${column.accent}`} style={{ width: category.geniusSaving > 0 ? `${(column.value / Math.max(category.geniusSaving, 1)) * 100}%` : '100%' }} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            )}

            {/* CTA */}
            <section className="sm-card p-6 space-y-6">
              <div className="flex flex-col md:flex-row gap-4 items-center">
                {isApplyDisabled(isUserWinner ? userCardData : geniusCardData) ? (
                  <Button
                    size="lg"
                    disabled
                    className="w-full md:flex-1 bg-none bg-brand-surface text-brand-ink"
                  >
                    {CARD_STATUS_LABEL[getCardStatus(isUserWinner ? userCardData : geniusCardData)!]}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    className="w-full md:flex-1"
                    onClick={() => handleApplyNow(isUserWinner ? userCardData : geniusCardData)}
                  >
                    Apply for {isUserWinner ? 'this card' : 'the better card'}
                    <ArrowRight className="w-5 h-5 ml-2" strokeWidth={1.5} />
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full md:w-auto"
                  onClick={() => {
                    trackBmcResetClicked();
                    setStep('select');
                    setCurrentStep(0);
                    setResponses({});
                    setSelectedCard(null);
                    setUserCardData(null);
                    setGeniusCardData(null);
                    setCategorySavings([]);
                  }}
                >
                  Try another card
                </Button>
              </div>
            </section>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // Loading state for results
  if (step === 'results' && (!userCardData || !geniusCardData)) {
    return <div className="min-h-screen bg-brand-page flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-16 h-16 animate-spin text-brand-accent mx-auto mb-4" strokeWidth={1.5} />
        <p className="text-lg text-brand-text">Loading comparison results...</p>
      </div>
    </div>;
  }

  return <div className="min-h-screen bg-brand-page flex items-center justify-center">
    <div className="text-center max-w-md">
      <p className="text-lg text-brand-text mb-4">Something went wrong</p>
      <Button onClick={() => {
        setStep('select');
        setCurrentStep(0);
        setResponses({});
        setSelectedCard(null);
      }}>
        Start over
      </Button>
    </div>
  </div>;
};
export default BeatMyCard;