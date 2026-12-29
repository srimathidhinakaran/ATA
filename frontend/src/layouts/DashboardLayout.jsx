import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Car,
  Users,
  MapPin,
  ClipboardList,
  BarChart3,
  Search,
  Ticket,
  UserCircle,
  LogOut,
  Menu,
  X,
  Shield,
  Home,
} from 'lucide-react';
import Logo from '../components/ui/Logo';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/reservations', label: 'Reservations & Dispatch', icon: ClipboardList },
  { to: '/admin/vehicles', label: 'Vehicles Fleet', icon: Car },
  { to: '/admin/drivers', label: 'Drivers Roster', icon: Shield },
  { to: '/admin/routes', label: 'Intercity Routes', icon: MapPin },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reports', label: 'Reports & Fare Settings', icon: BarChart3 },
];

const CUSTOMER_NAV = [
  { to: '/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/customer/search', label: 'Search & Book Cab', icon: Search },
  { to: '/customer/bookings', label: 'My Bookings', icon: Ticket },
  { to: '/customer/profile', label: 'My Profile & Security', icon: UserCircle },
];

const DashboardLayout = ({ role }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = role === 'A' ? ADMIN_NAV : CUSTOMER_NAV;

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out securely.');
    navigate('/login');
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link to={role === 'A' ? '/admin' : '/customer'} onClick={() => setSidebarOpen(false)}>
          <Logo light />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role indicator */}
      <div className="mx-4 mt-4 rounded-xl bg-white/5 px-3.5 py-2.5 ring-1 ring-white/10">
        <p className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
          {role === 'A' ? 'Administrator Portal' : 'Customer Portal'}
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">
          {user?.fullName || user?.firstName || user?.userId}
        </p>
        <p className="text-[11px] text-slate-400">ID: {user?.userId}</p>
      </div>

      <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-md shadow-teal-950/30'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <Home className="h-[18px] w-[18px]" />
          Public Home
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f6f9]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-2xl">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                XYZ Travels Ltd.
              </p>
              <p className="text-xs text-slate-500">
                {role === 'A' ? 'Fleet Operations & Revenue Control' : 'One-Way Daily Cab Reservation Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-navy-900 leading-tight">
                {user?.fullName || user?.userId}
              </p>
              <p className="text-[11px] text-slate-500">{user?.emailId || user?.userId}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-navy-800 to-teal-600 text-xs font-bold text-white shadow-xs">
              {(user?.firstName?.[0] || user?.userId?.[0] || 'U').toUpperCase()}
              {(user?.lastName?.[0] || '').toUpperCase()}
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
