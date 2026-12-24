import React, { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store/authStore';
import { hasPermission } from '../lib/rbac';
import { ShieldAlert, Search } from 'lucide-react';

interface AuditLog {
  id: string;
  actorUid?: string;
  action?: string;
  targetUid?: string;
  targetEmail?: string;
  timestamp?: any;
}

export default function AuditLogs() {
  const { userData } = useAuthStore();
  const isAdmin = hasPermission(userData?.role, userData?.email, 'audit:view');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!isAdmin) return;
      setLoading(true);
      setError('');
      try {
        const snap = await getDocs(
          query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(200))
        );
        setLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) })));
      } catch (err: any) {
        setError(err?.message || 'Failed to load audit logs.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-xl text-red-700 dark:text-red-300">
        Access denied. Admin permission required to view audit logs.
      </div>
    );
  }

  const filtered = logs.filter((l) => {
    if (!filter.trim()) return true;
    const t = filter.toLowerCase();
    return (
      (l.action || '').toLowerCase().includes(t) ||
      (l.actorUid || '').toLowerCase().includes(t) ||
      (l.targetEmail || '').toLowerCase().includes(t)
    );
  });

  const formatTime = (ts: any) => {
    if (!ts?.toDate) return '—';
    return ts.toDate().toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-7 w-7 text-slate-700 dark:text-slate-300" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Audit Logs</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Append-only administrative and security event trail (read-only).
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by action, actor, email..."
            className="pl-9 pr-3 py-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-600 dark:text-white"
          />
        </div>
      </div>

      {loading && <div className="text-gray-500">Loading audit logs...</div>}
      {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}
      {!loading && !error && filtered.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-8 text-center text-gray-500">
          No audit log entries found.
        </div>
      )}

      {filtered.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-b dark:border-gray-600">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor UID</th>
                <th className="px-4 py-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} className="border-b dark:border-gray-700">
                  <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{formatTime(l.timestamp)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-blue-700 dark:text-blue-300">{l.action || '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-600 dark:text-gray-400">{l.actorUid || '—'}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-700 dark:text-gray-300">{l.targetEmail || l.targetUid || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
