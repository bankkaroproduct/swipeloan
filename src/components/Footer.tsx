"use client";
import { Link } from "@/components/Link";
import { useMemo, useState, useEffect, useRef } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { brandConfig } from "@/config/brand.config";
import { analytics } from "@/services/analytics";
import {
  trackFooterSectionViewed,
  trackFooterQuickLinkClicked,
  trackFooterEmailClicked,
  trackFooterBankKaroLogoClicked,
  trackFooterPrivacyPolicyClicked,
  trackFooterTermsClicked,
} from "@/services/journeyTrack";

const Footer = () => {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const viewedRef = useRef(false);

  // Fire footer_section_viewed once when footer scrolls into view
  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          trackFooterSectionViewed();
          observer.disconnect();
        }
      });
    }, { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sections = useMemo(() => ([
    {
      id: "about",
      title: brandConfig.name,
      content: (
        <div className="space-y-4">
          <div>
            <div className="text-sm text-brand-muted leading-relaxed mb-4">
              Compare credit cards by fees, rewards and estimated savings, then apply on the issuer's site.
            </div>
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => trackFooterBankKaroLogoClicked()}
            >
              <span className="sm-caption">Powered by</span>
              <img
                src="/bankkaro-powered.svg"
                alt="BankKaro"
                className="h-5 w-auto brightness-0 opacity-70"
              />
            </div>
          </div>
        </div>
      )
    },
    {
      id: "links",
      title: "Quick Links",
      content: (
        <ul className="space-y-3 text-sm text-brand-muted">
          <li><Link to="/" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('Home'); trackFooterQuickLinkClicked('Home'); }}>Home</Link></li>
          <li><Link to="/cards" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('Discover Cards'); trackFooterQuickLinkClicked('Discover Cards'); }}>Discover Cards</Link></li>
          <li><Link to="/card-genius" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('AI Card Genius'); trackFooterQuickLinkClicked('AI Card Genius'); }}>AI Card Genius</Link></li>
          <li><Link to="/card-genius-category" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('AI Category Card Genius'); trackFooterQuickLinkClicked('AI Category Card Genius'); }}>AI Category Card Genius</Link></li>
          <li><Link to="/beat-my-card" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('Beat My Card'); trackFooterQuickLinkClicked('Beat My Card'); }}>Beat My Card</Link></li>
          <li><Link to="/blogs" className="hover:text-brand-primary transition-colors" onClick={() => { analytics.trackFooterClick('Blogs'); trackFooterQuickLinkClicked('Blogs'); }}>Blogs</Link></li>
        </ul>
      )
    },
    {
      id: "contact",
      title: "Get In Touch",
      content: (
        <div className="space-y-3 text-sm text-brand-muted">
          <p>Questions about a card or this site? Write to us.</p>
          <p>
            <span className="sm-caption block mb-0.5">Email Support</span>
            <a href={`mailto:${brandConfig.email}`} className="hover:text-brand-primary transition-colors" onClick={() => trackFooterEmailClicked(brandConfig.email)}>{brandConfig.email}</a>
          </p>
          {brandConfig.phone && (
            <p>
              <span className="sm-caption block mb-0.5">Contact Support</span>
              <a href={`tel:+91${brandConfig.phone}`} className="hover:text-brand-primary transition-colors" onClick={() => trackFooterQuickLinkClicked('Contact Support Phone')}>{brandConfig.phone}</a>
            </p>
          )}
          <p>
            <a href={brandConfig.siteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-primary font-medium hover:underline underline-offset-4" onClick={() => trackFooterQuickLinkClicked('Contact Us')}>
              Visit {brandConfig.name} <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </a>
          </p>
        </div>
      )
    }
  ]), []);

  return (
    <footer ref={footerRef} className="bg-white border-t border-brand-line text-brand-text pt-16 lg:pt-20 pb-8 sm:pb-10 safe-area-inset-bottom">
      <div className="section-shell">
        {/* Desktop: 3-column grid */}
        <div className="hidden md:grid md:grid-cols-3 gap-10 lg:gap-12 mb-10 lg:mb-12">
          {sections.map(section => (
            <div key={section.id}>
              <h3 className="sm-eyebrow mb-5 lg:mb-6">{section.title}</h3>
              {section.content}
            </div>
          ))}
        </div>

        {/* Mobile: Accordion sections */}
        <div className="md:hidden space-y-3 mb-8">
          {sections.map(section => {
            const isOpen = openSection === section.id;
            return (
              <div key={section.id} className="border border-brand-line rounded-panel bg-white overflow-hidden">
                <button
                  className="w-full flex items-center justify-between px-4 py-3.5 touch-target"
                  onClick={() => setOpenSection(isOpen ? null : section.id)}
                  aria-expanded={isOpen}
                  aria-controls={`footer-section-${section.id}`}
                >
                  <span className="sm-eyebrow">{section.title}</span>
                  <ChevronDown strokeWidth={1.5} className={`w-4 h-4 sm:w-5 sm:h-5 text-brand-accent transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div id={`footer-section-${section.id}`} className="px-4 pb-4 animate-accordion-down">
                    {section.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Copyright & Legal Links */}
        <div className="border-t border-brand-line pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <p className="text-xs text-brand-muted text-center sm:text-left">
            © {new Date().getFullYear()} Pouring Pounds India Pvt. Ltd. All rights reserved.
          </p>
          <div className="flex items-center gap-4 sm:gap-5 text-xs sm:text-sm text-brand-muted">
            <a href="https://bankkaro.com/privacy-policy" target="_blank" className="hover:text-brand-primary transition-colors" onClick={() => trackFooterPrivacyPolicyClicked()}>Privacy Policy</a>
            <span className="hidden sm:inline">•</span>
            <a href="https://bankkaro.com/terms-conditions" target="_blank" className="hover:text-brand-primary transition-colors" onClick={() => trackFooterTermsClicked()}>Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
