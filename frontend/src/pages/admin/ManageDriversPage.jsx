import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Shield } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';

const EMPTY_FORM = {
  name: '',
  street: '',
  location: '',
  city: '',
  state: '',
  pincode: '',
  mobileNo: '',
  licenseNumber: '',
  experienceYears: 5,
  availabilityStatus: 'Available',
};

const ManageDriversPage = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter) qs.set('status', statusFilter);
      const res = await api.get(`/drivers?${qs.toString()}`);
      setDrivers(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      name: d.name,
      street: d.street,
      location: d.location,
      city: d.city,
      state: d.state,
      pincode: d.pincode,
      mobileNo: d.mobileNo,
      licenseNumber: d.licenseNumber,
      experienceYears: d.experienceYears || 3,
      availabilityStatus: d.availabilityStatus,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        licenseNumber: form.licenseNumber.trim().toUpperCase(),
        experienceYears: Number(form.experienceYears),
      };
      if (editing) {
        const res = await api.put(`/drivers/${editing.driverId}`, payload);
        toast.success(res.data.message);
      } else {
        const res = await api.post('/drivers', payload);
        toast.success(res.data.message);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (driverId, availabilityStatus) => {
    try {
      const res = await api.patch(`/drivers/${driverId}/status`, { availabilityStatus });
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/drivers/${deleteTarget.driverId}`);
      toast.success(res.data.message);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Drivers Roster Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Maintain verified chauffeurs, license records, and daily availability status.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add Driver
        </Button>
      </div>

      <div className="card-surface p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, mobile, license, city..."
            className="input-field pl-9 py-2"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto py-2">
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="On Leave">On Leave</option>
          <option value="Unavailable">Unavailable</option>
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <PageLoader label="Loading drivers roster..." />
        ) : drivers.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Shield} title="No drivers found" description="Add drivers so you can allot them to confirmed customer bookings." action={<Button onClick={openAdd}>Add Driver</Button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Driver ID</th>
                  <th className="px-5 py-3">Name & Location</th>
                  <th className="px-5 py-3">Mobile</th>
                  <th className="px-5 py-3">License Number</th>
                  <th className="px-5 py-3">Exp.</th>
                  <th className="px-5 py-3">Upcoming</th>
                  <th className="px-5 py-3">Availability</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((d) => (
                  <tr key={d.driverId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-navy-900">{d.driverId}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{d.name}</p>
                      <p className="text-xs text-slate-500">{d.city}, {d.state}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{d.mobileNo}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{d.licenseNumber}</td>
                    <td className="px-5 py-3.5 text-slate-600">{d.experienceYears} yrs</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        d.upcomingTrips > 0 ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {d.upcomingTrips} trip(s)
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={d.availabilityStatus}
                        onChange={(e) => handleStatusChange(d.driverId, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
                      >
                        <option value="Available">Available</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button onClick={() => openEdit(d)} className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(d)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Driver — ${editing.driverId}` : 'Add New Driver'}
        subtitle="Driver ID is auto-generated from the first 2 letters of the name + sequence."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Rajesh Kumar" required />
            </div>
            <div>
              <label className="input-label">License Number</label>
              <input value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value.toUpperCase() })} className="input-field font-mono" placeholder="TN012018004512" required />
            </div>
            <div>
              <label className="input-label">Mobile Number (10 digits)</label>
              <input maxLength={10} value={form.mobileNo} onChange={(e) => setForm({ ...form, mobileNo: e.target.value })} className="input-field" placeholder="9841011100" required />
            </div>
            <div>
              <label className="input-label">Experience (Years)</label>
              <input type="number" min={0} max={50} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Street Address</label>
              <input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Location / Area</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Pincode (6 digits)</label>
              <input maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="input-field" required />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Availability Status</label>
              <select value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })} className="input-field">
                <option value="Available">Available</option>
                <option value="On Leave">On Leave</option>
                <option value="Unavailable">Unavailable</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Add Driver'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Remove Driver ${deleteTarget?.driverId}`}
        confirmText="Remove Driver"
        message={`Are you sure you want to remove "${deleteTarget?.name}"? Drivers with active upcoming assignments cannot be removed.`}
      />
    </div>
  );
};

export default ManageDriversPage;
