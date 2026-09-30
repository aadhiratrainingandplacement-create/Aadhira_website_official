import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import logoImg from '../../assets/logo.png';
import { Button } from '../../components/Button';

export const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/admin/dashboard';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-subtle text-on-surface flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle organic radial glows matching Hero section */}
      <div className="absolute -top-32 left-1/4 w-[600px] h-[400px] bg-brand-leaf/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 right-1/4 w-[600px] h-[400px] bg-brand-forest/5 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="text-center mb-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-forest hover:text-brand-dark mb-6 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Public Website</span>
          </Link>

          {/* Official Aadhira Logo */}
          <div className="flex justify-center mb-3">
            <img
              src={logoImg}
              alt="Aadhira Foundations"
              className="h-16 w-16 rounded-full object-contain bg-white p-0.5 shadow-subtle border border-border-neutral"
            />
          </div>

          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-on-surface tracking-tight">
            Admin Portal
          </h2>
          <p className="mt-1 text-sm text-muted-text">
            Sign in to manage applications and enquiries.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white py-8 px-6 sm:px-10 shadow-card rounded-2xl border border-border-neutral">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1.5">
                Admin Email
              </label>
              <div className="relative rounded-lg">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-text">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aadhira.org"
                  className="block w-full pl-10 pr-4 py-2.5 bg-surface-subtle border border-border-neutral rounded-lg text-sm text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-text mb-1.5">
                Password
              </label>
              <div className="relative rounded-lg">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-text">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full pl-10 pr-4 py-2.5 bg-surface-subtle border border-border-neutral rounded-lg text-sm text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:bg-white focus:border-brand-forest focus:ring-1 focus:ring-brand-forest transition-all font-medium"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={loading}
                className="w-full"
              >
                Sign In
              </Button>
            </div>
          </form>

          {/* Institutional Footer */}
          <div className="mt-8 pt-5 border-t border-border-subtle text-center">
            <p className="text-xs font-bold text-on-surface">
              Aadhira Foundations
            </p>
            <p className="text-[11px] text-muted-text mt-0.5">
              Training + Skill Development + Placement Assistance
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
