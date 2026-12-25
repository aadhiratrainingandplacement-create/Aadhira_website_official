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
  { label: 'About Us', href: '/about', path: '/about' },
  { label: 'Training', href: '/training', path: '/training' },
  { label: 'Placement', href: '/placement', path: '/placement' },
  { label: 'Become a Trainer', href: '/#trainer-network', path: '/trainer' },
  { label: 'Contact', href: '/#footer', path: '/contact' },
];

export const APPLICANT_TYPES = [
  'Trainer',
  'Faculty',
  'Working Professional',
  'Freelancer',
  'Available for Job',
] as const;

export interface InterestCategoryDef {
  name: string;
  subtopics: string[];
}

export const INTEREST_CATEGORIES: InterestCategoryDef[] = [
  {
    name: 'Technology',
    subtopics: [
      'Full-Stack Web Development',
      'Frontend Development',
      'Backend Development',
      'Programming',
      'Data Structures & Algorithms',
      'Software Testing & Automation',
      'Cloud Computing',
      'DevOps & Version Control',
      'Data Analytics',
      'Data Science',
      'Artificial Intelligence & Machine Learning',
      'Generative AI',
      'Cybersecurity & Ethical Hacking',
      'Network Security',
      'IoT',
      'Embedded Systems',
      'Mobile App Development',
      'Robotics',
      'Enterprise & CRM Tools',
    ],
  },
  {
    name: 'Core Engineering',
    subtopics: [
      'CAD & Architecture',
      'Mechanical Design',
      'Civil & Structural Design',
      'Electrical Design',
      '3D Modeling & Simulation',
      'Industrial Automation',
      'PLC & SCADA',
      'Engineering MATLAB',
      'Engineering Project Planning',
    ],
  },
  {
    name: 'Business & Commerce',
    subtopics: [
      'Accounting & Tally',
      'Finance & Investment',
      'Banking & Insurance',
      'Business Analytics',
      'Digital Marketing',
      'Human Resources',
      'E-Commerce',
      'Entrepreneurship',
    ],
  },
  {
    name: 'Science & Research',
    subtopics: [
      'Electronics & Circuit Design',
      'Data Analysis & Statistics',
      'Bioinformatics',
      'Forensic Science',
      'Laboratory & Research Skills',
      'GIS & Mapping',
      'Quantum Computing',
      'Renewable Energy',
    ],
  },
  {
    name: 'Media & Creative',
    subtopics: [
      'Graphic Design',
      'Video Editing',
      'Photography',
      'Social Media Content',
      'Script Writing & Storyboarding',
      'Fashion Design',
      'Fashion CAD',
      'Textile Design',
      'Fashion Merchandising',
    ],
  },
  {
    name: 'Placement & Professional Skills',
    subtopics: [
      'Aptitude & Logical Reasoning',
      'Communication Skills',
      'Soft Skills',
      'Mock Interviews',
      'Resume & LinkedIn',
      'Campus-to-Corporate',
      'Industry Readiness',
      'Competitive & Government Exams',
    ],
  },
];
