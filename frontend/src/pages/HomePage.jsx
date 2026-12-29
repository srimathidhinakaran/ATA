import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Users,
  Search,
  ShieldCheck,
  FileDown,
  Snowflake,
  Wind,
  ArrowRight,
  Clock,
  CreditCard,
  CarFront,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import api from '../services/api';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { formatCurrency, getTodayStr, getTomorrowStr } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const [citiesData, setCitiesData] = useState({ sources: [], destinationMap: {} });
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [settings, setSettings] = useState({ acFarePerKm: 18, nonAcFarePerKm: 12 });
  const [loading, setLoading] = useState(true);

  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [journeyDate, setJourneyDate] = useState(getTomorrowStr());
  const [passengers, setPassengers] = useState(2);

  useEffect(() => {
    Promise.allSettled([
      api.get('/routes/cities'),
      api.get('/vehicles?status=Available'),
      api.get('/routes?activeOnly=true'),
      api.get('/admin/public-settings'),
    ])
      .then(([citiesRes, vehRes, routesRes, settingsRes]) => {
        if (citiesRes.status === 'fulfilled') {
          const d = citiesRes.value.data;
          setCitiesData(d);
          if (d.sources?.length) {
            const first = d.sources[0];
            setSource(first);
            setDestination(d.destinationMap[first]?.[0]?.destination || '');
          }
        }
        if (vehRes.status === 'fulfilled') setVehicles(vehRes.value.data.data || []);
        if (routesRes.status === 'fulfilled') setRoutes(routesRes.value.data.data || []);
        if (settingsRes.status === 'fulfilled' && settingsRes.value.data?.data) {
          setSettings(settingsRes.value.data.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const destOptions = citiesData.destinationMap?.[source] || [];

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      source,
      destination,
      journeyDate,
      noOfPassengers: String(passengers),
    }).toString();
    if (isAuthenticated && !isAdmin) {
      navigate(`/customer/search?${qs}`);
    } else if (isAuthenticated && isAdmin) {
      navigate('/admin/reservations');
    } else {
      navigate(`/login?next=${encodeURIComponent(`/customer/search?${qs}`)}`);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300 ring-1 ring-white/15 backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4" />
                One-Way Daily Intercity Cabs • Zero Hidden Fees
              </div>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[54px]">
                Seamless Intercity Travel,{' '}
                <span className="bg-gradient-to-r from-teal-300 to-teal-500 bg-clip-text text-transparent">
                  Automated End-to-End.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Reserve AC or Non-AC cabs across major cities with real-time vehicle availability, transparent distance-based fares, verified chauffeurs, and instant PDF e-tickets.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  size="lg"
                  variant="primary"
                  onClick={() => navigate(isAuthenticated ? (isAdmin ? '/admin' : '/customer/search') : '/register')}
                >
                  {isAuthenticated ? (isAdmin ? 'Open Admin Console' : 'Book a Cab Now') : 'Create Free Account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                  onClick={() => navigate('/login')}
                >
                  Sign In to Portal
                </Button>
              </div>

              <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6">
                <div>
                  <p className="font-display text-2xl font-extrabold text-teal-400">
                    {loading ? '—' : routes.length}
                  </p>
                  <p className="text-xs text-slate-400">Active Corridors</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-teal-400">
                    {loading ? '—' : vehicles.length}
                  </p>
                  <p className="text-xs text-slate-400">Available Cabs</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-teal-400">100%</p>
                  <p className="text-xs text-slate-400">PDF E-Tickets</p>
                </div>
              </div>
            </div>

            {/* Quick Search Card */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleQuickSearch}
                className="rounded-3xl border border-white/15 bg-white p-6 text-slate-900 shadow-2xl shadow-navy-950/40 sm:p-7"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-navy-900">Find an Available Cab</h2>
                    <p className="text-xs text-slate-500">One-way daily booking • Live fleet check</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <Navigation className="h-5 w-5" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="input-label">Source City</label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-teal-600" />
                      <select
                        value={source}
                        onChange={(e) => {
                          const s = e.target.value;
                          setSource(s);
                          setDestination(citiesData.destinationMap?.[s]?.[0]?.destination || '');
                        }}
                        required
                        className="input-field pl-9"
                      >
                        <option value="">Select Origin</option>
                        {citiesData.sources.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="input-label">Destination City</label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-navy-700" />
                      <select
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        required
                        className="input-field pl-9"
                      >
                        <option value="">Select Destination</option>
                        {destOptions.map((d) => (
                          <option key={d.routeId} value={d.destination}>
                            {d.destination} ({d.distance} km • {d.travelDuration} hrs)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="input-label">Journey Date</label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="date"
                          min={getTodayStr()}
                          value={journeyDate}
                          onChange={(e) => setJourneyDate(e.target.value)}
                          required
                          className="input-field pl-9"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="input-label">Passengers</label>
                      <div className="relative">
                        <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={passengers}
                          onChange={(e) => setPassengers(Number(e.target.value) || 1)}
                          required
                          className="input-field pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <Button type="submit" size="lg" className="w-full mt-2">
                    <Search className="h-4 w-4" />
                    Search Available Vehicles
                  </Button>
                </div>

                <p className="mt-4 text-center text-[11px] text-slate-500">
                  Total Fare = Route Distance (km) × Vehicle Fare Per km
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Fare Transparency Strip */}
      <section id="fares" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Transparent Pricing</p>
          <h2 className="mt-2 text-3xl font-extrabold text-navy-900">AC vs Non-AC Daily Cab Rates</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Admin-configured standard rates per kilometre. Exact total fare is calculated automatically from the route distance before payment.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="card-surface relative overflow-hidden p-7 border-teal-200">
            <div className="flex items-start justify-between">
              <div>
                <Badge variant="AC">Air-Conditioned Fleet</Badge>
                <h3 className="mt-3 text-xl font-extrabold text-navy-900">AC Cab Standard</h3>
                <p className="mt-1 text-sm text-slate-500">Climate-controlled sedans, SUVs, MPVs & travellers.</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Snowflake className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-extrabold text-navy-900">
                {formatCurrency(settings.acFarePerKm)}
              </span>
              <span className="text-sm font-medium text-slate-500">/ km baseline</span>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Dedicated climate control & rear AC vents</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Verified intercity chauffeur allotted by Admin</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Instant PDF e-ticket after payment</li>
            </ul>
          </div>

          <div className="card-surface p-7">
            <div className="flex items-start justify-between">
              <div>
                <Badge variant="Non-AC">Value Fleet</Badge>
                <h3 className="mt-3 text-xl font-extrabold text-navy-900">Non-AC Cab Economy</h3>
                <p className="mt-1 text-sm text-slate-500">Dependable, budget-friendly hatchbacks & sedans.</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-navy-800">
                <Wind className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-extrabold text-navy-900">
                {formatCurrency(settings.nonAcFarePerKm)}
              </span>
              <span className="text-sm font-medium text-slate-500">/ km baseline</span>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Lowest per-kilometre intercity fare</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Well-maintained, GPS-tracked cabs</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-600" /> Free cancellation before journey date begins</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Fleet Showcase */}
      <section id="fleet" className="bg-white py-16 border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Our Fleet</p>
              <h2 className="mt-1.5 text-3xl font-extrabold text-navy-900">Available Vehicles</h2>
            </div>
            <Button variant="outline" onClick={() => navigate(isAuthenticated && !isAdmin ? '/customer/search' : '/login')}>
              Search Live Availability
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {loading ? (
            <div className="mt-8">
              <CardGridSkeleton count={3} />
            </div>
          ) : vehicles.length === 0 ? (
            <p className="mt-8 text-sm text-slate-500">
              No vehicles are currently available in the database.
            </p>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.slice(0, 6).map((v) => (
                <div key={v.vehicleId} className="card-surface p-5 flex flex-col justify-between transition hover:border-teal-300 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                        <CarFront className="h-5 w-5" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={v.type}>{v.type}</Badge>
                        <Badge variant="Available">{v.category}</Badge>
                      </div>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-navy-900">{v.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{v.description || `${v.fuelType} • Model ${v.modelYear}`}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-teal-600" />
                        {v.seatingCapacity} Seats
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>{v.fuelType}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-lg font-extrabold text-navy-900">₹{v.farePerKm}</span>
                      <span className="text-xs text-slate-500">/km</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Routes */}
      <section id="routes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Intercity Network</p>
          <h2 className="mt-1.5 text-3xl font-extrabold text-navy-900">Popular One-Way Routes</h2>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {routes.slice(0, 8).map((r) => (
            <button
              key={r.routeId}
              type="button"
              onClick={() => {
                const qs = new URLSearchParams({
                  source: r.source,
                  destination: r.destination,
                  journeyDate: getTomorrowStr(),
                  noOfPassengers: '2',
                }).toString();
                navigate(
                  isAuthenticated && !isAdmin
                    ? `/customer/search?${qs}`
                    : `/login?next=${encodeURIComponent(`/customer/search?${qs}`)}`
                );
              }}
              className="card-surface p-4 text-left transition hover:border-teal-400 hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono font-semibold text-teal-600">{r.routeId}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {r.travelDuration} hrs
                </span>
              </div>
              <p className="mt-2.5 text-sm font-bold text-navy-900">
                {r.source} <span className="text-teal-600">→</span> {r.destination}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {r.distance} km • From <strong className="text-navy-900">{formatCurrency(r.distance * (settings.nonAcFarePerKm || 12))}</strong>
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-navy-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-400">Simple Workflow</p>
            <h2 className="mt-2 text-3xl font-extrabold">Book Your Ride in 3 Steps</h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: Search,
                title: 'Search Route & Date',
                desc: 'Pick your source, destination, journey date, and passengers. Only available cabs matching your seat count appear.',
              },
              {
                step: '02',
                icon: CreditCard,
                title: 'Pay Securely via Razorpay',
                desc: 'Review the exact distance × fare/km price and complete payment via Razorpay Checkout (UPI, Cards, NetBanking).',
              },
              {
                step: '03',
                icon: FileDown,
                title: 'Download PDF E-Ticket',
                desc: 'Booking confirms instantly upon payment. Our Admin assigns a verified driver and your PDF e-ticket is ready anytime.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-3xl font-extrabold text-white/15">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
