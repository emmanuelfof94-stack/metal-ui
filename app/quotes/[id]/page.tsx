'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/api';
import { Quote } from '@/types';
import { fmt, fmtDate } from '@/lib/utils';
import { ArrowLeft, FileDown, Send, CheckCircle, Plus, Trash2, ExternalLink } from 'lucide-react';

const QUOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Brouillon', SENT: 'Envoyé', ACCEPTED: 'Accepté', REJECTED: 'Refusé', EXPIRED: 'Expiré',
};
const QUOTE_STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  SENT: 'bg-blue-100 text-blue-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  EXPIRED: 'bg-yellow-100 text-yellow-700',
};

export default function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);

  const [addingLine, setAddingLine] = useState(false);
  const [newLine, setNewLine] = useState({ label: '', category: 'material', unit: 'U', quantity: '1', unitPrice: '' });
  const [editingQty, setEditingQty] = useState<{ lineId: string; value: string } | null>(null);

  const load = async () => {
    const res = await api.get(`/quotes/${id}`);
    setQuote(res.data);
  };

  useEffect(() => { load(); }, [id]);

  const changeStatus = async (status: string) => {
    try {
      await api.patch(`/quotes/${id}/status`, { status });
      load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    }
  };

  const downloadPdf = async () => {
    if (!quote) return;
    const res = await api.get(`/quotes/${id}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `devis-${quote.project?.reference}-v${quote.version}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addLine = async () => {
    if (!newLine.label || !newLine.unitPrice) return;
    await api.post(`/quotes/${id}/lines`, {
      label: newLine.label,
      category: newLine.category,
      unit: newLine.unit,
      quantity: Number(newLine.quantity),
      unitPrice: Number(newLine.unitPrice),
    });
    setAddingLine(false);
    setNewLine({ label: '', category: 'material', unit: 'U', quantity: '1', unitPrice: '' });
    load();
  };

  const removeLine = async (lineId: string) => {
    if (!confirm('Supprimer cette ligne ?')) return;
    await api.delete(`/quotes/${id}/lines/${lineId}`);
    load();
  };

  const saveQty = async (lineId: string, value: string) => {
    const qty = parseFloat(value);
    if (!isNaN(qty) && qty > 0) {
      await api.patch(`/quotes/${id}/lines/${lineId}`, { quantity: qty });
      load();
    }
    setEditingQty(null);
  };

  if (!quote) return <AppShell><div className="text-gray-400">Chargement...</div></AppShell>;

  return (
    <AppShell>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900">Devis v{quote.version}</h1>
            <Badge label={QUOTE_STATUS_LABELS[quote.status]} className={QUOTE_STATUS_COLORS[quote.status]} />
          </div>
          <p className="text-sm text-gray-500">{quote.project?.reference} · {quote.project?.customer?.fullName} · {fmtDate(quote.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.push(`/projects/${quote.projectId}`)}>
            <ExternalLink className="w-4 h-4" /> Voir le projet
          </Button>
          {quote.status === 'DRAFT' && (
            <Button variant="secondary" size="sm" onClick={() => changeStatus('SENT')}>
              <Send className="w-3.5 h-3.5" /> Envoyer
            </Button>
          )}
          {(quote.status === 'DRAFT' || quote.status === 'SENT') && (
            <Button variant="secondary" size="sm" onClick={() => changeStatus('ACCEPTED')}>
              <CheckCircle className="w-3.5 h-3.5" /> Accepter
            </Button>
          )}
          <Button size="sm" onClick={downloadPdf}>
            <FileDown className="w-4 h-4" /> Télécharger PDF
          </Button>
        </div>
      </div>

      {/* Récapitulatif financier */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Matériaux</p>
          <p className="font-bold text-gray-800">{fmt(quote.subtotalMaterial)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Main d'œuvre</p>
          <p className="font-bold text-gray-800">{fmt(quote.subtotalLabor)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Marge ({quote.marginPercent}%)</p>
          <p className="font-bold text-gray-800">{fmt(quote.marginAmount)}</p>
        </div>
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
          <p className="text-xs text-blue-400 mb-1">Total TTC</p>
          <p className="text-xl font-bold text-blue-700">{fmt(quote.totalAmount)}</p>
        </div>
      </div>

      {/* Lignes du devis */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Détail des lignes</h2>
          {quote.status === 'DRAFT' && !addingLine && (
            <button onClick={() => setAddingLine(true)} className="flex items-center gap-1 text-sm text-blue-500 hover:text-blue-700">
              <Plus className="w-4 h-4" /> Ajouter une ligne
            </button>
          )}
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
              <th className="px-5 py-3 text-left">Désignation</th>
              <th className="px-5 py-3 text-left">Catégorie</th>
              <th className="px-5 py-3 text-right">Qté</th>
              <th className="px-5 py-3 text-right">P.U. (FCFA)</th>
              <th className="px-5 py-3 text-right">Total (FCFA)</th>
              {quote.status === 'DRAFT' && <th className="px-3 py-3 w-8" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {quote.lines.map(l => (
              <tr key={l.id} className={l.computed ? '' : 'bg-blue-50/30'}>
                <td className="px-5 py-3">
                  {l.label} <span className="text-gray-400 text-xs">({l.unit})</span>
                  {!l.computed && <span className="ml-2 text-[10px] text-blue-500 bg-blue-100 px-1 rounded">manuel</span>}
                </td>
                <td className="px-5 py-3 text-gray-500 capitalize">{l.category}</td>
                <td className="px-5 py-3 text-right">
                  {quote.status === 'DRAFT' ? (
                    editingQty?.lineId === l.id ? (
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        autoFocus
                        value={editingQty.value}
                        onChange={e => setEditingQty({ lineId: l.id, value: e.target.value })}
                        onBlur={() => saveQty(l.id, editingQty.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveQty(l.id, editingQty.value); if (e.key === 'Escape') setEditingQty(null); }}
                        className="w-20 text-right border border-blue-400 rounded px-1 py-0.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                      />
                    ) : (
                      <span
                        onClick={() => setEditingQty({ lineId: l.id, value: String(Number(l.quantity)) })}
                        className="cursor-pointer hover:bg-blue-50 hover:text-blue-700 rounded px-1 py-0.5 transition-colors"
                        title="Cliquer pour modifier"
                      >
                        {Number(l.quantity).toLocaleString('fr-FR')}
                      </span>
                    )
                  ) : (
                    Number(l.quantity).toLocaleString('fr-FR')
                  )}
                </td>
                <td className="px-5 py-3 text-right">{Number(l.unitPrice).toLocaleString('fr-FR')}</td>
                <td className="px-5 py-3 text-right font-medium">{Number(l.totalPrice).toLocaleString('fr-FR')}</td>
                {quote.status === 'DRAFT' && (
                  <td className="px-3 py-3">
                    <button onClick={() => removeLine(l.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-gray-200">
            <tr className="font-semibold text-gray-700">
              <td colSpan={quote.status === 'DRAFT' ? 4 : 3} className="px-5 py-3">Marge ({quote.marginPercent}%)</td>
              <td className="px-5 py-3 text-right">{fmt(quote.marginAmount)}</td>
              {quote.status === 'DRAFT' && <td />}
            </tr>
            <tr className="font-bold text-blue-700 text-base bg-blue-50">
              <td colSpan={quote.status === 'DRAFT' ? 4 : 3} className="px-5 py-3">TOTAL</td>
              <td className="px-5 py-3 text-right">{fmt(quote.totalAmount)}</td>
              {quote.status === 'DRAFT' && <td />}
            </tr>
          </tfoot>
        </table>

        {addingLine && (
          <div className="px-5 py-4 border-t border-blue-100 bg-blue-50/40">
            <p className="text-xs font-semibold text-gray-600 mb-2">Nouvelle ligne manuelle</p>
            <div className="grid grid-cols-6 gap-2 items-end">
              <input value={newLine.label} onChange={e => setNewLine({ ...newLine, label: e.target.value })} placeholder="Désignation *"
                className="col-span-2 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              <select value={newLine.category} onChange={e => setNewLine({ ...newLine, category: e.target.value })}
                className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none">
                <option value="material">Matériau</option>
                <option value="labor">Main d'œuvre</option>
                <option value="other">Autre</option>
              </select>
              <input value={newLine.unit} onChange={e => setNewLine({ ...newLine, unit: e.target.value })} placeholder="Unité"
                className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none" />
              <input value={newLine.quantity} onChange={e => setNewLine({ ...newLine, quantity: e.target.value })} placeholder="Qté" type="number" min="0"
                className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none" />
              <input value={newLine.unitPrice} onChange={e => setNewLine({ ...newLine, unitPrice: e.target.value })} placeholder="Prix unitaire *" type="number" min="0"
                className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none" />
            </div>
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={addLine}>Ajouter</Button>
              <Button size="sm" variant="secondary" onClick={() => setAddingLine(false)}>Annuler</Button>
            </div>
          </div>
        )}
      </div>

      {/* Notes */}
      {quote.notes && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-2 text-sm">Notes</h2>
          <p className="text-sm text-gray-600">{quote.notes}</p>
        </div>
      )}
    </AppShell>
  );
}
