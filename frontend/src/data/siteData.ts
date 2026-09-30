import type { NavItem } from '../types';
export { CONTACT_INFO } from './contact';
export { TRAINING_CATEGORIES } from './courses';
export type { CourseCategory } from './courses';
export { PRIMARY_SERVICES } from './services';
export type { ServiceItem } from './services';
export {
  COMMUNICATION_SKILLS,
  PERSONALITY_DEVELOPMENT,
  CAREER_EMPLOYABILITY_TOPICS,
  PLACEMENT_STAGES,
  PREP_PILLARS,
} from './career';
export {
  COMPANY_PROFILE,
  COMPANY_STATS,
  CLIENT_TESTIMONIALS,
  TRAINER_OPPORTUNITIES,
  INSTITUTIONAL_SERVICES,
} from './company';

export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/#', path: '/' },
  { label: 'About Us', href: '/#about', path: '/about' },
  { label: 'Training', href: '/#training', path: '/training' },
  { label: 'Placement', href: '/#placement', path: '/placement' },
  { label: 'Become a Trainer', href: '/#trainer-network', path: '/trainer' },
  { label: 'Contact', href: '/#footer', path: '/contact' },
];

export const APPLICANT_TYPES = [
  'Student',
  'Trainer',
  'Faculty',
  'Working Professional',
  'Institution Representative',
] as const;

export const INTERESTED_AREAS = [
  'Technical Training',
  'Soft Skills',
  'Placement Assistance',
  'Become a Trainer',
  'Institutional Partnership',
] as const;

export const YEARS_OF_STUDY = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  'Final Year',
  'Recent Graduate',
];
