'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import api from '@/lib/api';
import { Customer } from '@/types';
import { fmtDate } from '@/lib/utils';
import { Plus, Search, Phone, MapPin, FolderOpen } from 'lucide-react';

export default function ClientsPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', address: '', notes: '' });
  const [loading, setLoading] = useState(false);

  const load = () =>
    api.get('/customers', { params: { search: search || undefined } }).then(r => setCustomers(r.data));

  useEffect(() => { load(); }, [search]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/customers', form);
      setForm({ fullName: '', phone: '', email: '', address: '', notes: '' });
      setShowForm(false);
      load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-500 text-sm mt-1">{customers.length} client(s)</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> Nouveau client
        </Button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Nouveau client</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nom complet *" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required />
            <Input label="Téléphone *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            <Input label="Adresse" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="flex gap-3 mt-4">
            <Button type="submit" loading={loading}>Enregistrer</Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button>
          </div>
        </form>
      )}

      <div className="relative mb-4">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un client..."
          className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid gap-3">
        {customers.map(c => (
          <div key={c.id} onClick={() => router.push(`/clients/${c.id}`)} className="bg-white rounded-xl border border-gray-200 px-5 py-4 shadow-sm hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">{c.fullName}</p>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{c.phone}</span>
                  {c.address && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{c.address}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <FolderOpen className="w-4 h-4" />
                <span>{c._count?.projects ?? 0} projet(s)</span>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">Ajouté le {fmtDate(c.createdAt)}</p>
          </div>
        ))}
        {customers.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">Aucun client trouvé</div>
        )}
      </div>
    </AppShell>
  );
}
