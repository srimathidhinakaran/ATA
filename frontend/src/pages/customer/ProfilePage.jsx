import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { User, Lock, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const dobStr = user?.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : '';
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    dateOfBirth: dobStr,
    gender: user?.gender || 'Male',
    street: user?.street || '',
    location: user?.location || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    mobileNo: user?.mobileNo || '',
  });

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', form);
      setUser(res.data.user);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePwdSave = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      });
      toast.success(res.data.message);
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Profile & Security</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal contact information and account password.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('profile')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'profile' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
          }`}
        >
          <User className="h-4 w-4" /> Personal Profile
        </button>
        <button
          onClick={() => setTab('security')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'security' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
          }`}
        >
          <Lock className="h-4 w-4" /> Change Password
        </button>
      </div>

      {tab === 'profile' ? (
        <form onSubmit={handleProfileSave} className="card-surface p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">User ID (Immutable)</label>
              <input value={user?.userId || ''} disabled className="input-field font-mono" />
            </div>
            <div>
              <label className="input-label">Email Address</label>
              <input value={user?.emailId || ''} disabled className="input-field" />
            </div>
            <div>
              <label className="input-label">First Name</label>
              <input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Last Name</label>
              <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Date of Birth</label>
              <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Gender</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input-field">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="input-label">Mobile Number</label>
              <input maxLength={10} value={form.mobileNo} onChange={(e) => setForm({ ...form, mobileNo: e.target.value })} className="input-field" required />
            </div>
            <div>
              <label className="input-label">Pincode</label>
              <input maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="input-field" required />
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
            <div className="sm:col-span-2">
              <label className="input-label">State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-field" required />
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-slate-100">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handlePwdSave} className="card-surface p-6 space-y-4 max-w-lg">
          <div>
            <label className="input-label">Current Password</label>
            <input type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} className="input-field" required />
          </div>
          <div>
            <label className="input-label">New Password</label>
            <input type="password" minLength={6} value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} className="input-field" required />
          </div>
          <div>
            <label className="input-label">Confirm New Password</label>
            <input type="password" minLength={6} value={pwd.confirmPassword} onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })} className="input-field" required />
          </div>
          <div className="flex justify-end pt-3 border-t border-slate-100">
            <Button type="submit" loading={saving}>
              <Lock className="h-4 w-4" /> Update Password
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ProfilePage;
