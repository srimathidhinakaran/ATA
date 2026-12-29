import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  IndianRupee,
  ClipboardList,
  Car,
  Users,
  Shield,
  MapPin,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PIE_COLORS = ['#0d9488', '#0b1f3a', '#3b82f6', '#f59e0b', '#ef4444'];

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <PageLoader label="Loading executive analytics..." />;

  const { kpis, charts, recentBookings } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
            Executive Overview
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Travel Agency Operations Dashboard
          </h1>
        </div>
        <Link
          to="/admin/reports"
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800"
        >
          Revenue Reports & Fare Settings <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Pending Driver Allotment Alert */}
      {kpis.pendingAllotments > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">
                {kpis.pendingAllotments} confirmed booking(s) need driver allotment
              </p>
              <p className="text-xs text-amber-700">
                Assign available conflict-free drivers from the Reservations & Dispatch screen.
              </p>
            </div>
          </div>
          <Link
            to="/admin/reservations?status=Confirmed"
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Allot Drivers Now
          </Link>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Gross Revenue"
          value={formatCurrency(kpis.totalRevenue)}
          subtitle={`Refunds issued: ${formatCurrency(kpis.totalRefunds)}`}
          icon={IndianRupee}
          accent="teal"
        />
        <StatCard
          title="Total Reservations"
          value={kpis.totalBookings}
          subtitle={`${kpis.confirmedBookings} confirmed/done • ${kpis.cancelledBookings} cancelled`}
          icon={ClipboardList}
          accent="navy"
        />
        <StatCard
          title="Fleet Availability"
          value={`${kpis.availableVehicles} / ${kpis.totalVehicles}`}
          subtitle={`${kpis.availableDrivers} / ${kpis.totalDrivers} drivers available`}
          icon={Car}
          accent="sky"
        />
        <StatCard
          title="Registered Customers"
          value={kpis.totalCustomers}
          subtitle={`${kpis.totalRoutes} active intercity routes`}
          icon={Users}
          accent="indigo"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Monthly Revenue Trend</h2>
              <p className="text-xs text-slate-500">Confirmed, driver-allotted & completed trip revenue (INR)</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrend} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#0d9488" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-navy-900">Booking Status Mix</h2>
          <p className="text-xs text-slate-500 mb-3">Distribution across all reservations</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {charts.statusDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-navy-900">Top Routes by Revenue</h2>
          <p className="text-xs text-slate-500 mb-4">Highest-earning one-way intercity corridors</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.topRoutes} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="route" width={135} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip formatter={(v) => [formatCurrency(v), 'Revenue']} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="revenue" fill="#0b1f3a" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-navy-900">AC vs Non-AC Performance</h2>
            <p className="text-xs text-slate-500 mb-4">Revenue and trip volume by cabin type</p>
            <div className="space-y-4">
              {charts.vehicleTypeBreakdown.map((item) => (
                <div key={item.name} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <Badge variant={item.name}>{item.name} Cabs</Badge>
                    <span className="font-display text-lg font-extrabold text-navy-900">
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.bookings} confirmed / completed trip(s)
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs">
            <Link to="/admin/drivers" className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2.5 font-semibold text-teal-800 hover:bg-teal-100">
              <Shield className="h-4 w-4 text-teal-600" /> Manage Drivers
            </Link>
            <Link to="/admin/routes" className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 font-semibold text-navy-900 hover:bg-slate-200">
              <MapPin className="h-4 w-4 text-navy-700" /> Manage Routes
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Reservations Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Recent Reservations</h2>
          <Link to="/admin/reservations" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline">
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Res ID</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Route</th>
                <th className="px-6 py-3">Journey Date</th>
                <th className="px-6 py-3">Vehicle</th>
                <th className="px-6 py-3">Driver</th>
                <th className="px-6 py-3">Fare</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <tr key={b.reservationId} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-mono text-xs font-bold text-navy-900">{b.reservationId}</td>
                  <td className="px-6 py-3 text-slate-800 whitespace-nowrap">{b.customerSnapshot?.name || b.userId}</td>
                  <td className="px-6 py-3 text-slate-700 whitespace-nowrap">
                    {b.routeSnapshot?.source} → {b.routeSnapshot?.destination}
                  </td>
                  <td className="px-6 py-3 text-slate-600 whitespace-nowrap">{formatDate(b.journeyDateStr)}</td>
                  <td className="px-6 py-3 text-slate-600 whitespace-nowrap">{b.vehicleSnapshot?.name}</td>
                  <td className="px-6 py-3 text-xs whitespace-nowrap">
                    {b.driverId ? (
                      <span className="font-semibold text-teal-700">{b.driverSnapshot?.name}</span>
                    ) : (
                      <span className="text-amber-600 font-medium">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-3 font-semibold text-navy-900 whitespace-nowrap">{formatCurrency(b.totalFare)}</td>
                  <td className="px-6 py-3"><Badge variant={b.bookingStatus}>{b.bookingStatus}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
