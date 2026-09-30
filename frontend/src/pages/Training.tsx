import React, { useEffect } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { TrainingSolutions as TrainingSection } from '../sections/TrainingSolutions';
import { SoftSkillsAndCareer } from '../sections/SoftSkillsAndCareer';
import { FinalCTA } from '../sections/FinalCTA';

export const Training: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full">
      {/* Header */}
      <section className="py-16 lg:py-24 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="COURSE CATALOGUE"
            title="Training Solutions for Students &amp; Colleges"
            description="Comprehensive courses in technical and non-technical skills designed by experienced practitioners. Hands-on workshops, real-world mini projects, and structured mentorship."
          />
        </div>
      </section>

      {/* Main 10 Course Categories */}
      <TrainingSection />

      {/* Communication & Soft Skills Section */}
      <SoftSkillsAndCareer />

      <FinalCTA />
    </div>
  );
};
