'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { Project, Payment } from '@/types';
import { fmt, fmtDate, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { Plus, FileDown } from 'lucide-react';
import { toast } from '@/components/ui/Toast';
import { MobileMoneyQR } from '@/components/ui/MobileMoneyQR';

function PaymentsContent() {
  const searchParams = useSearchParams();
  const defaultProjectId = searchParams.get('projectId') ?? '';
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [balance, setBalance] = useState<{ payments: Payment[]; totalPaid: number; totalDue: number; balance: number } | null>(null);
  const [showForm, setShowForm] = useState(!!defaultProjectId);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ amount: '', method: 'CASH', reference: '', note: '' });

  useEffect(() => {
    api.get('/projects').then(r => setProjects(r.data));
  }, []);

  useEffect(() => {
    if (projectId) {
      api.get(`/projects/${projectId}/payments`).then(r => setBalance(r.data));
    }
  }, [projectId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/payments', {
        projectId,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference || undefined,
        note: form.note || undefined,
      });
      toast('Paiement enregistré');
      setForm({ amount: '', method: 'CASH', reference: '', note: '' });
      api.get(`/projects/${projectId}/payments`).then(r => setBalance(r.data));
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = async () => {
    const res = await api.get('/dashboard/export/payments', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url; a.download = 'paiements.xlsx'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Paiements</h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportExcel}><FileDown className="w-4 h-4" /> Excel</Button>
          <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4" /> Enregistrer un paiement</Button>
        </div>
      </div>

      <div className="mb-4">
        <Select label="Sélectionner un projet" value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">-- Choisir un projet --</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.reference} · {p.title}</option>)}
        </Select>
      </div>

      {balance && projectId && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">Montant dû</p>
            <p className="text-xl font-bold text-gray-800">{fmt(balance.totalDue)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">Encaissé</p>
            <p className="text-xl font-bold text-green-600">{fmt(balance.totalPaid)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">Reste à payer</p>
            <p className={`text-xl font-bold ${balance.balance > 0 ? 'text-orange-600' : 'text-green-600'}`}>
              {fmt(balance.balance)}
            </p>
          </div>
        </div>
      )}

      {showForm && projectId && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Nouveau paiement</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Montant (FCFA) *" type="number" min="0" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
            <Select label="Mode de paiement *" value={form.method} onChange={e => setForm({ ...form, method: e.target.value })}>
              {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Input label="Référence" value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} placeholder="N° reçu, chèque..." />
            <Input label="Note" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
          </div>
          {form.method === 'MOBILE_MONEY' && <MobileMoneyQR amount={form.amount} />}
          <Button type="submit" loading={loading} className="mt-4">Enregistrer</Button>
        </form>
      )}

      {balance && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Historique des paiements</h2>
          </div>
          {balance.payments.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-400 text-sm">Aucun paiement</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <th className="px-5 py-3 text-left">Date</th>
                  <th className="px-5 py-3 text-left">Mode</th>
                  <th className="px-5 py-3 text-left">Référence</th>
                  <th className="px-5 py-3 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {balance.payments.map(p => (
                  <tr key={p.id}>
                    <td className="px-5 py-3">{fmtDate(p.paidAt)}</td>
                    <td className="px-5 py-3">{PAYMENT_METHOD_LABELS[p.method]}</td>
                    <td className="px-5 py-3 text-gray-400">{p.reference || '—'}</td>
                    <td className="px-5 py-3 text-right font-semibold text-green-600">{fmt(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense>
      <PaymentsContent />
    </Suspense>
  );
}
