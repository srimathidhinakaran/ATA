import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search, UserPlus, CheckCircle2, XCircle, FileDown, ClipboardList } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { downloadBookingETicket } from '../../utils/pdfTicket';

const ManageReservationsPage = () => {
  const [searchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'All');
  const [journeyDateFilter, setJourneyDateFilter] = useState('');

  // Allot Driver modal
  const [allotTarget, setAllotTarget] = useState(null);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [allotting, setAllotting] = useState(false);

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter && statusFilter !== 'All') qs.set('status', statusFilter);
      if (journeyDateFilter) qs.set('journeyDate', journeyDateFilter);
      const res = await api.get(`/bookings?${qs.toString()}`);
      setBookings(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, journeyDateFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openAllotModal = async (booking) => {
    setAllotTarget(booking);
    setSelectedDriverId(booking.driverId || '');
    setLoadingDrivers(true);
    try {
      const res = await api.get(
        `/drivers/available?journeyDate=${booking.journeyDateStr}&excludeReservationId=${booking.reservationId}`
      );
      setAvailableDrivers(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingDrivers(false);
    }
  };

  const handleAllotDriver = async (e) => {
    e.preventDefault();
    if (!selectedDriverId) {
      toast.error('Select an available driver.');
      return;
    }
    setAllotting(true);
    try {
      const res = await api.post(`/bookings/${allotTarget.reservationId}/allot-driver`, {
        driverId: selectedDriverId,
      });
      toast.success(res.data.message);
      setAllotTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAllotting(false);
    }
  };

  const handleComplete = async (reservationId) => {
    try {
      const res = await api.post(`/bookings/${reservationId}/complete`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.post(`/bookings/${cancelTarget.reservationId}/cancel`, {
        reason: 'Cancelled by Administrator',
      });
      toast.success(res.data.message);
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleTicket = async (reservationId) => {
    try {
      const res = await api.get(`/bookings/${reservationId}/ticket`);
      downloadBookingETicket(res.data.data);
      toast.success(`Downloaded ticket for ${reservationId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Reservations & Driver Dispatch</h1>
        <p className="mt-1 text-sm text-slate-500">
          View all customer reservations, filter by journey date or status, and allot conflict-free drivers.
        </p>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Res ID, customer, vehicle, city..."
            className="input-field pl-9 py-2"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto py-2">
          <option value="All">All Statuses</option>
          <option value="Confirmed">Confirmed (Needs Driver)</option>
          <option value="Driver Allotted">Driver Allotted</option>
          <option value="Pending Payment">Pending Payment</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <input
          type="date"
          value={journeyDateFilter}
          onChange={(e) => setJourneyDateFilter(e.target.value)}
          className="input-field w-auto py-2"
        />
        {journeyDateFilter && (
          <Button size="sm" variant="ghost" onClick={() => setJourneyDateFilter('')}>
            Clear Date
          </Button>
        )}
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <PageLoader label="Loading reservations..." />
        ) : bookings.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={ClipboardList} title="No reservations match your filter" description="Adjust the search or status filter to see more bookings." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Res ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Route & Date</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Fare</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.reservationId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-navy-900">{b.reservationId}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy-900">{b.customerSnapshot?.name || b.userId}</p>
                      <p className="text-[11px] text-slate-500">{b.customerSnapshot?.mobileNo}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-medium text-slate-800">{b.routeSnapshot?.source} → {b.routeSnapshot?.destination}</p>
                      <p className="text-xs text-slate-500">{formatDate(b.journeyDateStr)} • {b.noOfPassengers} pax</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-medium text-slate-800">{b.vehicleSnapshot?.name}</p>
                      <p className="text-[11px] text-slate-500">{b.vehicleSnapshot?.type} • {b.vehicleId}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {b.driverId ? (
                        <div>
                          <p className="text-xs font-semibold text-teal-700">{b.driverSnapshot?.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{b.driverId}</p>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-amber-600">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-navy-900 whitespace-nowrap">
                      {formatCurrency(b.totalFare)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={b.bookingStatus}>{b.bookingStatus}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {['Confirmed', 'Driver Allotted'].includes(b.bookingStatus) && (
                          <Button size="sm" variant={b.driverId ? 'outline' : 'primary'} onClick={() => openAllotModal(b)}>
                            <UserPlus className="h-3.5 w-3.5" />
                            {b.driverId ? 'Reassign' : 'Allot'}
                          </Button>
                        )}
                        {['Confirmed', 'Driver Allotted'].includes(b.bookingStatus) && (
                          <button
                            onClick={() => handleComplete(b.reservationId)}
                            title="Mark Completed"
                            className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        {['Confirmed', 'Driver Allotted', 'Completed'].includes(b.bookingStatus) && (
                          <button
                            onClick={() => handleTicket(b.reservationId)}
                            title="Download E-Ticket"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            <FileDown className="h-4 w-4" />
                          </button>
                        )}
                        {['Pending Payment', 'Confirmed', 'Driver Allotted'].includes(b.bookingStatus) && (
                          <button
                            onClick={() => setCancelTarget(b)}
                            title="Cancel & Release"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Allot Driver Modal */}
      <Modal
        open={Boolean(allotTarget)}
        onClose={() => setAllotTarget(null)}
        title={`Allot Driver — ${allotTarget?.reservationId}`}
        subtitle={`Only drivers available and NOT assigned on ${formatDate(allotTarget?.journeyDateStr)} are listed.`}
      >
        <form onSubmit={handleAllotDriver} className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
            <p><strong>Route:</strong> {allotTarget?.routeSnapshot?.source} → {allotTarget?.routeSnapshot?.destination}</p>
            <p><strong>Journey Date:</strong> {formatDate(allotTarget?.journeyDateStr)}</p>
            <p><strong>Vehicle:</strong> {allotTarget?.vehicleSnapshot?.name} ({allotTarget?.vehicleSnapshot?.type})</p>
          </div>

          {loadingDrivers ? (
            <PageLoader label="Checking driver availability..." />
          ) : availableDrivers.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
              No free drivers are available on {formatDate(allotTarget?.journeyDateStr)}. Please add a driver or update driver leave statuses.
            </div>
          ) : (
            <div>
              <label className="input-label">Select Available Driver</label>
              <select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="input-field"
                required
              >
                <option value="">-- Choose a Driver --</option>
                {availableDrivers.map((d) => (
                  <option key={d.driverId} value={d.driverId}>
                    {d.name} ({d.driverId}) — {d.city} • {d.mobileNo} • {d.experienceYears} yrs exp.
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setAllotTarget(null)}>Cancel</Button>
            <Button type="submit" loading={allotting} disabled={availableDrivers.length === 0}>
              Confirm Allotment
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={cancelling}
        title={`Cancel Reservation ${cancelTarget?.reservationId}`}
        confirmText="Cancel & Refund"
        message={`This will cancel booking ${cancelTarget?.reservationId}, release its vehicle${cancelTarget?.driverId ? ' and driver' : ''}, and refund ${cancelTarget?.paymentStatus === 'Paid' ? formatCurrency(cancelTarget?.totalFare) : '₹0'}.`}
      />
    </div>
  );
};

export default ManageReservationsPage;
