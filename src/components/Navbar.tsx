import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { BrandSettings } from '../types/cms';

export type NavSection = 'portfolio' | 'blog' | 'testimonials' | 'about' | 'contact';

interface NavbarProps {
  brand: BrandSettings;
  ctaLabel: string;
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenContact: () => void;
}

const NAV_LINKS: { id: NavSection; label: string }[] = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'blog', label: 'Blog' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export const BrandMark: React.FC<{ brand: BrandSettings }> = ({ brand }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (brand.logoStyle === 'image' && brand.logoImageUrl && !imgFailed) {
    return (
      <span className="inline-flex items-center gap-2.5">
        <img
          src={brand.logoImageUrl}
          alt={brand.siteName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-8 w-auto max-w-[140px] object-contain"
        />
        {brand.logoText && (
          <span className="font-display text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap">
            {brand.logoText}
          </span>
        )}
      </span>
    );
  }

  if (brand.logoStyle === 'monogram') {
    return (
      <span className="inline-flex items-center gap-2.5">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border-[1.75px] border-[#111111] font-display text-xs font-extrabold tracking-tight text-[#111111] shrink-0">
          {brand.logoMonogram || 'MV'}
        </span>
        <span className="font-display text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap">
          {brand.logoText || brand.siteName}
        </span>
      </span>
    );
  }

  return (
    <span className="font-display text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap">
      {brand.logoText || brand.siteName}
    </span>
  );
};

export const Navbar: React.FC<NavbarProps> = ({
  brand,
  ctaLabel,
  activeSection,
  onNavigate,
  onOpenContact,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (id: NavSection) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <header className="w-full px-6 sm:px-10 lg:px-14 pt-7 pb-4">
      <div className="flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark / logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-md px-1 -ml-1"
        >
          <BrandMark brand={brand} />
        </a>

        {/* Zone 2: Clean single-line typography navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-sm ${
                  isActive
                    ? 'font-semibold text-[#111111]'
                    : 'font-normal text-[#8B8B8B] hover:text-[#111111]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenContact}
            className="hidden sm:inline-flex items-center justify-center rounded-full border border-[#141414] px-6 py-2 text-sm font-medium text-[#141414] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#141414] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
          >
            {ctaLabel}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#E0E0E0] text-[#141414] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-black/8 flex flex-col gap-2">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`text-left py-2.5 px-2 text-base rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'font-semibold text-[#111111] bg-[#F5F5F5]'
                    : 'font-normal text-[#666666] hover:text-[#111111] hover:bg-[#FAFAFA]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenContact();
            }}
            className="mt-2 w-full rounded-full border border-[#141414] py-2.5 px-5 text-sm font-medium text-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
          >
            {ctaLabel}
          </button>
        </div>
      )}
    </header>
  );
};
