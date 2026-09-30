export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  tag: string;
  iconName: string;
  linkHref: string;
}

export const PRIMARY_SERVICES: ServiceItem[] = [
  {
    id: 'technical-training',
    title: 'Technical Training',
    description:
      'Programming, software development, engineering technologies, and modern technical domains tailored for students and beginners.',
    tag: 'Technical Courses',
    iconName: 'Code',
    linkHref: '/training',
  },
  {
    id: 'skill-development',
    title: 'Skill Development',
    description:
      'Practical technical and professional skill development through hands-on learning, exercises, and guided practice.',
    tag: 'Hands-on Learning',
    iconName: 'Brain',
    linkHref: '/training',
  },
  {
    id: 'communication-soft-skills',
    title: 'Communication & Soft Skills',
    description:
      'Public speaking, presentation skills, interpersonal communication, personality development, and workplace etiquette.',
    tag: 'People & Voice',
    iconName: 'MessageSquare',
    linkHref: '/training#soft-skills',
  },
  {
    id: 'career-development',
    title: 'Career Development',
    description:
      'Resume preparation, interview preparation, group discussions, career trajectory planning, and professional grooming.',
    tag: 'Career Growth',
    iconName: 'TrendingUp',
    linkHref: '/placement#career-prep',
  },
  {
    id: 'placement-assistance',
    title: 'Placement Assistance',
    description:
      'Aptitude test preparation, technical coding reviews, mock interviews, and recruitment support for upcoming campus drives.',
    tag: 'Placement Support',
    iconName: 'Briefcase',
    linkHref: '/placement',
  },
  {
    id: 'industry-oriented-learning',
    title: 'Industry-Oriented Learning',
    description:
      'Hands-on workshops, real-world mini-projects, and practical training modules aligned with current industry requirements.',
    tag: 'Applied Projects',
    iconName: 'Wrench',
    linkHref: '/training',
  },
];
