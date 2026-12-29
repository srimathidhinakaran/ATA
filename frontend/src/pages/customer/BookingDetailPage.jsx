import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, FileDown, CreditCard, XCircle, CarFront, User, Receipt } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const BookingDetailPage = () => {
  const { reservationId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/bookings/${reservationId}`);
      setBooking(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
      navigate('/customer/bookings');
    } finally {
      setLoading(false);
    }
  }, [reservationId, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownloadTicket = async () => {
    try {
      const res = await api.get(`/bookings/${reservationId}/ticket`);
      downloadBookingETicket(res.data.data);
      toast.success('PDF E-Ticket downloaded!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await api.post(`/bookings/${reservationId}/cancel`, {
        reason: 'Cancelled by Customer from booking details',
      });
      toast.success(res.data.message);
      setShowCancel(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading || !booking) return <PageLoader label="Loading reservation details..." />;

  const steps = ['Pending Payment', 'Confirmed', 'Driver Allotted', 'Completed'];
  const currentIdx = booking.bookingStatus === 'Cancelled' ? -1 : steps.indexOf(booking.bookingStatus);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-navy-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Header */}
      <div className="card-surface overflow-hidden">
        <div className="bg-navy-900 px-6 py-5 text-white flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-teal-400">{booking.reservationId}</span>
              <Badge variant={booking.bookingStatus}>{booking.bookingStatus}</Badge>
              <Badge variant={booking.paymentStatus}>{booking.paymentStatus}</Badge>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">
              {booking.routeSnapshot?.source} <span className="text-teal-400">→</span> {booking.routeSnapshot?.destination}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Journey Date: {formatDate(booking.journeyDateStr)} • Booked on {formatDateTime(booking.bookingDate)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {booking.bookingStatus === 'Pending Payment' && (
              <Button onClick={() => navigate(`/customer/payment/${booking.reservationId}`)}>
                <CreditCard className="h-4 w-4" /> Pay Now
              </Button>
            )}
            {['Confirmed', 'Driver Allotted', 'Completed'].includes(booking.bookingStatus) && (
              <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20" onClick={handleDownloadTicket}>
                <FileDown className="h-4 w-4" /> Download E-Ticket
              </Button>
            )}
            {booking.canCancel && (
              <Button variant="danger" onClick={() => setShowCancel(true)}>
                <XCircle className="h-4 w-4" /> Cancel Trip
              </Button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {booking.bookingStatus !== 'Cancelled' ? (
          <div className="grid grid-cols-4 border-b border-slate-100 bg-slate-50 px-6 py-4 text-center">
            {steps.map((s, i) => (
              <div key={s} className="space-y-1">
                <div className={`mx-auto h-2 w-full max-w-[100px] rounded-full ${i <= currentIdx ? 'bg-teal-600' : 'bg-slate-200'}`} />
                <p className={`text-[11px] font-semibold ${i <= currentIdx ? 'text-navy-900' : 'text-slate-400'}`}>{s}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-rose-50 px-6 py-3 text-xs font-medium text-rose-700 border-b border-rose-100">
            Cancelled on {formatDateTime(booking.cancelledAt)} — {booking.cancellationReason}
            {booking.refundAmount > 0 && ` • Refunded: ${formatCurrency(booking.refundAmount)}`}
          </div>
        )}

        <div className="grid gap-6 p-6 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-600">
              <CarFront className="h-4 w-4" /> Vehicle & Route Details
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Vehicle</dt><dd className="font-semibold text-navy-900">{booking.vehicleSnapshot?.name} ({booking.vehicleId})</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Type / Category</dt><dd className="font-medium">{booking.vehicleSnapshot?.type} • {booking.vehicleSnapshot?.category}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Reg. Number</dt><dd className="font-mono font-medium">{booking.vehicleSnapshot?.registrationNumber}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Boarding Point</dt><dd className="font-medium text-right">{booking.boardingPoint}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Drop Point</dt><dd className="font-medium text-right">{booking.dropPoint}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Passengers</dt><dd className="font-medium">{booking.noOfPassengers} of {booking.vehicleSnapshot?.seatingCapacity}</dd></div>
            </dl>
          </div>

          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-600">
              <User className="h-4 w-4" /> Chauffeur & Fare Breakdown
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Assigned Driver</dt>
                <dd className="font-semibold text-navy-900">
                  {booking.driverId ? `${booking.driverSnapshot?.name} (${booking.driverId})` : 'Pending Allotment'}
                </dd>
              </div>
              {booking.driverId && (
                <>
                  <div className="flex justify-between"><dt className="text-slate-500">Driver Mobile</dt><dd className="font-medium">{booking.driverSnapshot?.mobileNo}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">License No.</dt><dd className="font-mono text-xs">{booking.driverSnapshot?.licenseNumber}</dd></div>
                </>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Distance × Rate</dt>
                <dd className="font-medium">{booking.distanceSnapshot} km × ₹{booking.farePerKmSnapshot}/km</dd>
              </div>
              <div className="flex justify-between">
                <dt className="font-bold text-navy-900">Total Fare</dt>
                <dd className="font-display text-lg font-extrabold text-teal-600">{formatCurrency(booking.totalFare)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Payment Transactions */}
      {booking.transactions?.length > 0 && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex items-center gap-2">
            <Receipt className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">Payment & Refund History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Txn ID</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Card</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Processed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {booking.transactions.map((t) => (
                  <tr key={t.transactionId}>
                    <td className="px-6 py-3 font-mono text-xs font-bold">{t.transactionId}</td>
                    <td className="px-6 py-3"><Badge variant={t.transactionType}>{t.transactionType}</Badge></td>
                    <td className="px-6 py-3 font-mono text-xs text-slate-600">{t.maskedCardNumber}</td>
                    <td className="px-6 py-3 font-semibold">{formatCurrency(t.amount)}</td>
                    <td className="px-6 py-3"><Badge variant={t.status}>{t.status}</Badge></td>
                    <td className="px-6 py-3 text-xs text-slate-500">{formatDateTime(t.processedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showCancel}
        onClose={() => setShowCancel(false)}
        onConfirm={handleCancel}
        loading={cancelling}
        title={`Cancel Reservation ${booking.reservationId}`}
        confirmText="Yes, Cancel Trip"
        message={`This will cancel your reservation and release the vehicle${booking.driverId ? ' and assigned driver' : ''}.${booking.paymentStatus === 'Paid' ? ` ${formatCurrency(booking.totalFare)} will be refunded to your card.` : ''}`}
      />
    </div>
  );
};

export default BookingDetailPage;
