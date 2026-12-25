import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import { SectionHeader } from '../components/SectionHeader';
import { getPublicGallery } from '../services/api';
import fallbackImg1 from '../assets/hero/kailash-college-training.webp';
import fallbackImg2 from '../assets/hero/classroom-training.webp';
import fallbackImg3 from '../assets/hero/sri-kailash-recruitment-batch.webp';
import fallbackImg4 from '../assets/hero/institutional-seminar-hall.webp';

interface GalleryPhoto {
  id: string | number;
  src: string;
  alt: string;
  title?: string | null;
}

const DEFAULT_ABOUT_PHOTOS: GalleryPhoto[] = [
  {
    id: 'default-about-1',
    src: fallbackImg1,
    title: 'Kailash College Training Cohort',
    alt: 'College collaboration training cohort with Aadhira instructors',
  },
  {
    id: 'default-about-2',
    src: fallbackImg2,
    title: 'Classroom Technical Training',
    alt: 'Practical technical training session conducted for students with laptops',
  },
  {
    id: 'default-about-3',
    src: fallbackImg3,
    title: 'Sri Kailash Recruitment Batch',
    alt: 'Campus collaboration and recruitment training batch at Sri Kailash College',
  },
  {
    id: 'default-about-4',
    src: fallbackImg4,
    title: 'Placement Orientation Seminar',
    alt: 'Student assembly and placement orientation program in college auditorium',
  },
];

export const CollaborationsAndTrainingGallery: React.FC = () => {
  const [photos, setPhotos] = useState<GalleryPhoto[]>(DEFAULT_ABOUT_PHOTOS);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getPublicGallery('about')
      .then((items) => {
        if (!active || items.length === 0) return;
        setPhotos(
          items.map((item) => ({
            id: item.id,
            src: item.src,
            alt: item.alt_text,
            title: item.title,
          }))
        );
      })
      .catch(() => {
        // Keep built-in fallback images if gallery API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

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

  const gridClass =
    photos.length === 1
      ? 'max-w-3xl mx-auto'
      : photos.length === 2
      ? 'grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto'
      : photos.length === 4
      ? 'grid grid-cols-1 sm:grid-cols-2 gap-6'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;

  return (
    <section
      id="collaborations-training-gallery"
      className="py-16 lg:py-20 bg-surface-subtle border-y border-border-subtle"
    >
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeader
          badge="CAMPUS GALLERY"
          badgeType="line"
          title="Collaborations &amp; Training Gallery"
          description="Highlights from our collaborations with colleges and moments captured during conducted courses and hands-on training sessions."
        />

        <div className={gridClass}>
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group text-left rounded-xl overflow-hidden bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-shadow duration-300 focus:outline-none focus:ring-2 focus:ring-brand-leaf/40"
              aria-label={`View photo: ${photo.title || photo.alt}`}
            >
              <div className="relative aspect-[4/3] bg-surface-subtle overflow-hidden">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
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

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <m.div
            key="about-lightbox"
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
