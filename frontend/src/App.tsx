import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AdminLayout } from './components/admin/AdminLayout';

// Public Layout Components
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// Public Pages
import { Home } from './pages/Home';
import { About } from './pages/About';
import { Training } from './pages/Training';
import { Placement } from './pages/Placement';
import { Trainer } from './pages/Trainer';
import { Application } from './pages/Application';
import { Contact } from './pages/Contact';
import { AvailabilityResponse } from './pages/AvailabilityResponse';
import { RequirementResponse } from './pages/RequirementResponse';

// Admin Pages
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminApplications } from './pages/admin/AdminApplications';
import { AdminRecruited } from './pages/admin/AdminRecruited';
import { AdminRequirementPosts } from './pages/admin/AdminRequirementPosts';
import { AdminDisplayGallery } from './pages/admin/AdminDisplayGallery';
import { AdminInquiries } from './pages/admin/AdminInquiries';

// Scroll to top on route change (unless navigating to a hash anchor)
const ScrollToTopOnNavigate: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
};

// Public layout wrapper preserving the existing aesthetic and design
const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface antialiased">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1 w-full">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTopOnNavigate />
        <Routes>
          {/* Admin Login Route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Protected Admin Portal Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="applications" element={<AdminApplications />} />
            <Route path="applications/:id" element={<AdminApplications />} />
            <Route path="inquiries" element={<AdminInquiries />} />
            <Route path="recruitment" element={<Navigate to="/admin/requirement-posts" replace />} />
            <Route path="recruited" element={<AdminRecruited />} />
            <Route path="requirement-posts" element={<AdminRequirementPosts />} />
            <Route path="display-gallery" element={<AdminDisplayGallery />} />
            <Route path="invitations" element={<Navigate to="/admin/recruited" replace />} />
          </Route>

          {/* Public Candidate Availability RSVP Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/requirement/respond" element={<RequirementResponse />} />
            <Route path="/availability/respond" element={<AvailabilityResponse />} />
            <Route path="/availability" element={<AvailabilityResponse />} />
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/training" element={<Training />} />
            <Route path="/placement" element={<Placement />} />
            <Route path="/trainer" element={<Trainer />} />
            <Route path="/application" element={<Application />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
      </LazyMotion>
    </MotionConfig>
  );
};

export default App;
