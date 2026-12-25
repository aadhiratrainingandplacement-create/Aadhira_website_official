import React, { useEffect } from 'react';
import { SectionHeader } from '../components/SectionHeader';
import { ApplicationGateway as FormSection } from '../sections/ApplicationGateway';

export const Application: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full">
      {/* Header */}
      <section className="py-14 lg:py-20 bg-surface-subtle border-b border-border-neutral">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeader
            badge="REGISTRATION GATEWAY"
            title="Aadhira Training &amp; Placement Application"
            description="Whether you are a trainer seeking teaching opportunities, faculty member, working professional, freelancer, or job seeker looking for placements, complete the form below to connect with us."
          />
        </div>
      </section>

      {/* Multi-step form */}
      <FormSection isStandalonePage />
    </div>
  );
};
