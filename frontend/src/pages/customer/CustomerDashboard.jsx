import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  Search,
  CheckCircle2,
  Clock,
  IndianRupee,
  ArrowRight,
  Calendar,
  MapPin,
  FileDown,
  CreditCard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/bookings/my')
      .then((res) => setBookings(res.data.data || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading your travel dashboard..." />;

  const upcoming = bookings.filter((b) =>
    ['Confirmed', 'Driver Allotted'].includes(b.bookingStatus)
  );
  const completed = bookings.filter((b) => b.bookingStatus === 'Completed');
  const pendingPay = bookings.filter((b) => b.bookingStatus === 'Pending Payment');
  const totalSpent = bookings
    .filter((b) => ['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus))
    .reduce((sum, b) => sum + (b.totalFare || 0), 0);

  const handleDownloadTicket = async (reservationId) => {
    try {
      const res = await api.get(`/bookings/${reservationId}/ticket`);
      downloadBookingETicket(res.data.data);
      toast.success(`E-ticket downloaded for ${reservationId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-teal-800 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
              Customer Workspace • {user?.userId}
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
              Hello, {user?.firstName}! Ready for your next ride?
            </h1>
            <p className="mt-1 text-sm text-slate-200/90">
              Search available AC & Non-AC cabs, track driver allotments, and download PDF e-tickets instantly.
            </p>
          </div>
          <Button
            size="lg"
            className="bg-white text-navy-900 hover:bg-teal-50 shrink-0"
            onClick={() => navigate('/customer/search')}
          >
            <Search className="h-4 w-4 text-teal-600" />
            Book a Cab Now
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          subtitle={`${completed.length} completed journeys`}
          icon={Ticket}
          accent="navy"
        />
        <StatCard
          title="Upcoming Trips"
          value={upcoming.length}
          subtitle="Confirmed & driver allotted"
          icon={Calendar}
          accent="teal"
        />
        <StatCard
          title="Pending Payment"
          value={pendingPay.length}
          subtitle={pendingPay.length > 0 ? 'Complete payment to confirm' : 'All caught up'}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Total Travel Spend"
          value={formatCurrency(totalSpent)}
          subtitle="Paid confirmed bookings"
          icon={IndianRupee}
          accent="emerald"
        />
      </div>

      {/* Pending Payment Alert */}
      {pendingPay.length > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">
                You have {pendingPay.length} booking(s) awaiting payment confirmation
              </p>
              <p className="text-xs text-amber-700">
                Reservations are only confirmed after successful payment.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="navy"
            onClick={() => navigate(`/customer/payment/${pendingPay[0].reservationId}`)}
          >
            Pay Now ({pendingPay[0].reservationId})
          </Button>
        </div>
      )}

      {/* Recent Bookings */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">Recent Reservations</h2>
            <p className="text-xs text-slate-500">Your latest cab bookings and ticket status</p>
          </div>
          <Link
            to="/customer/bookings"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={MapPin}
              title="No bookings yet"
              description="Search an intercity route and reserve your first cab in under two minutes."
              action={
                <Button onClick={() => navigate('/customer/search')}>
                  Search Available Vehicles
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Res ID</th>
                  <th className="px-6 py-3">Route</th>
                  <th className="px-6 py-3">Journey Date</th>
                  <th className="px-6 py-3">Vehicle</th>
                  <th className="px-6 py-3">Fare</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.slice(0, 6).map((b) => (
                  <tr key={b.reservationId} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-3.5 font-mono text-xs font-bold text-navy-900">
                      <Link to={`/customer/bookings/${b.reservationId}`} className="hover:text-teal-600 hover:underline">
                        {b.reservationId}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                      {b.routeSnapshot?.source} <span className="text-teal-600">→</span> {b.routeSnapshot?.destination}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatDate(b.journeyDateStr)}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 whitespace-nowrap">
                      {b.vehicleSnapshot?.name} <span className="text-xs text-slate-400">({b.vehicleSnapshot?.type})</span>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-navy-900 whitespace-nowrap">
                      {formatCurrency(b.totalFare)}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={b.bookingStatus}>{b.bookingStatus}</Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      {b.bookingStatus === 'Pending Payment' ? (
                        <Button
                          size="sm"
                          onClick={() => navigate(`/customer/payment/${b.reservationId}`)}
                        >
                          Pay Now
                        </Button>
                      ) : ['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus) ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadTicket(b.reservationId)}
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          Ticket
                        </Button>
                      ) : (
                        <Link
                          to={`/customer/bookings/${b.reservationId}`}
                          className="text-xs font-semibold text-slate-500 hover:text-navy-900"
                        >
                          Details
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Info Footer */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-surface p-5 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-navy-900">One-Way Daily Cabs</p>
            <p className="text-xs text-slate-500 mt-0.5">No return-trip fees. Pay strictly for distance × vehicle fare/km.</p>
          </div>
        </div>
        <div className="card-surface p-5 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-navy-900">Admin-Allotted Chauffeurs</p>
            <p className="text-xs text-slate-500 mt-0.5">Our dispatch team assigns an available, conflict-free driver to every confirmed booking.</p>
          </div>
        </div>
        <div className="card-surface p-5 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-navy-900">Flexible Pre-Trip Cancellation</p>
            <p className="text-xs text-slate-500 mt-0.5">Cancel eligible bookings before the journey date begins for automatic refund.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
