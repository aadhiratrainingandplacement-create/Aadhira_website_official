import React, { useEffect } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { PlacementSolutions as PlacementSection } from '../sections/PlacementSolutions';
import { SoftSkillsAndCareer } from '../sections/SoftSkillsAndCareer';
import { FinalCTA } from '../sections/FinalCTA';

export const Placement: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full">
      {/* Header */}
      <section className="py-16 lg:py-24 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="PLACEMENT ASSISTANCE"
            title="Placement Support &amp; Career Readiness"
            description="We assist college students with aptitude training, technical preparation, group discussions, and mock interview practice to help them approach recruitment opportunities with confidence."
          />
        </div>
      </section>

      {/* 4-Stage Process & 5 Prep Pillars */}
      <PlacementSection />

      {/* Career & Employability Preparation Modules */}
      <SoftSkillsAndCareer />

      <FinalCTA />
    </div>
  );
};
