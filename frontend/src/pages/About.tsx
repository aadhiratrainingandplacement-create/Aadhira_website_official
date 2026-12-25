import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Target, Compass, CheckCircle2, Award, Users, BookOpen } from 'lucide-react';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { COMPANY_PROFILE } from '../data/company';
import { ExperienceAndTestimonials } from '../sections/ExperienceAndTestimonials';
import { CollaborationsAndTrainingGallery } from '../sections/CollaborationsAndTrainingGallery';
import { TrainingSolutions } from '../sections/TrainingSolutions';
import { PlacementSolutions } from '../sections/PlacementSolutions';
import { SoftSkillsAndCareer } from '../sections/SoftSkillsAndCareer';
import { FinalCTA } from '../sections/FinalCTA';
import { scrollToSection } from '../utils/scroll';

export const About: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      setTimeout(() => {
        scrollToSection(location.hash);
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  return (
    <div className="w-full">
      {/* Page Header */}
      <section className="py-16 lg:py-24 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="ABOUT US"
            title="About Aadhira Training &amp; Placement"
            description={COMPANY_PROFILE.aboutSummary}
          />
        </div>
      </section>

      {/* Mission & Purpose */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            <Card bg="leaf" className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-white border border-border-neutral flex items-center justify-center text-brand-forest">
                <Target className="w-6 h-6 text-brand-forest" />
              </div>
              <h3 className="font-display text-2xl font-bold text-on-surface">
                Our Mission
              </h3>
              <p className="text-sm sm:text-base text-muted-text leading-relaxed">
                {COMPANY_PROFILE.mission}
              </p>
            </Card>

            <Card bg="subtle" className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-white border border-border-neutral flex items-center justify-center text-brand-forest">
                <Compass className="w-6 h-6 text-brand-forest" />
              </div>
              <h3 className="font-display text-2xl font-bold text-on-surface">
                Our Vision
              </h3>
              <p className="text-sm sm:text-base text-muted-text leading-relaxed">
                To create a learning ecosystem where college students from all backgrounds
                gain access to quality technical training, build workplace confidence, and
                successfully transition into rewarding career opportunities.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 7 Ways We Bridge the Gap */}
      <section className="py-20 bg-surface-subtle border-y border-border-subtle">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="CORE PILLARS"
            title="Bridging the Gap Between Education &amp; Employability"
            description="Our training programs combine seven essential elements to ensure students are thoroughly prepared for contemporary industry expectations."
            align="center"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {COMPANY_PROFILE.pillars.map((pillar, i) => (
              <div
                key={pillar.title}
                className="p-6 rounded-xl bg-white border border-border-neutral shadow-subtle hover:shadow-hover transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-leaf border border-border-neutral flex items-center justify-center text-brand-forest">
                    {i === 0 ? (
                      <BookOpen className="w-5 h-5" />
                    ) : i === 1 ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      <Award className="w-5 h-5" />
                    )}
                  </div>
                  <h4 className="font-display text-base font-bold text-on-surface">
                    {pillar.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
                <div className="pt-2 flex items-center gap-1 text-[11px] font-bold text-brand-forest">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-leaf" />
                  <span>Aadhira Standard</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Experience & Real Testimonial */}
      <ExperienceAndTestimonials />

      {/* Collaborations with Colleges & Conducted Training Gallery */}
      <CollaborationsAndTrainingGallery />

      {/* 1. Industry-Relevant Course Catalogue */}
      <TrainingSolutions />

      {/* 2. Structured Placement Assistance */}
      <PlacementSolutions />

      {/* 3. Communication & Soft Skills */}
      <SoftSkillsAndCareer />

      <FinalCTA />
    </div>
  );
};
