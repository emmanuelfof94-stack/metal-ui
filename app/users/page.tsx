'use client';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/api';
import { User } from '@/types';
import { fmtDate } from '@/lib/utils';
import { Plus, UserCog, Key } from 'lucide-react';

const ROLE_LABELS: Record<string, string> = { ADMIN: 'Administrateur', MANAGER: 'Manager', OPERATOR: 'Opérateur' };
const ROLE_COLORS: Record<string, string> = { ADMIN: 'bg-red-100 text-red-700', MANAGER: 'bg-blue-100 text-blue-700', OPERATOR: 'bg-gray-100 text-gray-700' };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'OPERATOR' });

  const load = () => api.get('/users').then(r => setUsers(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/users', form);
      setForm({ fullName: '', email: '', password: '', role: 'OPERATOR' });
      setShowForm(false);
      load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  const changeRole = async (id: string, role: string) => {
    await api.patch(`/users/${id}/role`, { role });
    load();
  };

  const doReset = async (id: string) => {
    if (!newPassword || newPassword.length < 6) return alert('Minimum 6 caractères');
    await api.patch(`/users/${id}/password`, { password: newPassword });
    setResetId(null);
    setNewPassword('');
    alert('Mot de passe réinitialisé');
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
          <p className="text-gray-500 text-sm mt-1">{users.length} utilisateur(s)</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4" /> Nouvel utilisateur</Button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Créer un utilisateur</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nom complet *" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required />
            <Input label="Email *" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            <Input label="Mot de passe *" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
            <Select label="Rôle *" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
          <div className="flex gap-3 mt-4">
            <Button type="submit" loading={loading}>Créer</Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
              <th className="px-5 py-3 text-left">Utilisateur</th>
              <th className="px-5 py-3 text-left">Rôle</th>
              <th className="px-5 py-3 text-left">Créé le</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <p className="font-medium text-gray-900">{u.fullName}</p>
                  <p className="text-xs text-gray-400">{u.email}</p>
                </td>
                <td className="px-5 py-3">
                  <select
                    value={u.role}
                    onChange={e => changeRole(u.id, e.target.value)}
                    className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                  >
                    {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="px-5 py-3 text-gray-400">{fmtDate(u.createdAt)}</td>
                <td className="px-5 py-3 text-right">
                  {resetId === u.id ? (
                    <div className="flex items-center justify-end gap-2">
                      <input
                        type="password"
                        placeholder="Nouveau mot de passe"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-xs w-44 focus:outline-none"
                      />
                      <Button size="sm" onClick={() => doReset(u.id)}>OK</Button>
                      <Button size="sm" variant="secondary" onClick={() => setResetId(null)}>✕</Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setResetId(u.id)}>
                      <Key className="w-3.5 h-3.5" /> Reset MDP
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
