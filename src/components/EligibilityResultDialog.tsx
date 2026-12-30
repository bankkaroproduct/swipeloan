"use client";

import React from "react";
import { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';
import { openRedirectInterstitial } from '@/utils/redirectHandler';
import { useRouter } from 'next/navigation';
import { Link } from "@/components/Link";
import { themeHex } from '@/lib/themeColors';

interface EligibilityResultDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: any;
  cardName: string;
  cardAlias: string;
  networkUrl?: string;
  onRecheck: () => void;
}

export default function EligibilityResultDialog({
  open,
  onOpenChange,
  result,
  cardName,
  cardAlias,
  networkUrl,
  onRecheck
}: EligibilityResultDialogProps) {
  const router = useRouter();

  // Robust eligibility detection across possible response shapes
  const raw = result?.data;
  let cards: any[] = [];
  let singleCard: any = null;
  if (Array.isArray(raw)) cards = raw;
  else if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.cards)) cards = raw.cards;
    else if (Array.isArray(raw.items)) cards = raw.items;
    else if (Array.isArray(raw.results)) cards = raw.results;
    else singleCard = raw; // single card object
  }
  const matchedFromArray = cards.some((c: any) => (c?.seo_card_alias || c?.card_alias) === cardAlias);
  const matchedSingle = !!singleCard && ((singleCard.seo_card_alias || singleCard.card_alias) === cardAlias);
  const isEligible = result?.status === 'success' && (matchedFromArray || matchedSingle);
  const hasData = result !== null && result !== undefined;

  useEffect(() => {
    if (open && isEligible) {
      // Trigger confetti for eligible result
      const duration = 2000;
      const confettiColors = ['--brand-primary', '--brand-ink'].map(themeHex).filter(Boolean);
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: confettiColors
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: confettiColors
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };

      frame();

      // Mark as seen in session storage
      sessionStorage.setItem(`hasSeenEligibilityResult_${cardAlias}`, 'true');
    }
  }, [open, isEligible, cardAlias]);

  // Find the matched card from the eligibility response to extract bank/URL details
  const matchedCard = (() => {
    if (singleCard && ((singleCard.seo_card_alias || singleCard.card_alias) === cardAlias)) return singleCard;
    if (cards.length > 0) return cards.find((c: any) => (c.seo_card_alias || c.card_alias) === cardAlias) || null;
    return null;
  })();

  // Resolve the best available URL: prop > matched card fields
  const resolvedUrl = networkUrl ||
    matchedCard?.network_url ||
    matchedCard?.cg_network_url ||
    matchedCard?.ck_store_url ||
    matchedCard?.card_apply_link ||
    '';

  // Resolve bank name: matched card > prop fallback
  const banks = matchedCard?.banks;
  const resolvedBankName = (Array.isArray(banks) ? banks[0]?.name : banks?.name) ||
    matchedCard?.bank_name ||
    cardName?.split(' ')[0] ||
    'Bank';

  const resolvedBankLogo = (Array.isArray(banks) ? banks[0]?.logo : banks?.logo) ||
    matchedCard?.bank_logo ||
    undefined;

  const resolvedCardId = matchedCard?.id;

  const handleApply = () => {
    // Track analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'eligibility_apply_click', {
        card_alias: cardAlias,
        from_eligibility_check: true
      });
    }

    if (resolvedUrl) {
      openRedirectInterstitial({
        networkUrl: resolvedUrl,
        bankName: resolvedBankName,
        bankLogo: resolvedBankLogo,
        cardName,
        cardId: resolvedCardId
      });
    }
  };

  const handleViewAlternatives = () => {
    // Track analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'eligibility_alternatives_click', {
        card_alias: cardAlias
      });
    }

    // Navigate to cards listing page with smooth scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      router.push('/cards');
    }, 300);
  };

  const handleRecheckClick = () => {
    // Track analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'eligibility_recheck', {
        card_alias: cardAlias
      });
    }

    // Call onRecheck directly — do NOT call onOpenChange(false) which would
    // propagate to parent and clear pendingApplyCard
    onRecheck();
  };

  // Eligible Result
  if (isEligible) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] sm:rounded-card">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-brand-surface flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-brand-accent" strokeWidth={1.5} />
              </div>
              <DialogTitle className="font-serif font-semibold tracking-normal leading-snug text-2xl text-brand-ink">
                You're eligible! 🎉
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-brand-text">
              You meet the initial eligibility criteria for this card. Click "Apply now" to continue.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4">
            <div className="bg-white border border-brand-line rounded-panel p-4">
              <h3 className="font-serif font-semibold text-lg text-brand-ink mb-3">Matched criteria</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-accent mt-0.5 flex-shrink-0" strokeWidth={1.5} />
                  <p className="text-sm text-brand-text">
                    <span className="font-medium text-brand-ink">Location:</span> Your pincode is supported
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-accent mt-0.5 flex-shrink-0" strokeWidth={1.5} />
                  <p className="text-sm text-brand-text">
                    <span className="font-medium text-brand-ink">Income:</span> Meets minimum requirement
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-accent mt-0.5 flex-shrink-0" strokeWidth={1.5} />
                  <p className="text-sm text-brand-text">
                    <span className="font-medium text-brand-ink">Employment:</span> Eligible status
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              onClick={handleApply}
              className="w-full"
              size="lg"
            >
              Apply now
              <ExternalLink className="ml-2 w-4 h-4" strokeWidth={1.5} />
            </Button>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleViewAlternatives}
                className="flex-1"
              >
                View alternatives
              </Button>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Not Eligible Result
  if (hasData) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] sm:rounded-card">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-brand-warning/5 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-6 h-6 text-brand-warning" strokeWidth={1.5} />
              </div>
              <DialogTitle className="font-serif font-semibold tracking-normal leading-snug text-2xl text-brand-ink">
                Sorry — you're not eligible right now
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-brand-text">
              Based on the details you provided, this card isn't a match at the moment.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4">
            <div className="bg-white border border-brand-line rounded-panel p-4">
              <h3 className="font-serif font-semibold text-lg text-brand-ink mb-3">What you can do</h3>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                  <p className="text-sm text-brand-text">
                    Check if your income meets the card's minimum requirement
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                  <p className="text-sm text-brand-text">
                    Verify your pincode is in the serviceable area
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                  <p className="text-sm text-brand-text">
                    Explore other cards that match your profile
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              onClick={handleViewAlternatives}
              className="w-full"
              size="lg"
            >
              See recommended cards
            </Button>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleRecheckClick}
                className="flex-1"
              >
                Recheck
              </Button>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return null;
}
