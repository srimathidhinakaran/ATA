import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Ticket, FileDown, XCircle, CreditCard, Eye, Search } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const TABS = ['All', 'Confirmed', 'Driver Allotted', 'Pending Payment', 'Completed', 'Cancelled'];

const MyBookingsPage = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const qs = activeTab !== 'All' ? `?status=${encodeURIComponent(activeTab)}` : '';
      const res = await api.get(`/bookings/my${qs}`);
      setBookings(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleDownloadTicket = async (reservationId) => {
    try {
      const res = await api.get(`/bookings/${reservationId}/ticket`);
      downloadBookingETicket(res.data.data);
      toast.success(`Downloaded PDF E-Ticket (${reservationId})`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.post(`/bookings/${cancelTarget.reservationId}/cancel`, {
        reason: cancelReason.trim() || 'Cancelled by Customer',
      });
      toast.success(res.data.message);
      setCancelTarget(null);
      setCancelReason('');
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">My Bookings & E-Tickets</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track reservations, complete pending payments, cancel eligible future trips, and download PDF e-tickets.
          </p>
        </div>
        <Button onClick={() => navigate('/customer/search')}>
          <Search className="h-4 w-4" />
          New Booking
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === tab
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Fetching your booking history..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No bookings found"
          description={activeTab === 'All' ? "You haven't made any reservations yet." : `No bookings with status "${activeTab}".`}
          action={
            <Button onClick={() => navigate('/customer/search')}>
              Search Available Vehicles
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.reservationId} className="card-surface p-5 transition hover:border-teal-300">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-navy-900">
                      {b.reservationId}
                    </span>
                    <Badge variant={b.bookingStatus}>{b.bookingStatus}</Badge>
                    <Badge variant={b.paymentStatus}>{b.paymentStatus}</Badge>
                  </div>

                  <p className="text-base font-bold text-navy-900">
                    {b.routeSnapshot?.source} <span className="text-teal-600">→</span> {b.routeSnapshot?.destination}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      ({b.distanceSnapshot} km • {b.noOfPassengers} pax)
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                    <span><strong>Journey Date:</strong> {formatDate(b.journeyDateStr)}</span>
                    <span><strong>Vehicle:</strong> {b.vehicleSnapshot?.name} ({b.vehicleSnapshot?.type})</span>
                    <span>
                      <strong>Driver:</strong>{' '}
                      {b.driverId ? `${b.driverSnapshot?.name} (${b.driverSnapshot?.mobileNo})` : 'Pending Allotment'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="font-display text-xl font-extrabold text-navy-900">
                      {formatCurrency(b.totalFare)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {b.distanceSnapshot} km × ₹{b.farePerKmSnapshot}/km
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/customer/bookings/${b.reservationId}`}>
                      <Button size="sm" variant="ghost">
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </Link>

                    {b.bookingStatus === 'Pending Payment' && (
                      <Button
                        size="sm"
                        onClick={() => navigate(`/customer/payment/${b.reservationId}`)}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay Now
                      </Button>
                    )}

                    {['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadTicket(b.reservationId)}
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        E-Ticket PDF
                      </Button>
                    )}

                    {b.canCancel && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setCancelTarget(b)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => { setCancelTarget(null); setCancelReason(''); }}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title={`Cancel Reservation ${cancelTarget?.reservationId}`}
        confirmText="Confirm Cancellation"
        message={
          cancelTarget?.paymentStatus === 'Paid'
            ? `Are you sure you want to cancel your trip from ${cancelTarget?.routeSnapshot?.source} to ${cancelTarget?.routeSnapshot?.destination} on ${formatDate(cancelTarget?.journeyDateStr)}? Your payment of ${formatCurrency(cancelTarget?.totalFare)} will be refunded and the vehicle released.`
            : 'Are you sure you want to cancel this pending reservation?'
        }
      >
        <label className="input-label">Reason (Optional)</label>
        <input
          type="text"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="e.g. Plan changed"
          className="input-field"
        />
      </ConfirmDialog>
    </div>
  );
};

export default MyBookingsPage;
