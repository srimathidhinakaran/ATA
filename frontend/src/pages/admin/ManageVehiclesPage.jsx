import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Car } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';

const EMPTY_FORM = {
  name: '',
  type: 'AC',
  category: 'Sedan',
  registrationNumber: '',
  seatingCapacity: 4,
  farePerKm: 18,
  availabilityStatus: 'Available',
  fuelType: 'Diesel',
  modelYear: 2024,
  featuresText: '',
  description: '',
};

const ManageVehiclesPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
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
      if (typeFilter) qs.set('type', typeFilter);
      if (statusFilter) qs.set('status', statusFilter);
      const res = await api.get(`/vehicles?${qs.toString()}`);
      setVehicles(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      name: v.name,
      type: v.type,
      category: v.category || 'Sedan',
      registrationNumber: v.registrationNumber,
      seatingCapacity: v.seatingCapacity,
      farePerKm: v.farePerKm,
      availabilityStatus: v.availabilityStatus,
      fuelType: v.fuelType || 'Diesel',
      modelYear: v.modelYear || 2024,
      featuresText: (v.features || []).join(', '),
      description: v.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        category: form.category,
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        seatingCapacity: Number(form.seatingCapacity),
        farePerKm: Number(form.farePerKm),
        availabilityStatus: form.availabilityStatus,
        fuelType: form.fuelType,
        modelYear: Number(form.modelYear),
        features: form.featuresText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        description: form.description.trim(),
      };
      if (editing) {
        const res = await api.put(`/vehicles/${editing.vehicleId}`, payload);
        toast.success(res.data.message);
      } else {
        const res = await api.post('/vehicles', payload);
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

  const handleStatusChange = async (vehicleId, newStatus) => {
    try {
      const res = await api.patch(`/vehicles/${vehicleId}/status`, { availabilityStatus: newStatus });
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
      const res = await api.delete(`/vehicles/${deleteTarget.vehicleId}`);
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
          <h1 className="text-2xl font-extrabold text-navy-900">Vehicles Fleet Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add, edit, remove cabs and control AC/Non-AC fares and availability status.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add Vehicle
        </Button>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, registration..."
            className="input-field pl-9 py-2"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field w-auto py-2">
          <option value="">All Types</option>
          <option value="AC">AC</option>
          <option value="Non-AC">Non-AC</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto py-2">
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Unavailable">Unavailable</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden">
        {loading ? (
          <PageLoader label="Loading fleet records..." />
        ) : vehicles.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Car} title="No vehicles found" description="Add a vehicle to start accepting bookings." action={<Button onClick={openAdd}>Add Vehicle</Button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Vehicle ID</th>
                  <th className="px-5 py-3">Name & Category</th>
                  <th className="px-5 py-3">Reg. Number</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Seats</th>
                  <th className="px-5 py-3">Fare / km</th>
                  <th className="px-5 py-3">Availability</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <tr key={v.vehicleId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-navy-900">{v.vehicleId}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{v.name}</p>
                      <p className="text-xs text-slate-500">{v.category} • {v.fuelType} • {v.modelYear}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{v.registrationNumber}</td>
                    <td className="px-5 py-3.5"><Badge variant={v.type}>{v.type}</Badge></td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">{v.seatingCapacity}</td>
                    <td className="px-5 py-3.5 font-bold text-teal-700">₹{v.farePerKm}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={v.availabilityStatus}
                        onChange={(e) => handleStatusChange(v.vehicleId, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
                      >
                        <option value="Available">Available</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEdit(v)}
                          title="Edit Vehicle"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(v)}
                          title="Delete Vehicle"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Vehicle — ${editing.vehicleId}` : 'Add New Vehicle'}
        subtitle="Vehicle ID is auto-generated from the first 2 letters of the name + sequence."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Vehicle Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Toyota Innova Crysta" required />
            </div>
            <div>
              <label className="input-label">Registration Number</label>
              <input value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })} className="input-field font-mono" placeholder="TN01AB4512" required />
            </div>
            <div>
              <label className="input-label">AC / Non-AC Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, farePerKm: e.target.value === 'AC' ? 18 : 12 })} className="input-field">
                <option value="AC">AC</option>
                <option value="Non-AC">Non-AC</option>
              </select>
            </div>
            <div>
              <label className="input-label">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="MPV">MPV</option>
                <option value="Traveller">Traveller</option>
              </select>
            </div>
            <div>
              <label className="input-label">Seating Capacity</label>
              <input type="number" min={1} max={50} value={form.seatingCapacity} onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Fare Per Km (₹)</label>
              <input type="number" min={1} step="0.5" value={form.farePerKm} onChange={(e) => setForm({ ...form, farePerKm: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Fuel Type</label>
              <select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="input-field">
                <option value="Diesel">Diesel</option>
                <option value="Petrol">Petrol</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="input-label">Availability Status</label>
              <select value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })} className="input-field">
                <option value="Available">Available</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Unavailable">Unavailable</option>
              </select>
            </div>
            <div>
              <label className="input-label">Model Year</label>
              <input type="number" min={2005} max={2030} value={form.modelYear} onChange={(e) => setForm({ ...form, modelYear: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="input-label">Features (comma separated)</label>
              <input value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} className="input-field" placeholder="GPS Tracked, USB Charging, Rear AC" />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-none" />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Add Vehicle'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete Vehicle ${deleteTarget?.vehicleId}`}
        confirmText="Delete Vehicle"
        message={`Remove "${deleteTarget?.name}" (${deleteTarget?.registrationNumber}) from the active fleet? Vehicles with active upcoming bookings cannot be deleted. Historical bookings are safely preserved.`}
      />
    </div>
  );
};

export default ManageVehiclesPage;
