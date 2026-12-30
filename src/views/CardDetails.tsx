"use client";
import { useEffect, useState, useRef } from 'react';
import { analytics } from '@/services/analytics';
import { useParams, useRouter } from 'next/navigation';
import { Link } from '@/components/Link';
import { cardService } from '@/services/cardService';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Star, ChevronDown, ChevronUp, ExternalLink, Gift, Award, Sparkles, ArrowLeft, Shield, Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import EligibilityDialog from '@/components/EligibilityDialog';
import { sanitizeHtml } from '@/lib/sanitize';
import { feeCalc } from '@/lib/feeUtils';
import { redirectToCardApplication } from '@/utils/redirectHandler';
import { trackCardDetailsApplyNowClicked, trackCardDetailsPageView, trackCardDetailsBackClicked, trackCardDetailsBreadcrumbClicked, trackCardDetailsBenefitsViewed, trackCardDetailsCheckEligibilityClicked, trackCardDetailsCompareClicked } from '@/services/journeyTrack';
import { CompareToggleIcon } from '@/components/comparison/CompareToggleIcon';
import { ComparePanel } from '@/components/comparison/ComparePanel';
import { useComparison } from '@/contexts/ComparisonContext';
import { getCardStatus, isApplyDisabled, CARD_STATUS_LABEL } from '@/utils/cardStatus';

interface CardData {
  id: number;
  name: string;
  nick_name: string;
  seo_card_alias: string;
  card_type: string;
  rating: number;
  user_rating_count: number;
  image: string;
  card_bg_image: string;
  card_bg_gradient: string;
  card_apply_link: string;
  age_criteria: string;
  min_age: number;
  max_age: number;
  crif: string;
  income: string;
  income_salaried: string;
  income_self_emp: string;
  employment_type: string;
  joining_fee_text: string;
  joining_fee_offset: string;
  annual_fee_text: string;
  annual_fee_waiver: string;
  annual_saving: string;
  reward_conversion_rate: string;
  redemption_catalogue: string;
  redemption_options: string;
  exclusion_earnings: string;
  exclusion_spends: string;
  network_url: string;
  tnc: string;
  product_usps: Array<{
    header: string;
    description: string;
    priority: number;
    tag_id: number;
  }>;
  tags: Array<{
    id: number;
    name: string;
  }>;
  product_benefits?: Array<{
    benefit_type: string;
    benefit_name?: string;
    sub_type: string;
    html_text: string;
  }>;
  bank_fee_structure?: {
    forex_markup: string;
    forex_markup_comment: string;
    apr_fees: string;
    apr_fees_comment: string;
    atm_withdrawal: string;
    atm_withdrawal_comment: string;
    reward_redemption_fees: string;
    late_payment_annual: string;
    late_payment_fine: string;
  };
  banks: {
    name: string;
  };
}


