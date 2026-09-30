import React from 'react';
import { Menu, LogOut, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title,
  subtitle,
  onOpenMobileMenu,
}) => {
  const { admin, logout } = useAuth();

  return (
    <header className="h-20 bg-white border-b border-border-neutral px-6 flex items-center justify-between sticky top-0 z-20 shadow-subtle">
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-on-surface hover:bg-surface-subtle transition-colors"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5 text-brand-dark" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-on-surface tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-muted-text hidden sm:block mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* System Active Badge */}
        <div className="hidden md:flex items-center space-x-1.5 px-3 py-1 rounded-full bg-surface-leaf border border-border-neutral text-brand-forest text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 text-brand-leaf" />
          <span>System Active</span>
        </div>

        {/* Logged in admin pill & Logout */}
        <div className="flex items-center space-x-3 pl-3 border-l border-border-neutral">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-on-surface">
              {admin?.email}
            </p>
            <p className="text-[10px] text-muted-text capitalize">
              {admin?.role}
            </p>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-2 rounded-lg text-muted-text hover:text-rose-700 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
