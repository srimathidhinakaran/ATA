import React, { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Phone, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import api from '../services/api';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

const PublicLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [agency, setAgency] = useState(null);
  const { isAuthenticated, isAdmin, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/admin/public-settings')
      .then((res) => {
        if (res.data?.data) setAgency(res.data.data);
      })
      .catch(() => {});
  }, []);

  const dashboardHref = isAdmin ? '/admin' : '/customer';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="/#fleet" className="transition hover:text-teal-600">Fleet</a>
            <a href="/#routes" className="transition hover:text-teal-600">Routes</a>
            <a href="/#how-it-works" className="transition hover:text-teal-600">How It Works</a>
            <a href="/#fares" className="transition hover:text-teal-600">Fares</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Button variant="navy" onClick={() => navigate(dashboardHref)}>
                Go to {isAdmin ? 'Admin' : user?.firstName}'s Panel
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Sign In
                </Button>
                <Button variant="primary" onClick={() => navigate('/register')}>
                  Register Now
                </Button>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden cursor-pointer"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              <a href="/#fleet" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">Fleet</a>
              <a href="/#routes" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">Routes</a>
              <a href="/#how-it-works" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">How It Works</a>
              <a href="/#fares" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">Fares</a>
            </div>
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
              {isAuthenticated ? (
                <Button variant="navy" onClick={() => { setMenuOpen(false); navigate(dashboardHref); }}>
                  Open Dashboard
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => { setMenuOpen(false); navigate('/login'); }}>
                    Sign In
                  </Button>
                  <Button variant="primary" onClick={() => { setMenuOpen(false); navigate('/register'); }}>
                    Register Now
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Logo light size="lg" />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
                XYZ Travels Ltd. — Enterprise Automation of Travel Agency (ATA) platform delivering reliable one-way daily intercity cab bookings with transparent per-kilometre pricing and instant PDF e-tickets.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1.5 text-xs font-medium text-teal-400 ring-1 ring-teal-500/20">
                <ShieldCheck className="h-4 w-4" />
                Verified Chauffeurs • Instant Confirmation
              </div>
            </div>
            <div>
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/login" className="hover:text-teal-400">Customer / Admin Login</Link></li>
                <li><Link to="/register" className="hover:text-teal-400">Create Customer Account</Link></li>
                <li><a href="/#fleet" className="hover:text-teal-400">Explore AC & Non-AC Fleet</a></li>
                <li><a href="/#routes" className="hover:text-teal-400">Popular Intercity Routes</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Contact Support</h4>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-teal-400" />
                  {agency?.supportPhone || 'Support phone unavailable'}
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-teal-400" />
                  {agency?.supportEmail || 'Support email unavailable'}
                </li>
                <li className="text-xs text-slate-500 pt-1">
                  {agency?.companyName || 'XYZ Travels Ltd.'}
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} XYZ Travels Ltd. All rights reserved.</p>
            <p>Automation of Travel Agency (ATA-01) • Full-Stack Web Application</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
