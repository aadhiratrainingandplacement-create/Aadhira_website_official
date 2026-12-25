import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code, Brain, Briefcase, CheckCircle2, Pause, Play } from 'lucide-react';
import { m, useReducedMotion, type Variants } from 'framer-motion';
import { Button } from '../components/Button';
import { getPublicGallery } from '../services/api';

import heroImg1 from '../assets/hero/classroom-training.webp';
import heroImg2 from '../assets/hero/kailash-college-training.webp';
import heroImg3 from '../assets/hero/mou-signing-ceremony.webp';
import heroImg4 from '../assets/hero/sri-kailash-recruitment-batch.webp';
import heroImg5 from '../assets/hero/institutional-seminar-hall.webp';

const HERO_PHOTOS = [
  {
    src: heroImg1,
    alt: 'Classroom practical technical training workshop with students on laptops',
  },
  {
    src: heroImg2,
    alt: 'Kailash College student cohort with Aadhira training instructors',
  },
  {
    src: heroImg3,
    alt: 'Institutional partnership MoU signing ceremony with collegiate leadership',
  },
  {
    src: heroImg4,
    alt: 'Campus placement and recruitment drive batch at Sri Kailash College',
  },
  {
    src: heroImg5,
    alt: 'Student assembly and placement orientation session in college auditorium',
  },
];

const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
};

export const Hero: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [slides, setSlides] = useState(HERO_PHOTOS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!shouldReduceMotion);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    let active = true;
    getPublicGallery()
      .then((items) => {
        if (!active || items.length === 0) return;
        setSlides(
          items.map((item) => ({
            src: item.src,
            alt: item.alt_text,
          }))
        );
      })
      .catch(() => {
        // Keep bundled fallback photos silently if gallery API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (currentIdx >= slides.length) {
      setCurrentIdx(0);
    }
  }, [slides.length, currentIdx]);

  useEffect(() => {
    if (shouldReduceMotion || !isPlaying || isHovered || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [shouldReduceMotion, isPlaying, isHovered, slides.length]);

  return (
    <section className="relative bg-white pt-12 pb-20 lg:pt-16 lg:pb-28 overflow-hidden">
      {/* Soft ambient organic radial glow */}
      <div className="absolute -top-32 left-1/4 w-[600px] h-[400px] bg-brand-leaf/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-20 right-10 w-[500px] h-[350px] bg-brand-forest/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Content */}
          <m.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="lg:col-span-6 flex flex-col items-start space-y-6"
          >
            <m.div
              variants={fadeInUp}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-leaf border border-border-neutral"
            >
              <span className="w-2 h-2 rounded-full bg-brand-leaf"></span>
              <span className="text-xs font-bold tracking-widest text-brand-forest uppercase">
                TRAINING &amp; PLACEMENT
              </span>
            </m.div>

            <m.h1
              variants={fadeInUp}
              className="font-display text-4xl sm:text-5xl lg:text-[54px] lg:leading-[62px] font-extrabold text-on-surface tracking-tight"
            >
              Empowering Skills.
              <br />
              <span className="text-brand-forest">Building Careers.</span>
            </m.h1>

            <m.p
              variants={fadeInUp}
              className="text-base sm:text-lg text-muted-text max-w-xl leading-relaxed"
            >
              Industry-relevant training, skill development and placement assistance
              designed to help students build practical skills and achieve their career
              goals.
            </m.p>

            {/* Buttons */}
            <m.div variants={fadeInUp} className="flex flex-wrap items-center gap-4 pt-2">
              <Button
                variant="primary"
                size="lg"
                to="/application"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Apply Now
              </Button>

              <Link
                to="/training"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-lg border border-border-neutral bg-white hover:bg-surface-subtle text-on-surface font-semibold text-sm tracking-wide transition-all shadow-sm hover:shadow-md"
              >
                Explore Courses
              </Link>
            </m.div>

            {/* Value Pillars Row */}
            <m.div
              variants={fadeInUp}
              className="pt-6 grid grid-cols-3 gap-3 sm:gap-4 w-full border-t border-border-neutral/70"
            >
              <m.div
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left transition-colors hover:bg-white hover:border-brand-leaf/40"
              >
                <Code className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Technical Training
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Practical, industry-focused learning
                  </div>
                </div>
              </m.div>

              <m.div
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left transition-colors hover:bg-white hover:border-brand-leaf/40"
              >
                <Brain className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Skill Development
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Build technical &amp; professional skills
                  </div>
                </div>
              </m.div>

              <m.div
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="p-3 bg-surface-subtle rounded-lg border border-border-neutral/60 flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left transition-colors hover:bg-white hover:border-brand-leaf/40"
              >
                <Briefcase className="w-5 h-5 text-brand-forest flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-on-surface">
                    Placement Assistance
                  </div>
                  <div className="text-[11px] text-muted-text leading-tight">
                    Prepare for recruitment drives
                  </div>
                </div>
              </m.div>
            </m.div>
          </m.div>

          {/* Right Hero Visual Composition */}
          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98], delay: 0.2 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Decorative backing frame */}
              <div className="absolute -inset-2 rounded-2xl bg-gradient-to-tr from-brand-forest/15 to-brand-leaf/10 -rotate-1"></div>

              <div
                className="relative rounded-xl overflow-hidden shadow-card border border-border-neutral bg-white aspect-[4/3]"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onFocus={() => setIsHovered(true)}
                onBlur={() => setIsHovered(false)}
              >
                {/* Crossfading Slide Photos */}
                {slides.map((photo, i) => (
                  <div
                    key={`${photo.src}-${i}`}
                    aria-hidden={i !== currentIdx}
                    className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                      i === currentIdx ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      width={800}
                      height={600}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      {...(i === 0 ? { fetchPriority: 'high' } : {})}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}

                {/* Slideshow Controls Bar (Pause/Play + Dot Indicators) */}
                {slides.length > 1 && (
                  <div className="absolute top-3 right-3 z-30 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      aria-label={isPlaying ? 'Pause photo slideshow' : 'Play photo slideshow'}
                      className="text-white hover:text-brand-leaf transition-colors focus:outline-none rounded p-0.5"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                    </button>

                    <div className="w-px h-3 bg-white/20" />

                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero photo indicators">
                      {slides.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          role="tab"
                          aria-selected={i === currentIdx}
                          onClick={() => setCurrentIdx(i)}
                          aria-label={`Show slide ${i + 1} of ${slides.length}`}
                          className={`h-2 rounded-full transition-all duration-300 focus:outline-none ${
                            i === currentIdx ? 'w-5 bg-white' : 'w-2 bg-white/40 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Floating Credential Overlay Card */}
                <m.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-lg border border-border-neutral shadow-lg flex items-center gap-3.5 z-20"
                >
                  <div className="w-10 h-10 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center text-brand-forest flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-brand-leaf" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-leaf block">
                      Quality Training Programs
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                      Hands-on workshops, real-world projects &amp; mentorship
                    </h3>
                  </div>
                </m.div>
              </div>
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
};
