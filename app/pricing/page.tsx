'use client';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { PricingItem } from '@/types';
import { fmt } from '@/lib/utils';
import { Plus, Pencil, Check, X } from 'lucide-react';

export default function PricingPage() {
  const [items, setItems] = useState<PricingItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', category: 'material', unit: '', ruleType: 'PER_SQM', unitPrice: '' });

  const load = () => api.get('/pricing-items').then(r => setItems(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/pricing-items', { ...form, unitPrice: Number(form.unitPrice) });
      setShowForm(false);
      setForm({ code: '', name: '', category: 'material', unit: '', ruleType: 'PER_SQM', unitPrice: '' });
      load();
    } finally {
      setLoading(false);
    }
  };

  const saveEdit = async (id: string) => {
    await api.patch(`/pricing-items/${id}`, { unitPrice: Number(editPrice) });
    setEditId(null);
    load();
  };

  const CATEGORIES: Record<string, string> = { material: 'Matière', labor: 'Main d\'œuvre', other: 'Autre' };
  const grouped = items.reduce<Record<string, PricingItem[]>>((acc, item) => {
    (acc[item.category] = acc[item.category] ?? []).push(item);
    return acc;
  }, {});

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Catalogue de prix</h1>
          <p className="text-sm text-gray-500 mt-1">Ces prix servent au calcul automatique des devis</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4" /> Ajouter</Button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Nouvel article</h2>
          <div className="grid grid-cols-3 gap-4">
            <Input label="Code *" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="ex: SHEET_M2" required />
            <Input label="Nom *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="col-span-2" />
            <Select label="Catégorie" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              <option value="material">Matière</option>
              <option value="labor">Main d'œuvre</option>
              <option value="other">Autre</option>
            </Select>
            <Input label="Unité *" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="m², ml, unité..." required />
            <Input label="Prix unitaire (FCFA) *" type="number" value={form.unitPrice} onChange={e => setForm({ ...form, unitPrice: e.target.value })} required />
          </div>
          <div className="flex gap-3 mt-4">
            <Button type="submit" loading={loading}>Enregistrer</Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button>
          </div>
        </form>
      )}

      <div className="space-y-6">
        {Object.entries(grouped).map(([cat, catItems]) => (
          <div key={cat} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="font-semibold text-gray-700">{CATEGORIES[cat] ?? cat}</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-xs uppercase">
                  <th className="px-5 py-2 text-left">Code</th>
                  <th className="px-5 py-2 text-left">Désignation</th>
                  <th className="px-5 py-2 text-left">Unité</th>
                  <th className="px-5 py-2 text-right">Prix unitaire</th>
                  <th className="px-5 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {catItems.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-5 py-2.5 font-mono text-xs text-gray-500">{item.code}</td>
                    <td className="px-5 py-2.5 text-gray-800">{item.name}</td>
                    <td className="px-5 py-2.5 text-gray-500">{item.unit}</td>
                    <td className="px-5 py-2.5 text-right">
                      {editId === item.id ? (
                        <input
                          type="number"
                          value={editPrice}
                          onChange={e => setEditPrice(e.target.value)}
                          className="w-32 border border-blue-400 rounded px-2 py-1 text-right text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                          autoFocus
                        />
                      ) : (
                        <span className="font-semibold">{fmt(item.unitPrice)}</span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      {editId === item.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => saveEdit(item.id)} className="text-green-600 hover:text-green-700"><Check className="w-4 h-4" /></button>
                          <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                        </div>
                      ) : (
                        <button onClick={() => { setEditId(item.id); setEditPrice(item.unitPrice); }} className="text-gray-400 hover:text-blue-600">
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
