'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/api';
import { PROJECT_TYPE_LABELS, STATUS_LABELS, STATUS_COLORS, fmt, fmtDate } from '@/lib/utils';
import { ArrowLeft, Phone, Mail, MapPin, Edit2, Check, X } from 'lucide-react';

interface ProjectWithFinance {
  id: string;
  reference: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
  quotes: { totalAmount: string }[];
  payments: { amount: string }[];
}

interface CustomerDetail {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  projects: ProjectWithFinance[];
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', address: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await api.get(`/customers/${id}`);
    setCustomer(res.data);
    const c = res.data;
    setForm({ fullName: c.fullName, phone: c.phone, email: c.email ?? '', address: c.address ?? '', notes: c.notes ?? '' });
  };

  useEffect(() => { load(); }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/customers/${id}`, {
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        address: form.address || undefined,
        notes: form.notes || undefined,
      });
      setEditing(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  if (!customer) return <AppShell><div className="text-gray-400">Chargement...</div></AppShell>;

  const totalCA = customer.projects.reduce((s, p) => {
    const q = p.quotes[0];
    return s + (q ? Number(q.totalAmount) : 0);
  }, 0);

  const totalPaid = customer.projects.reduce((s, p) =>
    s + p.payments.reduce((ps, pay) => ps + Number(pay.amount), 0), 0);

  const totalBalance = totalCA - totalPaid;

  return (
    <AppShell>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/clients')} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{customer.fullName}</h1>
          <p className="text-sm text-gray-400">Client depuis le {fmtDate(customer.createdAt)}</p>
        </div>
        {!editing && (
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Edit2 className="w-4 h-4" /> Modifier
          </Button>
        )}
      </div>

      {/* Infos client */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
        {editing ? (
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nom complet *" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} required />
            <Input label="Téléphone *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            <Input label="Adresse" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            <Input label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="col-span-2" />
            <div className="col-span-2 flex gap-3">
              <Button onClick={save} loading={saving}><Check className="w-4 h-4" /> Enregistrer</Button>
              <Button variant="secondary" onClick={() => setEditing(false)}><X className="w-4 h-4" /> Annuler</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-6 text-sm text-gray-600">
            <span className="flex items-center gap-2"><Phone className="w-4 h-4 text-gray-400" />{customer.phone}</span>
            {customer.email && <span className="flex items-center gap-2"><Mail className="w-4 h-4 text-gray-400" />{customer.email}</span>}
            {customer.address && <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-gray-400" />{customer.address}</span>}
            {customer.notes && <span className="text-gray-400 italic">"{customer.notes}"</span>}
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Projets</p>
          <p className="text-2xl font-bold text-gray-800">{customer.projects.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">CA total (devis acceptés)</p>
          <p className="text-xl font-bold text-blue-700">{fmt(totalCA)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Encaissé</p>
          <p className="text-xl font-bold text-green-600">{fmt(totalPaid)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Reste à encaisser</p>
          <p className={`text-xl font-bold ${totalBalance > 0 ? 'text-orange-600' : 'text-green-600'}`}>{fmt(totalBalance)}</p>
        </div>
      </div>

      {/* Liste des projets */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Projets</h2>
          <Button size="sm" onClick={() => router.push('/projects')}>Nouveau projet</Button>
        </div>

        {customer.projects.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400 text-sm">Aucun projet pour ce client</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-gray-500 text-xs uppercase">
                <th className="px-5 py-3">Référence</th>
                <th className="px-5 py-3">Projet</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3 text-right">Devis</th>
                <th className="px-5 py-3 text-right">Encaissé</th>
                <th className="px-5 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customer.projects.map(p => {
                const q = p.quotes[0];
                const paid = p.payments.reduce((s, pay) => s + Number(pay.amount), 0);
                return (
                  <tr key={p.id} onClick={() => router.push(`/projects/${p.id}`)} className="hover:bg-blue-50 cursor-pointer transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{p.reference}</td>
                    <td className="px-5 py-3 font-medium text-gray-900">{p.title}</td>
                    <td className="px-5 py-3 text-gray-600">{PROJECT_TYPE_LABELS[p.type]}</td>
                    <td className="px-5 py-3"><Badge label={STATUS_LABELS[p.status]} className={STATUS_COLORS[p.status]} /></td>
                    <td className="px-5 py-3 text-right">{q ? fmt(q.totalAmount) : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-right text-green-600 font-medium">{paid > 0 ? fmt(paid) : <span className="text-gray-300">—</span>}</td>
                    <td className="px-5 py-3 text-right text-gray-400">{fmtDate(p.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </AppShell>
  );
}
