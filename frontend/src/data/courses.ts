export interface CourseCategory {
  id: string;
  title: string;
  shortDescription: string;
  iconName: string;
  courses: string[];
}

export const TRAINING_CATEGORIES: CourseCategory[] = [
  {
    id: 'programming-development',
    title: 'Programming & Development',
    shortDescription: 'Core programming languages, frameworks, and modern full-stack application development.',
    iconName: 'Code',
    courses: [
      'Python Programming (Basic to Advanced)',
      'Java Programming',
      'C / C++ Programming',
      'Web Development (HTML, CSS, JavaScript)',
      'React.js',
      'Node.js',
      'Full Stack Development (MERN Stack)',
      'Full Stack Development (MEAN Stack)',
      'Mobile App Development (Android Studio, Flutter)',
    ],
  },
  {
    id: 'data-science-analytics',
    title: 'Data Science & Analytics',
    shortDescription: 'Data analytics, predictive modeling, business intelligence, and database architectures.',
    iconName: 'BarChart3',
    courses: [
      'Data Science Fundamentals',
      'Machine Learning with Python',
      'Data Visualization using Tableau',
      'Power BI Dashboards',
      'Big Data Analytics (Hadoop & Spark)',
      'SQL & Database Management',
      'Artificial Intelligence (AI) Foundations',
    ],
  },
  {
    id: 'cloud-devops',
    title: 'Cloud & DevOps',
    shortDescription: 'Cloud infrastructure platforms, containerization, and modern deployment automation.',
    iconName: 'Cloud',
    courses: [
      'Introduction to Cloud Computing',
      'AWS (Amazon Web Services) Essentials',
      'Microsoft Azure Fundamentals',
      'Google Cloud Platform (GCP) Basics',
      'DevOps & CI/CD Pipeline',
      'Jenkins Automation',
      'Docker Containerization',
      'Kubernetes Cluster Management',
    ],
  },
  {
    id: 'cybersecurity',
    title: 'Cybersecurity',
    shortDescription: 'Security fundamentals, defensive architectures, and incident response techniques.',
    iconName: 'Shield',
    courses: [
      'Ethical Hacking & Cybersecurity Basics',
      'Network Security Protocols',
      'Cloud Security Architecture',
      'Incident Response & Risk Management',
      'Cyber Threat Intelligence',
    ],
  },
  {
    id: 'embedded-iot',
    title: 'Embedded Systems & IoT',
    shortDescription: 'Hardware programming, microcontrollers, smart automation, and connected sensor systems.',
    iconName: 'Cpu',
    courses: [
      'Basics of Embedded Systems',
      'IoT using Arduino & Raspberry Pi',
      'Microcontroller Programming (8051, PIC, ARM)',
      'Robotics & Industrial Automation',
    ],
  },
  {
    id: 'engineering-technologies',
    title: 'Engineering Technologies',
    shortDescription: 'Core computer-aided design, simulation tools, and circuit design software.',
    iconName: 'Wrench',
    courses: [
      'MATLAB for Engineering Applications',
      'AutoCAD (Mechanical / Civil)',
      'SolidWorks 3D Modeling',
      'ANSYS Simulation & Finite Element Analysis',
      'LabVIEW Virtual Instrumentation',
      'PCB Design & Circuit Simulation (Eagle, Proteus)',
    ],
  },
  {
    id: 'networking-communication',
    title: 'Networking & Communication',
    shortDescription: 'Enterprise computer networking, routing protocols, and next-generation wireless standards.',
    iconName: 'Network',
    courses: [
      'Computer Networking Basics',
      'CCNA Routing & Switching',
      'Wireless Communication Systems',
      '5G Network Concepts',
      'Optical Fiber Communication',
    ],
  },
  {
    id: 'software-testing',
    title: 'Software Testing',
    shortDescription: 'Quality assurance, automated testing frameworks, and web/mobile validation suites.',
    iconName: 'CheckSquare',
    courses: [
      'Manual Testing Fundamentals',
      'Automated Testing with Selenium',
      'Performance Testing with JMeter',
      'Mobile Application Testing',
    ],
  },
  {
    id: 'emerging-technologies',
    title: 'Emerging Technologies',
    shortDescription: 'Decentralized systems, immersive environments, and Industry 4.0 innovations.',
    iconName: 'Sparkles',
    courses: [
      'Blockchain Technology',
      'Augmented Reality & Virtual Reality (AR/VR)',
      'Quantum Computing Overview',
      'Industry 4.0 & Smart Manufacturing',
    ],
  },
  {
    id: 'ms-office-productivity',
    title: 'MS Office & Productivity',
    shortDescription: 'Essential office automation, advanced spreadsheet analytics, macros, and collaboration tools.',
    iconName: 'FileSpreadsheet',
    courses: [
      'Microsoft Word (Document Formatting, Reports, Mail Merge)',
      'Microsoft Excel (Formulas, Pivot Tables, Visualizations)',
      'Microsoft PowerPoint (Slide Design, Infographics, Animations)',
      'Microsoft Outlook (Email Management, Scheduling, Calendar)',
      'Microsoft Access (Tables, Queries, Forms, Reports)',
      'Microsoft OneNote (Note Organization, Project Management)',
      'Microsoft Teams (Collaboration, Channels, Online Meetings)',
      'Microsoft Publisher & SharePoint',
      'Advanced Excel (Formulas, Data Modeling, Dashboards)',
      'Macros and VBA Automation',
    ],
  },
];
