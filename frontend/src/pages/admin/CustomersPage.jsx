import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Users } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Badge from '../../components/ui/Badge';
import { PageLoader, EmptyState } from '../../components/ui/Feedback';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/admin/customers${qs}`);
      setCustomers(res.data.data || []);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Registered Customers</h1>
        <p className="mt-1 text-sm text-slate-500">
          Directory of customer accounts with booking activity and lifetime travel spend.
        </p>
      </div>

      <div className="card-surface p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, email, phone, city..."
            className="input-field pl-9 py-2"
          />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <PageLoader label="Loading customers..." />
        ) : customers.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={Users} title="No customers found" description="Registered customers will appear here automatically." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">User ID</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">City / State</th>
                  <th className="px-5 py-3">Bookings</th>
                  <th className="px-5 py-3">Total Spent</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.userId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-teal-700">{c.userId}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{c.fullName}</p>
                      <p className="text-xs text-slate-500">{c.gender}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs text-slate-800">{c.emailId}</p>
                      <p className="text-xs font-mono text-slate-500">{c.mobileNo}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{c.city}, {c.state}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy-900">
                      {c.totalBookings}
                      {c.activeBookings > 0 && (
                        <span className="ml-1.5 text-[11px] font-medium text-teal-600">({c.activeBookings} active)</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-navy-900">{formatCurrency(c.totalSpent)}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={c.loginStatus === 1 ? 'Active' : 'Inactive'}>
                        {c.loginStatus === 1 ? 'Online' : 'Offline'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(c.lastLoginAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomersPage;
