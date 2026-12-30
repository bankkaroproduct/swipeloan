import { useState, useEffect } from 'react';
import { useComparison } from '@/contexts/ComparisonContext';
import { Button } from '@/components/ui/button';
import { X, ArrowRightLeft } from 'lucide-react';
import { ComparePanel } from './ComparePanel';
import { cn } from '@/lib/utils';
import { getCardKey } from '@/utils/cardAlias';
import { trackCompareNowClicked } from '@/services/journeyTrack';

export function ComparePill() {
  const { selectedCards, removeCard, clearAll } = useComparison();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Open the comparison panel and fire the compare_now_clicked journey event
  const openComparePanel = () => {
    trackCompareNowClicked(selectedCards.map((c) => getCardKey(c)));
    setIsPanelOpen(true);
  };

  useEffect(() => {
    if (selectedCards.length > 0) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [selectedCards]);

  useEffect(() => {
    const handleOpen = () => openComparePanel();
    window.addEventListener('openComparison', handleOpen);
    return () => window.removeEventListener('openComparison', handleOpen);
  }, [selectedCards]);

  if (!isVisible) return null;

  return (
    <>
      {/* Hide the visual pill on small screens; keep panel logic available for mobile triggers */}
      <div
        className={cn(
          "hidden lg:block",
          // Desktop: dock to bottom-right
          "fixed right-8 bottom-8 z-[60] w-[340px]",
          isVisible && !isPanelOpen ? "animate-slide-in-right" : "opacity-0 pointer-events-none"
        )}
      >
        <div className="bg-white rounded-card px-4 py-3 border border-brand-line">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <span className="sm-eyebrow flex items-center gap-1.5 sm:gap-2">
              <ArrowRightLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
              <span className="hidden xs:inline">Compare cards</span>
              <span className="xs:hidden">Compare</span>
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={clearAll}
              className="h-7 w-7 p-0 rounded-full border border-brand-primary bg-white hover:bg-brand-surface text-brand-primary touch-target"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            </Button>
          </div>

          {/* Card Thumbnails */}
          <div className="flex gap-2 mb-3">
            {selectedCards.map((card, idx) => (
              <div
                key={card.id || idx}
                className="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex-shrink-0"
              >
                {/* Image container — overflow-hidden is scoped here so it does NOT clip the X button */}
                <div className="absolute inset-0 rounded-[12px] bg-white border border-brand-line overflow-hidden">
                  <img
                    src={card.card_bg_image || card.image || '/placeholder.svg'}
                    alt={card.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder.svg';
                    }}
                  />
                </div>
                {/* X button is a sibling of the image container — never clipped */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    removeCard(getCardKey(card));
                  }}
                  className="absolute top-0 right-0 z-10 bg-brand-ink/70 hover:bg-brand-error text-white rounded-bl-md p-1 leading-none"
                  aria-label={`Remove ${card.name} from comparison`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Compare Button */}
          <Button
            size="sm"
            onClick={openComparePanel}
            className="mt-1 w-full sm-btn-primary"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" strokeWidth={1.5} />
            <span className="hidden xs:inline">Compare {selectedCards.length} Card{selectedCards.length > 1 ? 's' : ''}</span>
            <span className="xs:hidden">Compare ({selectedCards.length})</span>
          </Button>
        </div>
      </div>

      <ComparePanel 
        open={isPanelOpen}
        onOpenChange={setIsPanelOpen}
      />
    </>
  );
}
