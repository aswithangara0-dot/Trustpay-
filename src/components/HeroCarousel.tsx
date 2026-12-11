import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { DEPARTMENT_SPOTLIGHTS, HERO_SLIDES } from '../data/catalog';
import { DepartmentFilter } from '../types/store';

interface HeroCarouselProps {
  onSelectDepartment: (dept: DepartmentFilter) => void;
}

export function HeroCarousel({ onSelectDepartment }: HeroCarouselProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeSlide];

  const handleCta = (dept: DepartmentFilter) => {
    onSelectDepartment(dept);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-5 pb-4 space-y-4">
      {/* Flipkart Blue + Clean Architectural Promo Banner */}
      <div className="relative rounded-lg overflow-hidden bg-[#1E56C5] border border-zinc-200/80 grid grid-cols-1 lg:grid-cols-12 min-h-[300px] lg:h-[360px]">
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-[#2874F0] to-[#1A4EB8] text-white z-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FFE500]">
              <span>{current.kicker}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-white">{current.featuredPriceText}</span>
            </div>
            <h1 className="mt-3 font-editorial text-2xl sm:text-3xl lg:text-[2.3rem] font-medium leading-[1.15] text-white text-balance">
              {current.title}
            </h1>
            <p className="mt-3 text-sm text-blue-50/90 leading-relaxed max-w-lg">
              {current.subtitle}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleCta(current.targetCategory)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-[#FFE500] hover:bg-yellow-300 text-[#111827] text-sm font-bold rounded-md shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 mr-2">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Show slide ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === activeSlide ? 'w-6 bg-[#FFE500]' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
                className="w-9 h-9 rounded-md border border-white/30 text-white hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
                className="w-9 h-9 rounded-md border border-white/30 text-white hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative bg-[#ECEEEF] min-h-[220px] lg:h-full overflow-hidden">
          <img
            src={current.imageUrl}
            alt={current.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-opacity duration-300"
          />
          <div className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#1A4EB8] to-transparent" />
        </div>
      </div>

      {/* 4-Column Department Spotlight Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {DEPARTMENT_SPOTLIGHTS.map((dept) => (
          <button
            key={dept.title}
            type="button"
            onClick={() => handleCta(dept.category)}
            className="group bg-white border border-zinc-200 rounded-lg p-3.5 text-left hover:border-[#2874F0]/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0]"
          >
            <div className="aspect-[16/10] w-full rounded-md overflow-hidden bg-[#ECEEEF]">
              <img
                src={dept.imageUrl}
                alt={dept.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#111827] truncate">{dept.title}</h2>
                <p className="text-xs text-zinc-500 truncate mt-0.5">{dept.subtitle}</p>
              </div>
              <span className="text-xs font-semibold text-[#2874F0] whitespace-nowrap shrink-0 group-hover:underline">
                Shop
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
