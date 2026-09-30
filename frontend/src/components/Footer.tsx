import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, CheckCircle2 } from 'lucide-react';
import logoImg from '../assets/logo.png';
import { CONTACT_INFO } from '../data/contact';

export const Footer: React.FC = () => {
  return (
    <footer
      className="w-full bg-brand-teal-dark text-white/80 pt-16 pb-12 border-t border-brand-teal"
      id="footer"
    >
      <div className="max-w-7xl mx-auto px-6">
        {/* Top Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-14">
          {/* Brand Info (2 cols) */}
          <div className="lg:col-span-2 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={logoImg}
                alt="Aadhira Logo"
                className="h-12 w-12 rounded-full object-contain bg-white p-0.5 shadow-sm"
              />
              <div className="flex flex-col">
                <span className="font-display font-extrabold text-lg leading-tight tracking-wide text-white">
                  AADHIRA
                </span>
                <span className="text-[10px] font-bold tracking-widest text-brand-leaf-light uppercase">
                  TRAINING &amp; PLACEMENT
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-white/70 max-w-sm leading-relaxed">
              Training, skill development and placement assistance for students and
              institutions. Bridging the gap between education and employability.
            </p>

            <div className="flex items-center gap-2 text-xs text-brand-leaf-light font-semibold">
              <CheckCircle2 className="w-4 h-4 text-brand-leaf-light flex-shrink-0" />
              <span>Skill Development &amp; Placement Support Partner</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Training
                </Link>
              </li>
              <li>
                <Link to="/placement" className="hover:text-white transition-colors">
                  Placement Assistance
                </Link>
              </li>
              <li>
                <Link to="/trainer" className="hover:text-white transition-colors">
                  Become a Trainer
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Training Categories */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Training
            </h3>
            <ul className="space-y-2.5 text-xs text-white/70">
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Programming &amp; Development
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Data Science &amp; AI
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Cloud &amp; DevOps
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Cybersecurity
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  Embedded Systems &amp; IoT
                </Link>
              </li>
              <li>
                <Link to="/training" className="hover:text-white transition-colors">
                  MS Office &amp; Productivity
                </Link>
              </li>
              <li>
                <Link to="/training#soft-skills" className="hover:text-white transition-colors">
                  Communication Skills
                </Link>
              </li>
            </ul>
          </div>

          {/* Client-Provided Contact Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Contact
            </h3>
            <div className="space-y-3 text-xs text-white/70 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-leaf-light flex-shrink-0 mt-0.5" />
                <span>{CONTACT_INFO.address}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-brand-leaf-light flex-shrink-0 mt-0.5" />
                <a
                  href={`tel:${CONTACT_INFO.phoneRaw}`}
                  className="hover:text-white font-medium"
                >
                  {CONTACT_INFO.phoneDisplay}
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-brand-leaf-light flex-shrink-0 mt-0.5" />
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="hover:text-white break-all font-medium"
                >
                  {CONTACT_INFO.email}
                </a>
              </div>
              <p className="text-[11px] text-white/50 pt-1">
                Hours: {CONTACT_INFO.workingHours}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-white/50">
          <p className="max-w-3xl leading-relaxed text-center md:text-left">
            Aadhira Training and Placement is an educational and skill development organization
            dedicated to empowering college students through technical training and placement support.
          </p>
          <p className="whitespace-nowrap font-medium text-white/70">
            &copy; {new Date().getFullYear()} {CONTACT_INFO.brandName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
