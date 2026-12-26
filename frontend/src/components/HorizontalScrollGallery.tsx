import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { X, ChevronLeft, ChevronRight, Expand, ArrowRight } from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import { SectionHeader } from './SectionHeader';

gsap.registerPlugin(ScrollTrigger);

export interface HorizontalGalleryPhoto {
  id: string | number;
  src: string;
  alt: string;
  title?: string | null;
}

interface HorizontalScrollGalleryProps {
  id: string;
  badge: string;
  title: string;
  description: string;
  photos: HorizontalGalleryPhoto[];
  sectionClassName?: string;
}

export const HorizontalScrollGallery: React.FC<HorizontalScrollGalleryProps> = ({
  id,
  badge,
  title,
  description,
  photos,
  sectionClassName = 'bg-white border-t border-border-subtle',
}) => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [isScrollable, setIsScrollable] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !viewport || !track || photos.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let ctx: gsap.Context | null = null;
    let initTimer: number | null = null;
    let refreshTimer: number | null = null;
    let rafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let isDisposed = false;

    const getScrollDistance = (): number => {
      if (!viewport || !track) return 0;
      return Math.max(0, track.scrollWidth - viewport.clientWidth);
    };

    const scheduleRefresh = () => {
      if (isDisposed) return;
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!isDisposed) ScrollTrigger.refresh();
      }, 120);
    };

    const setupAnimation = () => {
      if (isDisposed || !section || !viewport || !track) return;

      // Reset any prior GSAP state before recalculating widths
      if (ctx) {
        ctx.revert();
        ctx = null;
      }

      const distance = getScrollDistance();
      setIsScrollable(distance > 12);

      if (prefersReducedMotion || distance <= 12) {
        gsap.set(track, { clearProps: 'transform' });
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = 'scaleX(1)';
        }
        return;
      }

      ctx = gsap.context(() => {
        gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top+=80',
            end: () => `+=${Math.max(getScrollDistance(), 1)}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressBarRef.current) {
                progressBarRef.current.style.transform = `scaleX(${self.progress})`;
              }
              if (counterRef.current && photos.length > 0) {
                const current = Math.min(
                  photos.length,
                  Math.max(1, Math.round(self.progress * (photos.length - 1)) + 1)
                );
                counterRef.current.textContent = `${current} / ${photos.length}`;
              }
            },
          },
        });
      }, sectionRef);

      ScrollTrigger.refresh();
    };

    // Robust initialization: wait for paint + small delay so DOM layout & widths settle
    rafId = window.requestAnimationFrame(() => {
      initTimer = window.setTimeout(() => {
        setupAnimation();

        // Keep ScrollTrigger accurate as lazy images decode or viewport resizes
        const imgs = Array.from(track.querySelectorAll('img'));
        imgs.forEach((img) => {
          if (!img.complete) {
            img.addEventListener('load', scheduleRefresh, { once: true });
            img.addEventListener('error', scheduleRefresh, { once: true });
          }
        });

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (isDisposed) return;
            const nextDistance = getScrollDistance();
            const currentlyScrollable = nextDistance > 12;
            setIsScrollable(currentlyScrollable);
            scheduleRefresh();
          });
          resizeObserver.observe(viewport);
          resizeObserver.observe(track);
        }
      }, 150);
    });

    return () => {
      isDisposed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (initTimer !== null) window.clearTimeout(initTimer);
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      if (resizeObserver) resizeObserver.disconnect();
      if (ctx) ctx.revert();
    };
  }, [photos]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % photos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIdx, photos.length]);

  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`py-14 lg:py-16 overflow-x-clip ${sectionClassName}`}
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <SectionHeader
              badge={badge}
              badgeType="line"
              title={title}
              description={description}
            />
          </div>

          {photos.length > 1 && (
            <div className="flex items-center gap-3 pb-10 md:pb-12 flex-shrink-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-forest">
                <ArrowRight className="w-3.5 h-3.5" />
                Scroll to explore
              </span>
              <span
                ref={counterRef}
                className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-surface-leaf text-brand-forest border border-border-neutral"
              >
                1 / {photos.length}
              </span>
            </div>
          )}
        </div>

        {/* Horizontal viewport + sliding track */}
        <div
          ref={viewportRef}
          className={`relative w-full ${
            isScrollable
              ? 'overflow-x-hidden'
              : 'overflow-x-auto scrollbar-none'
          }`}
        >
          <div
            ref={trackRef}
            className={`flex items-stretch gap-6 w-max will-change-transform py-1 ${
              photos.length === 1 ? 'mx-auto' : ''
            }`}
          >
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group flex-shrink-0 w-[82vw] sm:w-[56vw] md:w-[400px] lg:w-[430px] text-left rounded-xl overflow-hidden bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-shadow duration-300 focus:outline-none focus:ring-2 focus:ring-brand-leaf/40"
                aria-label={`View photo: ${photo.title || photo.alt}`}
              >
                <div className="relative aspect-[4/3] bg-surface-subtle overflow-hidden">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="eager"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-3 right-3 p-2 rounded-full bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                    <Expand className="w-4 h-4" />
                  </span>
                </div>
                {photo.title && (
                  <div className="px-4 py-3 border-t border-border-neutral/70">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      {photo.title}
                    </p>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Scroll Progress Bar */}
        {photos.length > 1 && (
          <div className="mt-7 h-1 w-full rounded-full bg-border-neutral/80 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full bg-brand-forest rounded-full origin-left"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <m.div
            key={`${id}-lightbox`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title || activePhoto.alt}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={() => setLightboxIdx(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close photo preview"
              className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx + 1) % photos.length);
                  }}
                  aria-label="Next photo"
                  className="absolute right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <m.div
              key={activePhoto.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-5xl w-full flex flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                className="max-h-[80vh] w-auto rounded-lg shadow-2xl object-contain"
              />
              {(activePhoto.title || activePhoto.alt) && (
                <p className="text-sm text-white/90 text-center max-w-2xl">
                  {activePhoto.title || activePhoto.alt}
                </p>
              )}
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
};
