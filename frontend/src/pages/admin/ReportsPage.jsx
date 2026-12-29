import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart3,
  Settings as SettingsIcon,
  Download,
  FileSpreadsheet,
  Save,
  IndianRupee,
  ClipboardList,
  Route,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatCard from '../../components/ui/StatCard';
import { PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, formatDate, exportToCsv } from '../../utils/formatters';
import { downloadRevenueReportPdf } from '../../utils/pdfTicket';

const ReportsPage = () => {
  const [tab, setTab] = useState('reports');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ fromDate: '', toDate: '', status: 'All', type: '' });

  // Settings state
  const [settings, setSettings] = useState({
    acFarePerKm: 18,
    nonAcFarePerKm: 12,
    cancellationRefundPercent: 100,
    companyName: 'XYZ Travels Ltd.',
    supportEmail: 'support@xyztravels.com',
    supportPhone: '+91 44 2815 4400',
    applyToExistingVehicles: false,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.fromDate) qs.set('fromDate', filters.fromDate);
      if (filters.toDate) qs.set('toDate', filters.toDate);
      if (filters.status && filters.status !== 'All') qs.set('status', filters.status);
      if (filters.type) qs.set('type', filters.type);
      const res = await api.get(`/admin/reports?${qs.toString()}`);
      setReport(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadReports();
    api.get('/admin/settings').then((res) => {
      if (res.data.data) {
        setSettings((prev) => ({ ...prev, ...res.data.data, applyToExistingVehicles: false }));
      }
    });
  }, [loadReports]);

  const handleExportCsv = () => {
    if (!report?.bookings?.length) return toast.error('No records to export.');
    exportToCsv(
      `ATA-Bookings-Report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Reservation ID', 'Journey Date', 'Customer', 'Source', 'Destination', 'Vehicle', 'Type', 'Driver', 'Distance (km)', 'Fare/km', 'Total Fare', 'Status', 'Payment'],
      report.bookings.map((b) => [
        b.reservationId,
        b.journeyDateStr,
        b.customerSnapshot?.name || b.userId,
        b.routeSnapshot?.source || '',
        b.routeSnapshot?.destination || '',
        b.vehicleSnapshot?.name || b.vehicleId,
        b.vehicleSnapshot?.type || '',
        b.driverId ? b.driverSnapshot?.name || b.driverId : 'Unassigned',
        b.distanceSnapshot,
        b.farePerKmSnapshot,
        b.totalFare,
        b.bookingStatus,
        b.paymentStatus,
      ])
    );
    toast.success('CSV report exported!');
  };

  const handleExportPdf = () => {
    if (!report?.bookings?.length) return toast.error('No records to export.');
    downloadRevenueReportPdf(report, filters);
    toast.success('PDF revenue report downloaded!');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.put('/admin/settings', {
        acFarePerKm: Number(settings.acFarePerKm),
        nonAcFarePerKm: Number(settings.nonAcFarePerKm),
        cancellationRefundPercent: Number(settings.cancellationRefundPercent),
        companyName: settings.companyName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        applyToExistingVehicles: Boolean(settings.applyToExistingVehicles),
      });
      toast.success(res.data.message);
      setSettings((s) => ({ ...s, ...res.data.data, applyToExistingVehicles: false }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Revenue Reports & Fare Settings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Analyze booking performance, export CSV/PDF reports, and configure AC/Non-AC fare rates.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('reports')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'reports' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
            }`}
          >
            <BarChart3 className="h-4 w-4" /> Reports
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'settings' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
            }`}
          >
            <SettingsIcon className="h-4 w-4" /> Fare Settings
          </button>
        </div>
      </div>

      {tab === 'reports' ? (
        <>
          <div className="card-surface p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="input-label">From Date</label>
              <input type="date" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} className="input-field py-2" />
            </div>
            <div>
              <label className="input-label">To Date</label>
              <input type="date" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} className="input-field py-2" />
            </div>
            <div>
              <label className="input-label">Status</label>
              <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="input-field py-2">
                <option value="All">All</option>
                <option value="Completed">Completed</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Driver Allotted">Driver Allotted</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Pending Payment">Pending Payment</option>
              </select>
            </div>
            <div>
              <label className="input-label">Cab Type</label>
              <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="input-field py-2">
                <option value="">All</option>
                <option value="AC">AC</option>
                <option value="Non-AC">Non-AC</option>
              </select>
            </div>
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                <FileSpreadsheet className="h-4 w-4" /> Export CSV
              </Button>
              <Button variant="navy" size="sm" onClick={handleExportPdf}>
                <Download className="h-4 w-4" /> Export PDF
              </Button>
            </div>
          </div>

          {loading || !report ? (
            <PageLoader label="Generating report..." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Gross Revenue" value={formatCurrency(report.summary.grossRevenue)} subtitle={`Refunds: ${formatCurrency(report.summary.totalRefunds)}`} icon={IndianRupee} accent="teal" />
                <StatCard title="Total Bookings" value={report.summary.totalBookings} subtitle={`${report.summary.confirmedBookings} paid • ${report.summary.cancelledBookings} cancelled`} icon={ClipboardList} accent="navy" />
                <StatCard title="Total Distance" value={`${report.summary.totalDistanceKm.toLocaleString('en-IN')} km`} subtitle="Across paid reservations" icon={Route} accent="sky" />
                <StatCard title="Average Fare" value={formatCurrency(report.summary.averageFare)} subtitle="Per confirmed booking" icon={TrendingUp} accent="emerald" />
              </div>

              {report.byRoute.length > 0 && (
                <div className="card-surface p-6">
                  <h2 className="text-base font-bold text-navy-900 mb-4">Revenue by Route Corridor</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={report.byRoute.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="route" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                        <Tooltip formatter={(v) => [formatCurrency(v), 'Revenue']} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                        <Bar dataKey="revenue" fill="#0d9488" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="card-surface overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="text-sm font-bold text-navy-900">Detailed Booking Ledger ({report.bookings.length} records)</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Res ID</th>
                        <th className="px-5 py-3">Journey Date</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Route</th>
                        <th className="px-5 py-3">Vehicle</th>
                        <th className="px-5 py-3">Fare</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.bookings.map((b) => (
                        <tr key={b.reservationId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-mono text-xs font-bold">{b.reservationId}</td>
                          <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">{formatDate(b.journeyDateStr)}</td>
                          <td className="px-5 py-3 text-slate-800 whitespace-nowrap">{b.customerSnapshot?.name || b.userId}</td>
                          <td className="px-5 py-3 whitespace-nowrap">{b.routeSnapshot?.source} → {b.routeSnapshot?.destination}</td>
                          <td className="px-5 py-3 text-xs whitespace-nowrap">{b.vehicleSnapshot?.name} ({b.vehicleSnapshot?.type})</td>
                          <td className="px-5 py-3 font-semibold text-navy-900">{formatCurrency(b.totalFare)}</td>
                          <td className="px-5 py-3"><Badge variant={b.bookingStatus}>{b.bookingStatus}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <form onSubmit={handleSaveSettings} className="card-surface max-w-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Configurable Fare & Agency Settings</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Set standard AC and Non-AC per-kilometre tariffs and cancellation refund rules.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Default AC Fare (₹ / km)</label>
              <input type="number" min={1} step="0.5" value={settings.acFarePerKm} onChange={(e) => setSettings({ ...settings, acFarePerKm: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Default Non-AC Fare (₹ / km)</label>
              <input type="number" min={1} step="0.5" value={settings.nonAcFarePerKm} onChange={(e) => setSettings({ ...settings, nonAcFarePerKm: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Cancellation Refund (%)</label>
              <input type="number" min={0} max={100} value={settings.cancellationRefundPercent} onChange={(e) => setSettings({ ...settings, cancellationRefundPercent: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="input-label">Company Name</label>
              <input value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="input-label">Support Email</label>
              <input type="email" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="input-label">Support Phone</label>
              <input value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} className="input-field" />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-xs text-amber-900 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.applyToExistingVehicles}
              onChange={(e) => setSettings({ ...settings, applyToExistingVehicles: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-teal-600"
            />
            <span>
              <strong>Bulk-sync existing fleet:</strong> Also update <code>farePerKm</code> on every active AC and Non-AC vehicle in MongoDB to these rates immediately.
            </span>
          </label>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <Button type="submit" loading={savingSettings}>
              <Save className="h-4 w-4" /> Save Settings
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ReportsPage;
