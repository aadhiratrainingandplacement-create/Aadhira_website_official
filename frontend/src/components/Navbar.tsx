import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import logoImg from '../assets/logo.png';
import { NAV_ITEMS } from '../data/siteData';
import { scrollToSection } from '../utils/scroll';

export const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement>(null);
  const [hasMeasured, setHasMeasured] = useState(false);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const updateIndicator = useCallback(() => {
    if (!navRef.current) return;
    const activeEl = navRef.current.querySelector<HTMLAnchorElement>('[data-active="true"]');
    if (activeEl) {
      const navRect = navRef.current.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setIndicatorStyle({
        left: activeRect.left - navRect.left,
        width: activeRect.width,
        opacity: 1,
      });
      setHasMeasured(true);
    } else {
      setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    updateIndicator();

    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        updateIndicator();
      });
    }

    let resizeObserver: ResizeObserver | null = null;
    if (navRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateIndicator();
      });
      resizeObserver.observe(navRef.current);
    }

    window.addEventListener('resize', updateIndicator);

    return () => {
      window.removeEventListener('resize', updateIndicator);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [location.pathname, updateIndicator]);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: { href: string; path?: string }
  ) => {
    if (item.path) {
      e.preventDefault();
      if (item.path !== location.pathname) {
        navigate(item.path);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      setIsOpen(false);
      return;
    }

    if (item.href.startsWith('/#')) {
      const targetHash = item.href.replace('/#', '#');
      if (location.pathname === '/') {
        e.preventDefault();
        scrollToSection(targetHash);
        setIsOpen(false);
      } else {
        e.preventDefault();
        navigate('/');
        setTimeout(() => {
          scrollToSection(targetHash);
        }, 150);
        setIsOpen(false);
      }
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 border-b ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-border-neutral'
          : 'bg-white/95 backdrop-blur-md border-border-subtle'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Official Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-3 group focus:outline-none"
          aria-label="Aadhira Training and Placement Home"
        >
          <img
            src={logoImg}
            alt="Aadhira Logo"
            className="h-12 w-12 rounded-full object-contain shadow-sm border border-border-neutral"
          />
          <div className="flex flex-col">
            <span className="font-brand font-bold text-xl leading-tight tracking-[0.12em] text-brand-dark group-hover:text-brand-forest transition-colors">
              AADHIRA
            </span>
            <span className="text-[10px] font-bold tracking-widest text-brand-leaf uppercase">
              TRAINING &amp; PLACEMENT
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav ref={navRef} className="relative hidden lg:flex items-center gap-8 text-[14px] font-semibold text-on-surface-variant py-2">
          {NAV_ITEMS.map((item) => {
            const isCurrentPage =
              item.path && location.pathname === item.path && item.path !== '/';
            const isHome = item.path === '/' && location.pathname === '/';
            const isActive = isCurrentPage || isHome;

            return (
              <a
                key={item.label}
                href={item.path || item.href}
                onClick={(e) => handleNavClick(e, item)}
                data-active={isActive ? 'true' : 'false'}
                className={`relative z-10 transition-colors py-1 ${
                  isActive
                    ? 'text-brand-forest font-bold'
                    : 'hover:text-brand-forest text-on-surface-variant'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <span
            aria-hidden="true"
            className={`absolute bottom-0 h-0.5 bg-brand-forest rounded-full pointer-events-none motion-reduce:transition-none ${
              hasMeasured ? 'transition-all duration-300 ease-out' : 'transition-none'
            }`}
            style={{
              left: `${indicatorStyle.left}px`,
              width: `${indicatorStyle.width}px`,
              opacity: indicatorStyle.opacity,
            }}
          />
        </nav>

        {/* Action Button & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            to="/application"
            className="hidden sm:inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-brand-dark hover:bg-brand-darker text-white text-sm font-semibold tracking-wide transition-all shadow-sm hover:shadow-md"
          >
            Apply Now
          </Link>

          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:text-brand-dark hover:bg-surface-card focus:outline-none"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isOpen && (
          <m.div
            key="mobile-nav-drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden bg-white border-b border-border-neutral shadow-lg px-6 py-5 space-y-3"
          >
            <div className="flex flex-col space-y-2 text-sm font-semibold">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.path || item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className="py-2.5 px-3 rounded-lg hover:bg-surface-leaf text-on-surface-variant hover:text-brand-forest transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="pt-3 border-t border-border-neutral">
              <Link
                to="/application"
                onClick={() => setIsOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-brand-dark text-white text-sm font-semibold shadow-sm"
              >
                Apply Now
              </Link>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
};
