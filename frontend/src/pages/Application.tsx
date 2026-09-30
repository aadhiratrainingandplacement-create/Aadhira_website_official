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
            description="Whether you are a student looking for training &amp; placement assistance, a trainer seeking teaching opportunities, or a college representative planning a campus drive, complete the form below to connect with us."
          />
        </div>
      </section>

      {/* Multi-step form */}
      <FormSection isStandalonePage />
    </div>
  );
};
