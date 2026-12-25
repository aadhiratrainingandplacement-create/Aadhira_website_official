import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';

export const AdminLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const getPageInfo = () => {
    if (location.pathname.startsWith('/admin/applications/')) {
      return {
        title: 'Application Inspection',
        subtitle: 'Review candidate credentials, resume and update workflow status',
      };
    }
    if (location.pathname === '/admin/applications') {
      return {
        title: 'Application Pipeline',
        subtitle: 'Filter, screen, and process intake submissions for training and placement',
      };
    }
    if (location.pathname === '/admin/invitations') {
      return {
        title: 'Invitations & Availability',
        subtitle: 'Track interview invitations, token statuses, and candidate confirmations',
      };
    }
    if (location.pathname === '/admin/interviews') {
      return {
        title: 'Interview Sessions',
        subtitle: 'Monitor candidate interview progress and speech recordings',
      };
    }
    if (location.pathname === '/admin/rankings') {
      return {
        title: 'Candidate Evaluation & Rankings',
        subtitle: 'Authoritative evaluation standings based on 100-point rubric scores',
      };
    }
    if (location.pathname === '/admin/display-gallery') {
      return {
        title: 'Display Gallery',
        subtitle: 'Manage photos for the home page hero slideshow and MoU Sign Ups gallery',
      };
    }
    return {
      title: 'Operational Dashboard',
      subtitle: 'Real-time overview of intake metrics and submission status',
    };
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="min-h-screen bg-surface-subtle text-on-surface flex">
      {/* Desktop Institutional Sidebar */}
      <div className="hidden lg:block w-64 flex-shrink-0 fixed inset-y-0 left-0 z-30">
        <AdminSidebar />
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-brand-teal-dark/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            <AdminSidebar onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <AdminHeader
          title={title}
          subtitle={subtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
