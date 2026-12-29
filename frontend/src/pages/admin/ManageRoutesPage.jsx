import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, MapPin } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';

const EMPTY_FORM = {
  source: '',
  destination: '',
  distance: '',
  travelDuration: '',
  description: '',
  isActive: true,
};

const ManageRoutesPage = () => {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/routes${qs}`);
      setRoutes(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      source: r.source,
      destination: r.destination,
      distance: r.distance,
      travelDuration: r.travelDuration,
      description: r.description || '',
      isActive: r.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        source: form.source.trim(),
        destination: form.destination.trim(),
        distance: Number(form.distance),
        travelDuration: Number(form.travelDuration),
        description: form.description.trim(),
        isActive: Boolean(form.isActive),
      };
      if (editing) {
        const res = await api.put(`/routes/${editing.routeId}`, payload);
        toast.success(res.data.message);
      } else {
        const res = await api.post('/routes', payload);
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

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/routes/${deleteTarget.routeId}`);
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
          <h1 className="text-2xl font-extrabold text-navy-900">Intercity Routes Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure one-way routes, distances (km), and estimated travel durations used for fare calculation.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add Route
        </Button>
      </div>

      <div className="card-surface p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search route ID, source, or destination..."
            className="input-field pl-9 py-2"
          />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <PageLoader label="Loading routes..." />
        ) : routes.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={MapPin} title="No routes configured" description="Create an intercity route so customers can search and book vehicles." action={<Button onClick={openAdd}>Add Route</Button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Route ID</th>
                  <th className="px-5 py-3">Source → Destination</th>
                  <th className="px-5 py-3">Distance</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routes.map((r) => (
                  <tr key={r.routeId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-teal-700">{r.routeId}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy-900 whitespace-nowrap">
                      {r.source} <span className="text-teal-600">→</span> {r.destination}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-700">{r.distance} km</td>
                    <td className="px-5 py-3.5 text-slate-600">{r.travelDuration} hrs</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs truncate">{r.description || '—'}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={r.isActive ? 'Active' : 'Inactive'}>
                        {r.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button onClick={() => openEdit(r)} className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(r)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer">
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
        title={editing ? `Edit Route — ${editing.routeId}` : 'Add New Route'}
        subtitle="Route ID is auto-generated from Source(2) + Destination(2) + 4-digit sequence."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Source City</label>
              <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input-field" placeholder="Chennai" required />
            </div>
            <div>
              <label className="input-label">Destination City</label>
              <input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="input-field" placeholder="Bengaluru" required />
            </div>
            <div>
              <label className="input-label">Distance (km)</label>
              <input type="number" min={1} value={form.distance} onChange={(e) => setForm({ ...form, distance: e.target.value })} className="input-field" placeholder="350" required />
            </div>
            <div>
              <label className="input-label">Travel Duration (hrs)</label>
              <input type="number" min={0.5} step="0.5" value={form.travelDuration} onChange={(e) => setForm({ ...form, travelDuration: e.target.value })} className="input-field" placeholder="6.5" required />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Route Notes</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-none" placeholder="NH48 expressway corridor..." />
            </div>
            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="routeActive"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded accent-teal-600"
              />
              <label htmlFor="routeActive" className="text-sm font-medium text-slate-700">
                Route is active and searchable by customers
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Route'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete Route ${deleteTarget?.routeId}`}
        confirmText="Delete Route"
        message={`Delete route ${deleteTarget?.source} → ${deleteTarget?.destination}? Routes with active upcoming bookings cannot be deleted.`}
      />
    </div>
  );
};

export default ManageRoutesPage;