export default function CardDetails() {
  const params = useParams();
  const alias = params?.alias as string;
  const router = useRouter();
  const [card, setCard] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFixedCTA, setShowFixedCTA] = useState(false);
  const [selectedBenefitCategory, setSelectedBenefitCategory] = useState<string>('All');
  const [showEligibilityDialog, setShowEligibilityDialog] = useState(false);
  const [isComparePanelOpen, setIsComparePanelOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const { toggleCard, isSelected, startComparisonWith } = useComparison();
  const heroRef = useRef<HTMLDivElement>(null);
  const feesRef = useRef<HTMLDivElement>(null);
  const benefitsRef = useRef<HTMLDivElement>(null);
  const rewardsRef = useRef<HTMLDivElement>(null);
  const feeStructureRef = useRef<HTMLDivElement>(null);
  const allBenefitsRef = useRef<HTMLDivElement>(null);
  const tncRef = useRef<HTMLDivElement>(null);
  const pageViewTrackedRef = useRef(false);
  const benefitsViewedTrackedRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchCardDetails();
  }, [alias]);

  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const heroRect = heroRef.current.getBoundingClientRect();
        const heroHeight = heroRect.height;
        const scrolledPastHero = heroRect.top + (heroHeight * 0.8); // Show when 80% of hero is scrolled
        setShowFixedCTA(scrolledPastHero < 0);
      }

      // Update active section for navigation
      const sections = [
        { ref: feesRef, id: 'fees' },
        { ref: benefitsRef, id: 'benefits' },
        { ref: rewardsRef, id: 'rewards' },
        { ref: feeStructureRef, id: 'fee-structure' },
        { ref: allBenefitsRef, id: 'all-benefits' },
        { ref: tncRef, id: 'tnc' }
      ];

      for (const section of sections) {
        if (section.ref.current) {
          const rect = section.ref.current.getBoundingClientRect();
          if (rect.top <= 200 && rect.bottom >= 200) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fire page-view once after the card is successfully loaded
  useEffect(() => {
    if (card && !pageViewTrackedRef.current) {
      pageViewTrackedRef.current = true;
      trackCardDetailsPageView(card.seo_card_alias, card.name, card.banks?.name, 'direct');
    }
  }, [card]);

  // Fire benefits-viewed once when the benefits section enters the viewport
  useEffect(() => {
    if (!card) return;
    const target = benefitsRef.current;
    if (!target) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !benefitsViewedTrackedRef.current) {
          benefitsViewedTrackedRef.current = true;
          trackCardDetailsBenefitsViewed(card.seo_card_alias);
          observer.disconnect();
        }
      });
    }, { threshold: 0.3 });

    observer.observe(target);
    return () => observer.disconnect();
  }, [card]);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement>, sectionId: string) => {
    setActiveSection(sectionId);
    if (ref.current) {
      const navHeight = window.innerWidth < 640 ? 64 : window.innerWidth < 768 ? 72 : 80; // Responsive nav height
      const quickNavHeight = 60; // Quick navigation height (visible when showFixedCTA is true)
      const stickyCtaHeight = 70; // Sticky CTA button height
      const offset = navHeight + quickNavHeight + 20; // Total offset with padding
      const elementPosition = ref.current.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const fetchCardDetails = async () => {
    if (!alias) return;

    try {
      setLoading(true);
      const response = await cardService.getCardDetailsByAlias(alias);
      if (response.status === 'success' && response.data) {
        const cardData = Array.isArray(response.data) ? response.data[0] : response.data;
        if (cardData) {
          setCard(cardData);
        } else {
          toast.error('Card not found');
        }
      } else {
        toast.error('Failed to load card details');
      }
    } catch (error) {
      console.error('Error fetching card details:', error);
      toast.error('Unable to load card. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: `${card?.name} - Credit Card Details`,
      text: `Check out ${card?.name} - ${card?.card_type} card with great benefits!`,
      url: url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success('Shared successfully');
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          // Fallback to clipboard
          navigator.clipboard.writeText(url);
          toast.success('Link copied to clipboard');
        }
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    }
  };

  const handleApply = async () => {
    if (!card) return;
    analytics.trackCardAction('Apply Now', card.name);
    trackCardDetailsApplyNowClicked(card.seo_card_alias, card.name);
    await redirectToCardApplication(card);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-page pt-24 md:pt-28">
        <Navigation />
        <div className="container mx-auto px-4 py-20">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="min-h-screen bg-brand-page pt-24 md:pt-28">
        <Navigation />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-serif font-semibold text-brand-ink mb-4">Card not found</h1>
          <Link to="/cards">
            <Button>Back to cards</Button>
          </Link>
        </div>
      </div>
    );
  }

  const jf = feeCalc(card.joining_fee_text);
  const af = feeCalc(card.annual_fee_text);

  const sortedUSPs = [...(card.product_usps || [])].sort((a, b) => a.priority - b.priority);
  const topUSPs = sortedUSPs.slice(0, 4);

  // Group benefits by type for horizontal scroll - exclude "All Benefits" and "all" variations
  const benefitTypes = card.product_benefits
    ? Array.from(new Set(card.product_benefits
      .map(b => b.benefit_type)
      .filter(type => type && type.toLowerCase() !== 'all' && type.toLowerCase() !== 'all benefits')
    ))
    : [];

  const benefitCategories = ['All', ...benefitTypes];

  const filteredBenefits = selectedBenefitCategory === 'All'
    ? card.product_benefits?.filter(b =>
      b.benefit_type &&
      b.benefit_type.toLowerCase() !== 'all' &&
      b.benefit_type.toLowerCase() !== 'all benefits'
    )
    : card.product_benefits?.filter(b => b.benefit_type === selectedBenefitCategory);

  return (
    <div className="min-h-screen bg-brand-page pt-24 md:pt-28">
      <Navigation />

      {/* Back Button & Breadcrumb */}
      <div className="section-shell py-4">
        <div className="flex items-center gap-4 mb-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              trackCardDetailsBackClicked(card.seo_card_alias);
              router.push('/cards');
              setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
            }}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            Back to cards
          </Button>
        </div>
        <div className="text-xs text-brand-muted">
          <Link to="/" className="hover:text-brand-primary" onClick={() => trackCardDetailsBreadcrumbClicked('Home', card.seo_card_alias)}>Home</Link>
          {' / '}
          <Link to="/cards" className="hover:text-brand-primary" onClick={() => trackCardDetailsBreadcrumbClicked('Cards', card.seo_card_alias)}>Cards</Link>
          {' / '}
          <span className="text-brand-ink">{card.name}</span>
        </div>
      </div>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="brand-on-dark relative overflow-hidden py-12 md:py-20 sl-band-dark"
      >
        <div className="section-shell">
          <div className="flex flex-col-reverse lg:grid lg:grid-cols-2 gap-8 items-center">
            {/* Card Image */}
            <div className="relative animate-fade-in">
              <div className="relative w-full max-w-md mx-auto">
                <img
                  src={card.image || card.card_bg_image || '/placeholder.svg'}
                  alt={card.name}
                  className="w-full h-auto rounded-card"
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder.svg';
                  }}
                />
              </div>
            </div>

            {/* Card Info */}
            <div className="text-white/80 space-y-6 animate-fade-in w-full">
              <div className="space-y-3">
                <p className="sm-eyebrow text-white/80">Card overview</p>
                <h1 className="font-serif font-semibold text-white text-4xl md:text-5xl lg:text-5xl leading-tight tracking-[-0.025em]">{card.name}</h1>
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant="secondary" className="sm-chip">
                    {card.card_type}
                  </Badge>
                  {(() => {
                    const status = getCardStatus(card);
                    return status ? (
                      <Badge variant="secondary" className="sm-chip">
                        {CARD_STATUS_LABEL[status]}
                      </Badge>
                    ) : null;
                  })()}
                  {card.banks?.name && <span className="text-sm text-white/80">{card.banks.name}</span>}
                </div>
              </div>

              {/* Top USPs */}
              <div className="space-y-2">
                {topUSPs.slice(0, 2).map((usp, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <span className="text-white mt-1">✓</span>
                    <div>
                      <p className="font-semibold text-white">{usp.header}</p>
                      <p className="text-sm text-white/80">{usp.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex gap-3 flex-wrap items-center">
                {isApplyDisabled(card) ? (
                  <Button
                    size="lg"
                    disabled
                    className="cursor-not-allowed"
                  >
                    {CARD_STATUS_LABEL[getCardStatus(card)!]}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    onClick={handleApply}
                  >
                    Apply now
                    <ExternalLink className="ml-2 w-4 h-4" strokeWidth={1.5} />
                  </Button>
                )}
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white bg-transparent text-white hover:bg-white/10"
                  onClick={() => {
                    setShowEligibilityDialog(true);
                    analytics.trackCardAction('Check Eligibility', card.name);
                    trackCardDetailsCheckEligibilityClicked(card.seo_card_alias, card.name);
                    if (typeof window !== 'undefined' && (window as any).gtag) {
                      (window as any).gtag('event', 'eligibility_modal_open', {
                        card_alias: alias,
                        card_name: card.name
                      });
                    }
                  }}
                >
                  <Shield className="mr-2 w-4 h-4" strokeWidth={1.5} />
                  Check eligibility
                </Button>
                <Button
                  size="sm"
                  variant={isSelected(card.seo_card_alias) ? "secondary" : "ghost"}
                  onClick={() => {
                    startComparisonWith(card);
                    setIsComparePanelOpen(true);
                    analytics.trackCardAction('Compare', card.name);
                    trackCardDetailsCompareClicked(card.seo_card_alias, card.name);
                  }}
                  className={isSelected(card.seo_card_alias)
                    ? "border border-brand-primary bg-brand-primary text-white hover:bg-brand-primary-hover"
                    : "border border-white text-white hover:bg-white/10"
                  }
                >
                  {isSelected(card.seo_card_alias) ? (
                    <>
                      <Check className="mr-2 w-4 h-4" strokeWidth={1.5} />
                      Added
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 w-4 h-4" strokeWidth={1.5} />
                      Compare
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Apply Now Button - Mobile Optimized */}
      {showFixedCTA && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-brand-line p-3 sm:p-4 z-50 safe-area-inset-bottom">
          <div className="container mx-auto px-3 sm:px-4 flex gap-2 sm:gap-3">
            {isApplyDisabled(card) ? (
              <Button
                className="flex-1 touch-target h-12 sm:h-14 cursor-not-allowed"
                size="lg"
                disabled
              >
                {CARD_STATUS_LABEL[getCardStatus(card)!]}
              </Button>
            ) : (
              <Button
                className="flex-1 touch-target h-12 sm:h-14"
                size="lg"
                onClick={handleApply}
              >
                <span className="hidden xs:inline">Apply now</span>
                <span className="xs:hidden">Apply now</span>
                <ExternalLink className="ml-1.5 sm:ml-2 w-4 h-4" strokeWidth={1.5} />
              </Button>
            )}
            <Button
              size="lg"
              variant={isSelected(card.seo_card_alias) ? "default" : "outline"}
              onClick={() => {
                startComparisonWith(card);
                setIsComparePanelOpen(true);
                analytics.trackCardAction('Compare', card.name);
                trackCardDetailsCompareClicked(card.seo_card_alias, card.name);
              }}
              className={`touch-target h-12 sm:h-14 px-4 sm:px-6 ${isSelected(card.seo_card_alias)
                ? ""
                : "border border-brand-primary text-brand-primary hover:bg-brand-surface"
                }`}
            >
              {isSelected(card.seo_card_alias) ? (
                <>
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Added</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Compare</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Quick Navigation - Visible on all devices when scrolled */}
      {showFixedCTA && (
        <div className="fixed top-20 left-0 right-0 bg-white/95 backdrop-blur-md border-b border-brand-line z-40">
          <div className="container mx-auto px-3 sm:px-4">
            <div className="flex gap-1.5 sm:gap-2 overflow-x-auto py-2.5 sm:py-3 scrollbar-hide -mx-3 px-3 sm:mx-0 sm:px-0">
              {[
                { id: 'fees', label: 'Fees', ref: feesRef },
                { id: 'benefits', label: 'Benefits', ref: benefitsRef },
                { id: 'rewards', label: 'Rewards', ref: rewardsRef },
                ...(card?.bank_fee_structure ? [{ id: 'fee-structure', label: 'Fee structure', ref: feeStructureRef }] : []),
                ...(sortedUSPs.length > 2 ? [{ id: 'all-benefits', label: 'All benefits', ref: allBenefitsRef }] : []),
                ...(card?.tnc ? [{ id: 'tnc', label: 'T&Cs', ref: tncRef }] : [])
              ].map((section) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.ref, section.id)}
                  className={`flex-shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium rounded-full whitespace-nowrap transition-colors duration-200 touch-target ${activeSection === section.id
                    ? 'bg-brand-primary text-white'
                    : 'text-brand-text hover:text-brand-primary hover:bg-brand-surface'
                    }`}
                >
                  {section.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="section-shell py-8 sm:py-10 md:py-12 space-y-8 sm:space-y-10 md:space-y-12 pb-24 sm:pb-28">
        {/* Fees & Eligibility - Moved to top as users want to see this first */}
        <div className="grid lg:grid-cols-2 gap-6" ref={feesRef}>
          {/* Fees */}
          <div>
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-4">Fees</h2>
            <section className="sm-card p-6" id="fees">
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3 pb-4 border-b border-brand-line">
                  <div>
                    <p className="text-xs text-brand-muted mb-1">Joining fee</p>
                    <span className="text-2xl font-serif font-semibold text-brand-ink">{jf.inline}</span>
                  </div>
                  {card.joining_fee_offset && (
                    <div className="bg-brand-surface border border-brand-line rounded-panel px-4 py-2.5 max-w-full md:max-w-sm">
                      <p className="text-xs font-medium text-brand-ink leading-relaxed">
                        {card.joining_fee_offset}
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3">
                  <div>
                    <p className="text-xs text-brand-muted mb-1">Annual fee</p>
                    <span className="text-2xl font-serif font-semibold text-brand-ink">{af.inline}</span>
                  </div>
                  {card.annual_fee_waiver && (
                    <div className="bg-brand-surface border border-brand-line rounded-panel px-4 py-2.5 max-w-full md:max-w-sm">
                      <p className="sm-eyebrow mb-1">Waiver</p>
                      <p className="text-xs text-brand-text leading-relaxed">
                        {card.annual_fee_waiver}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Eligibility */}
          <div>
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-4">Eligibility</h2>
            <section className="sm-card p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-brand-muted mb-2">Age</p>
                  <p className="text-xl font-serif font-semibold text-brand-ink">{card.min_age}-{card.max_age} years</p>
                </div>
                <div>
                  <p className="text-xs text-brand-muted mb-2">Credit score</p>
                  <p className="text-xl font-serif font-semibold text-brand-ink">{card.crif}+</p>
                </div>
                <div>
                  <p className="text-xs text-brand-muted mb-2">Min income</p>
                  <p className="text-xl font-serif font-semibold text-brand-ink">₹{card.income_salaried} LPA</p>
                </div>
                <div>
                  <p className="text-xs text-brand-muted mb-2">Employment</p>
                  <p className="text-xl font-serif font-semibold text-brand-ink capitalize">{card.employment_type}</p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* All Benefits - Improved layout */}
        {sortedUSPs.length > 2 && (
          <section className="animate-fade-in" ref={benefitsRef} id="benefits">
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">Key benefits</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {sortedUSPs.slice(2).map((usp, index) => (
                <div
                  key={index}
                  className="sm-card p-6"
                >
                  <div className="flex items-start gap-3">
                    <div className="sm-icon-chip flex-shrink-0 mt-1">
                      <span className="text-brand-accent text-sm">✓</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-serif font-semibold text-brand-ink text-xl mb-1.5">{usp.header}</h3>
                      <p className="text-sm text-brand-text leading-relaxed">{usp.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Best For */}
        {card.tags && card.tags.length > 0 && (
          <section>
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">Best for</h2>
            <div className="flex flex-wrap gap-3">
              {card.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="sm-chip"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Rewards & Redemption - Aligned with Design System */}
        <section ref={rewardsRef} id="rewards">
          <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">Rewards & redemption</h2>
          <div className="sm-card p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="sm-icon-chip">
                <Gift className="w-4 h-4 text-brand-accent" strokeWidth={1.5} />
              </div>
            </div>

            <div className="space-y-6">
              {/* Reward Conversion Rate */}
              <div className="bg-white border border-brand-line rounded-panel p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Award className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
                  <p className="text-xs font-medium text-brand-muted">Reward conversion rate</p>
                </div>
                <p className="text-3xl font-serif font-semibold text-brand-ink">
                  {card.reward_conversion_rate}
                </p>
              </div>

              {/* Redemption Options & Catalogue - Single Aligned Section */}
              <div className="bg-white border border-brand-line rounded-panel p-6 space-y-4">
                {/* Redemption Options */}
                {card.redemption_options && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
                      <h3 className="font-serif font-semibold text-brand-ink text-xl">Redemption options</h3>
                    </div>
                    <div
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(card.redemption_options) }}
                      className="prose prose-sm max-w-none text-brand-text
                      [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:space-y-2
                      [&>li]:text-brand-text [&>li]:leading-relaxed
                      [&>p]:mb-3 [&>p]:leading-relaxed
                      [&>strong]:text-brand-ink [&>strong]:font-semibold"
                    />
                  </div>
                )}

                {/* Redemption Catalogue */}
                {card.redemption_catalogue && card.redemption_catalogue !== 'N/A' && (
                  <div className={card.redemption_options ? 'pt-4 border-t border-brand-line' : ''}>
                    <div className="flex items-center gap-2 mb-3">
                      <ExternalLink className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
                      <h3 className="font-serif font-semibold text-brand-ink text-xl">Redemption catalogue</h3>
                    </div>
                    <a
                      href={card.redemption_catalogue}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-brand-primary hover:text-brand-primary-hover transition-colors font-medium"
                    >
                      View redemption catalogue
                      <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Fee Structure */}
        {card.bank_fee_structure && (
          <section ref={feeStructureRef} id="fee-structure">
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">Fee structure</h2>
            <div className="sm-card p-4 md:p-6">
              <Accordion type="single" collapsible>
                <AccordionItem value="forex">
                  <AccordionTrigger className="px-6">Foreign currency markup</AccordionTrigger>
                  <AccordionContent className="px-6">
                    <p className="font-semibold text-brand-ink mb-2">{card.bank_fee_structure.forex_markup}</p>
                    {card.bank_fee_structure.forex_markup_comment && (
                      <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(card.bank_fee_structure.forex_markup_comment) }} className="prose prose-sm max-w-none text-brand-text" />
                    )}
                  </AccordionContent>
                </AccordionItem>
                {card.bank_fee_structure.apr_fees && (
                  <AccordionItem value="apr">
                    <AccordionTrigger className="px-6">APR Fees</AccordionTrigger>
                    <AccordionContent className="px-6">
                      <p className="font-semibold text-brand-ink mb-2">{card.bank_fee_structure.apr_fees}</p>
                      {card.bank_fee_structure.apr_fees_comment && (
                        <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(card.bank_fee_structure.apr_fees_comment) }} className="prose prose-sm max-w-none text-brand-text" />
                      )}
                    </AccordionContent>
                  </AccordionItem>
                )}
                <AccordionItem value="late">
                  <AccordionTrigger className="px-6">Late payment charges</AccordionTrigger>
                  <AccordionContent className="px-6 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-semibold text-brand-ink mb-2">Amount range</p>
                        {card.bank_fee_structure.late_payment_annual?.split('|').map((range, i) => (
                          <p key={i} className="text-brand-text">{range.trim()}</p>
                        ))}
                      </div>
                      <div>
                        <p className="font-semibold text-brand-ink mb-2">Late fee</p>
                        {card.bank_fee_structure.late_payment_fine?.split('|').map((fee, i) => (
                          <p key={i} className="text-brand-text">{fee.trim()}</p>
                        ))}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </section>
        )}

        {/* Exclusions */}
        <section>
          <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">Exclusions</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Accordion type="single" collapsible className="sm-card overflow-hidden">
              <AccordionItem value="earnings">
                <AccordionTrigger className="px-6">Earning exclusions</AccordionTrigger>
                <AccordionContent className="px-6">
                  <ul className="list-disc list-inside space-y-1 text-sm text-brand-text">
                    {card.exclusion_earnings?.split(',').map((item, i) => (
                      <li key={i}>{item.trim()}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            <Accordion type="single" collapsible className="sm-card overflow-hidden">
              <AccordionItem value="spends">
                <AccordionTrigger className="px-6">Spending exclusions</AccordionTrigger>
                <AccordionContent className="px-6">
                  <ul className="list-disc list-inside space-y-1 text-sm text-brand-text">
                    {card.exclusion_spends?.split(',').map((item, i) => (
                      <li key={i}>{item.trim()}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        {/* All Card Benefits - With Horizontal Scroll Categories */}
        {card.product_benefits && card.product_benefits.length > 0 && (
          <section className="animate-fade-in" ref={allBenefitsRef} id="all-benefits">
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-6">All card benefits</h2>

            {/* Horizontal Scrollable Category Pills */}
            <div className="relative mb-6">
              <div className="overflow-x-auto pb-3 scrollbar-hide">
                <div className="flex gap-3 min-w-max">
                  {benefitCategories.map((category) => {
                    const isActive = selectedBenefitCategory === category;
                    const categoryCount = category === 'All'
                      ? card.product_benefits?.filter(b =>
                          b.benefit_type &&
                          b.benefit_type.toLowerCase() !== 'all' &&
                          b.benefit_type.toLowerCase() !== 'all benefits'
                        ).length
                      : card.product_benefits?.filter(b => b.benefit_type === category).length;

                    // Format category name: replace underscores and title case
                    const formattedCategory = category
                      .replace(/_/g, ' ')
                      .split(' ')
                      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                      .join(' ');

                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedBenefitCategory(category)}
                        className={`px-5 py-2.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors border ${isActive
                          ? 'bg-brand-primary text-white border-brand-primary'
                          : 'bg-white text-brand-text hover:bg-brand-surface border-brand-line'
                          }`}
                      >
                        <span>{formattedCategory}</span>
                        <span className={`ml-2 text-xs ${isActive ? 'opacity-90' : 'opacity-60'}`}>
                          ({categoryCount})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Benefits List */}
            <div className="space-y-3">
              {filteredBenefits && filteredBenefits.length > 0 ? (
                filteredBenefits.map((benefit, index) => (
                  <div
                    key={index}
                    className="bg-white border border-brand-line rounded-panel overflow-hidden"
                  >
                    <div className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="sm-icon-chip flex-shrink-0">
                          <span className="text-brand-accent text-sm font-semibold">✓</span>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-serif font-semibold text-xl text-brand-ink mb-3">{benefit.sub_type}</h3>
                          <div
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(benefit.html_text) }}
                            className="prose prose-sm max-w-none text-brand-text 
                              [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:space-y-1 
                              [&>li]:text-brand-text [&>li]:leading-relaxed
                              [&>p]:mb-2 [&>p]:leading-relaxed
                              [&>strong]:text-brand-ink [&>strong]:font-semibold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-sm text-brand-muted">
                  No benefits found in this category
                </div>
              )}
            </div>
          </section>
        )}

        {/* How to Apply - Enhanced */}
        <section className="relative overflow-hidden bg-white border border-brand-line rounded-card p-6 sm:p-8 lg:p-10">

          <div className="text-center mb-6 sm:mb-8">
            <h2 className="font-serif font-semibold text-brand-ink text-3xl md:text-4xl mb-2">How to apply</h2>
            <p className="text-sm sm:text-base text-brand-text">You'll complete the application on the issuer's site.</p>
          </div>

          <div className="grid gap-4 sm:gap-6 lg:gap-8 mb-6 sm:mb-8 max-w-4xl mx-auto md:grid-cols-3">
            <div className="flex items-center gap-4 md:flex-col md:text-center md:items-center bg-white border border-brand-line rounded-card p-4 sm:p-6">
              <div className="w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 bg-brand-surface text-brand-accent rounded-full flex items-center justify-center font-serif font-semibold text-3xl">
                1
              </div>
              <div className="text-left md:text-center">
                <p className="font-serif font-semibold text-brand-ink mb-1 text-xl">Click "Apply now"</p>
                <p className="text-sm text-brand-text">We'll take you to the issuer's site</p>
              </div>
            </div>
            <div className="flex items-center gap-4 md:flex-col md:text-center md:items-center bg-white border border-brand-line rounded-card p-4 sm:p-6">
              <div className="w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 bg-brand-surface text-brand-accent rounded-full flex items-center justify-center font-serif font-semibold text-3xl">
                2
              </div>
              <div className="text-left md:text-center">
                <p className="font-serif font-semibold text-brand-ink mb-1 text-xl">Fill in your details</p>
                <p className="text-sm text-brand-text">Keep your PAN and address proof ready</p>
              </div>
            </div>
            <div className="flex items-center gap-4 md:flex-col md:text-center md:items-center bg-white border border-brand-line rounded-card p-4 sm:p-6">
              <div className="w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 bg-brand-surface text-brand-accent rounded-full flex items-center justify-center font-serif font-semibold text-3xl">
                3
              </div>
              <div className="text-left md:text-center">
                <p className="font-serif font-semibold text-brand-ink mb-1 text-xl">Wait for the decision</p>
                <p className="text-sm text-brand-text">The issuer reviews and decides</p>
              </div>
            </div>
          </div>
          <div className="text-center">
            {isApplyDisabled(card) ? (
              <Button size="lg" disabled className="w-full sm:w-auto px-8 cursor-not-allowed">
                {CARD_STATUS_LABEL[getCardStatus(card)!]}
              </Button>
            ) : (
              <Button size="lg" onClick={handleApply} className="w-full sm:w-auto px-8 touch-target">
                Apply now
                <ExternalLink className="ml-2 w-5 h-5" strokeWidth={1.5} />
              </Button>
            )}
          </div>
        </section>

        {/* Terms & Conditions - Improved */}
        <section ref={tncRef} id="tnc">
          <div className="sm-card overflow-hidden">
            <button
              onClick={(e) => {
                const content = e.currentTarget.nextElementSibling;
                if (content) {
                  content.classList.toggle('hidden');
                  const icon = e.currentTarget.querySelector('svg');
                  if (icon) {
                    icon.classList.toggle('rotate-180');
                  }
                }
              }}
              className="w-full px-6 py-5 flex items-center justify-between hover:bg-brand-surface transition-colors group"
            >
              <h2 className="font-serif font-semibold text-brand-ink text-xl md:text-2xl">Terms & conditions</h2>
              <ChevronDown className="w-5 h-5 text-brand-accent transition-transform rotate-180" strokeWidth={1.5} />
            </button>
            <div className="px-6 pb-6">
              <div className="pt-4 border-t border-brand-line">
                <p className="text-sm text-brand-text whitespace-pre-line leading-relaxed">{card.tnc}</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Eligibility Dialog */}
      <EligibilityDialog
        open={showEligibilityDialog}
        onOpenChange={setShowEligibilityDialog}
        cardAlias={alias || ''}
        cardName={card.name}
        networkUrl={card.network_url || card.card_apply_link || ''}
      />

      {/* Comparison Panel */}
      <ComparePanel
        open={isComparePanelOpen}
        onOpenChange={setIsComparePanelOpen}
        preSelectedCard={card}
      />

      <Footer />
    </div>
  );
}
