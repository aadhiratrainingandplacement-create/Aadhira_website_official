import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, FileText, UserCheck, Megaphone, MessageSquare, ExternalLink, LogOut, ShieldCheck, Images } from 'lucide-react';
import logoImg from '../../assets/logo.png';
import { useAuth } from '../../context/AuthContext';

interface AdminSidebarProps {
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ onCloseMobile }) => {
  const { admin, logout } = useAuth();

  const navItems = [
    {
      to: '/admin/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/admin/applications',
      label: 'Applications',
      icon: FileText,
    },
    {
      to: '/admin/inquiries',
      label: 'Inquiries',
      icon: MessageSquare,
    },
    {
      to: '/admin/recruited',
      label: 'Recruited Candidates',
      icon: UserCheck,
    },
    {
      to: '/admin/requirement-posts',
      label: 'Req Post',
      icon: Megaphone,
    },
  ];

  return (
    <aside className="w-64 h-full bg-brand-teal-dark text-white border-r border-brand-teal flex flex-col justify-between select-none">
      <div>
        {/* Institutional Brand Header */}
        <div className="p-6 border-b border-brand-teal/70">
          <Link
            to="/admin/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <img
              src={logoImg}
              alt="Aadhira Logo"
              className="h-11 w-11 rounded-full object-contain bg-white p-0.5 shadow-sm border border-white/20"
            />
            <div className="flex flex-col">
              <span className="font-brand font-bold text-lg leading-tight tracking-[0.12em] text-white group-hover:text-brand-leaf-light transition-colors">
                AADHIRA
              </span>
              <span className="text-[10px] font-bold tracking-widest text-brand-leaf-light uppercase">
                TRAINING &amp; PLACEMENT
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Menu */}
        <nav className="p-4 space-y-1.5">
          <div className="px-3 pt-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
            Management
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm transition-all ${
                    isActive
                      ? 'bg-brand-dark text-white font-semibold shadow-sm border-l-4 border-brand-leaf'
                      : 'text-white/70 hover:text-white hover:bg-white/5 font-medium'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-4 mt-4 border-t border-brand-teal/70 space-y-1">
            <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
              Navigation
            </div>
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3.5 py-2 rounded-lg text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              <span className="flex items-center space-x-3">
                <ExternalLink className="w-4 h-4" />
                <span>Public Website</span>
              </span>
            </Link>
            <NavLink
              to="/admin/display-gallery"
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm transition-all ${
                  isActive
                    ? 'bg-brand-dark text-white font-semibold shadow-sm border-l-4 border-brand-leaf'
                    : 'text-white/70 hover:text-white hover:bg-white/5 font-medium'
                }`
              }
            >
              <Images className="w-4 h-4 flex-shrink-0" />
              <span>Display Gallery</span>
            </NavLink>
          </div>
        </nav>
      </div>

      {/* Admin User Section & Logout */}
      <div className="p-4 border-t border-brand-teal/70 bg-black/20">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-brand-forest border border-brand-leaf/40 flex items-center justify-center text-white font-bold text-xs uppercase">
            {admin?.email.slice(0, 2) || 'AD'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {admin?.email || 'admin@aadhira.org'}
            </p>
            <p className="text-[10px] text-brand-leaf-light flex items-center mt-0.5 capitalize">
              <ShieldCheck className="w-3 h-3 mr-1 inline" />
              {admin?.role || 'Admin'}
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-900/30 border border-rose-400/20 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
