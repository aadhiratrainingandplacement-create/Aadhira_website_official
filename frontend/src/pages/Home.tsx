import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Hero } from '../sections/Hero';
import { WhatWeDo } from '../sections/WhatWeDo';
import { TrainingSolutions } from '../sections/TrainingSolutions';
import { SoftSkillsAndCareer } from '../sections/SoftSkillsAndCareer';
import { PlacementSolutions } from '../sections/PlacementSolutions';
import { ExperienceAndTestimonials } from '../sections/ExperienceAndTestimonials';
import { TrainerNetwork } from '../sections/TrainerNetwork';
import { InstitutionalPartnership } from '../sections/InstitutionalPartnership';
import { ApplicationGateway } from '../sections/ApplicationGateway';
import { FinalCTA } from '../sections/FinalCTA';
import { scrollToSection } from '../utils/scroll';

export const Home: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      setTimeout(() => {
        scrollToSection(location.hash);
      }, 100);
    }
  }, [location.hash]);

  return (
    <div className="w-full">
      <Hero />
      <WhatWeDo />
      <TrainingSolutions />
      <SoftSkillsAndCareer />
      <PlacementSolutions />
      <ExperienceAndTestimonials />
      <TrainerNetwork />
      <InstitutionalPartnership />
      <ApplicationGateway />
      <FinalCTA />
    </div>
  );
};
