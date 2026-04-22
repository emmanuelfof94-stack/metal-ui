'use client';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/api';
import { Customer, Project } from '@/types';
import { PROJECT_TYPE_LABELS, STATUS_LABELS, STATUS_COLORS, fmtDate, fmt } from '@/lib/utils';
import { Plus, Search, FileDown, X } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filtres
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

  const [form, setForm] = useState({
    customerId: '', type: 'DOOR', title: '', description: '',
    widthM: '', heightM: '', quantity: '1', desiredMarginPercent: '25',
    expectedDeliveryDate: '',
  });

  const load = () => api.get('/projects').then(r => setProjects(r.data));
  useEffect(() => {
    load();
    api.get('/customers').then(r => setCustomers(r.data));
  }, []);

  const filtered = useMemo(() => {
    return projects.filter(p => {
      if (search && !p.title.toLowerCase().includes(search.toLowerCase()) && !p.customer?.fullName.toLowerCase().includes(search.toLowerCase()) && !p.reference.includes(search)) return false;
      if (filterStatus && p.status !== filterStatus) return false;
      if (filterType && p.type !== filterType) return false;
      if (filterCustomer && p.customerId !== filterCustomer) return false;
      if (filterFrom && new Date(p.createdAt) < new Date(filterFrom)) return false;
      if (filterTo && new Date(p.createdAt) > new Date(filterTo + 'T23:59:59')) return false;
      return true;
    });
  }, [projects, search, filterStatus, filterType, filterCustomer, filterFrom, filterTo]);

  const hasFilters = search || filterStatus || filterType || filterCustomer || filterFrom || filterTo;
  const resetFilters = () => { setSearch(''); setFilterStatus(''); setFilterType(''); setFilterCustomer(''); setFilterFrom(''); setFilterTo(''); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        widthM: form.widthM ? Number(form.widthM) : undefined,
        heightM: form.heightM ? Number(form.heightM) : undefined,
        quantity: Number(form.quantity),
        desiredMarginPercent: Number(form.desiredMarginPercent),
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
      };
      await api.post('/projects', payload);
      toast('Projet créé avec succès');
      setShowForm(false);
      load();
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = async () => {
    const res = await api.get('/dashboard/export/projects', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url; a.download = 'projets.xlsx'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projets</h1>
          <p className="text-gray-500 text-sm mt-1">{filtered.length} / {projects.length} projet(s)</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportExcel}>
            <FileDown className="w-4 h-4" /> Excel
          </Button>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="w-4 h-4" /> Nouveau projet
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Select value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">Tous les types</option>
            {Object.entries(PROJECT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3 items-end">
          <Select value={filterCustomer} onChange={e => setFilterCustomer(e.target.value)}>
            <option value="">Tous les clients</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </Select>
          <Input label="Du" type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
          <div className="flex items-end gap-2">
            <Input label="Au" type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} className="flex-1" />
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="mb-0.5">
                <X className="w-4 h-4" /> Réinitialiser
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Formulaire création */}
      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 p-6 mb-4 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Nouveau projet</h2>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Client *" value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })} required>
              <option value="">-- Sélectionner un client --</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </Select>
            <Select label="Type d'ouvrage *" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              {Object.entries(PROJECT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Input label="Titre du projet *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required className="col-span-2" />
            <Input label="Largeur (m)" type="number" step="0.01" value={form.widthM} onChange={e => setForm({ ...form, widthM: e.target.value })} />
            <Input label="Hauteur (m)" type="number" step="0.01" value={form.heightM} onChange={e => setForm({ ...form, heightM: e.target.value })} />
            <Input label="Quantité" type="number" min="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
            <Input label="Marge souhaitée (%)" type="number" value={form.desiredMarginPercent} onChange={e => setForm({ ...form, desiredMarginPercent: e.target.value })} />
            <Input label="Date de livraison prévue" type="date" value={form.expectedDeliveryDate} onChange={e => setForm({ ...form, expectedDeliveryDate: e.target.value })} />
          </div>
          <div className="flex gap-3 mt-4">
            <Button type="submit" loading={loading}>Créer le projet</Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button>
          </div>
        </form>
      )}

      {/* Tableau */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-gray-500 text-xs uppercase">
              <th className="px-5 py-3">Référence</th>
              <th className="px-5 py-3">Projet / Client</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Statut</th>
              <th className="px-5 py-3 text-right">Devis</th>
              <th className="px-5 py-3 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(p => (
              <tr key={p.id} onClick={() => router.push(`/projects/${p.id}`)} className="hover:bg-blue-50 cursor-pointer transition-colors">
                <td className="px-5 py-3 font-mono text-xs text-gray-500">{p.reference}</td>
                <td className="px-5 py-3">
                  <p className="font-medium text-gray-900">{p.title}</p>
                  <p className="text-xs text-gray-400">{p.customer?.fullName}</p>
                </td>
                <td className="px-5 py-3 text-gray-600">{PROJECT_TYPE_LABELS[p.type]}</td>
                <td className="px-5 py-3"><Badge label={STATUS_LABELS[p.status]} className={STATUS_COLORS[p.status]} /></td>
                <td className="px-5 py-3 text-right font-medium">{fmt(p.estimatedPrice)}</td>
                <td className="px-5 py-3 text-right text-gray-400">{fmtDate(p.createdAt)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400">
                {hasFilters ? 'Aucun projet ne correspond aux filtres' : 'Aucun projet'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
