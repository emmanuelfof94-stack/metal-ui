'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { Project, Quote } from '@/types';
import { PROJECT_TYPE_LABELS, STATUS_LABELS, STATUS_COLORS, fmt, fmtDate } from '@/lib/utils';
import { ArrowLeft, Zap, CheckCircle, FileDown, Send, Plus, Trash2 } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [generating, setGenerating] = useState(false);
  const [newStatus, setNewStatus] = useState('');

  const load = async () => {
    const [pRes, qRes] = await Promise.all([
      api.get(`/projects/${id}`),
      api.get(`/projects/${id}/quotes`),
    ]);
    setProject(pRes.data);
    setQuotes(qRes.data);
  };

  useEffect(() => { load(); }, [id]);

  const generateQuote = async () => {
    setGenerating(true);
    try {
      await api.post('/quotes/generate', { projectId: id });
      toast('Devis généré avec succès');
      load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Erreur lors de la génération', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const changeStatus = async () => {
    if (!newStatus) return;
    try {
      await api.patch(`/projects/${id}/status`, { status: newStatus });
      toast('Statut mis à jour');
      load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Changement de statut impossible', 'error');
    }
  };

  const acceptQuote = async (quoteId: string) => {
    try {
      await api.patch(`/quotes/${quoteId}/status`, { status: 'ACCEPTED' });
      toast('Devis accepté');
      load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Erreur', 'error');
    }
  };

  const sendQuote = async (quoteId: string) => {
    try {
      await api.patch(`/quotes/${quoteId}/status`, { status: 'SENT' });
      toast('Devis marqué comme envoyé');
      load();
    } catch (err: any) {
      toast(err.response?.data?.message || 'Erreur', 'error');
    }
  };

  const downloadPdf = async (quoteId: string, ref: string, version: number) => {
    const res = await api.get(`/quotes/${quoteId}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `devis-${ref}-v${version}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDoc = async (endpoint: string, filename: string) => {
    const res = await api.get(`/projects/${id}/${endpoint}`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [actualCost, setActualCost] = useState('');
  const [savingCost, setSavingCost] = useState(false);

  const [addingLine, setAddingLine] = useState<string | null>(null);
  const [newLine, setNewLine] = useState({ label: '', category: 'material', unit: 'U', quantity: '1', unitPrice: '' });

  const addLine = async (quoteId: string) => {
    if (!newLine.label || !newLine.unitPrice) return;
    await api.post(`/quotes/${quoteId}/lines`, {
      label: newLine.label,
      category: newLine.category,
      unit: newLine.unit,
      quantity: Number(newLine.quantity),
      unitPrice: Number(newLine.unitPrice),
    });
    setAddingLine(null);
    setNewLine({ label: '', category: 'material', unit: 'U', quantity: '1', unitPrice: '' });
    load();
  };

  const removeLine = async (quoteId: string, lineId: string) => {
    if (!confirm('Supprimer cette ligne ?')) return;
    await api.delete(`/quotes/${quoteId}/lines/${lineId}`);
    load();
  };

  const saveActualCost = async () => {
    setSavingCost(true);
    try {
      await api.patch(`/projects/${id}/actual-cost`, { actualCost: Number(actualCost) });
      toast('Coût réel enregistré');
      load();
      setActualCost('');
    } finally {
      setSavingCost(false);
    }
  };

  if (!project) return <AppShell><div className="text-gray-400">Chargement...</div></AppShell>;

  const activeQuote = quotes.find(q => q.status === 'ACCEPTED') ?? quotes[0];

  return (
    <AppShell>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/projects')} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{project.title}</h1>
          <p className="text-sm text-gray-500">{project.reference} · {project.customer?.fullName}</p>
        </div>
        <Badge label={STATUS_LABELS[project.status]} className={STATUS_COLORS[project.status]} />
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Type</p>
          <p className="font-semibold text-gray-800">{PROJECT_TYPE_LABELS[project.type]}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Dimensions</p>
          <p className="font-semibold text-gray-800">
            {project.widthM ? `${project.widthM}m × ${project.heightM}m` : '—'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Livraison prévue</p>
          <p className="font-semibold text-gray-800">{fmtDate(project.expectedDeliveryDate)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-1">Coût réel</p>
          {project.actualCost ? (
            <p className="font-semibold text-gray-800">{fmt(project.actualCost)}</p>
          ) : (
            <div className="flex items-center gap-1 mt-1">
              <input
                type="number"
                value={actualCost}
                onChange={e => setActualCost(e.target.value)}
                placeholder="Saisir..."
                className="w-24 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
              />
              <Button size="sm" loading={savingCost} onClick={saveActualCost} disabled={!actualCost}>✓</Button>
            </div>
          )}
        </div>
      </div>

      {/* Changer statut */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex items-center gap-3">
        <p className="text-sm font-medium text-gray-700 mr-2">Changer le statut :</p>
        <Select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="w-56">
          <option value="">-- Sélectionner --</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Button size="sm" onClick={changeStatus} disabled={!newStatus}>Appliquer</Button>
      </div>

      {/* Documents */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex items-center gap-3">
        <p className="text-sm font-medium text-gray-700 mr-2">Documents :</p>
        <Button size="sm" variant="secondary" onClick={() => downloadDoc('bon-commande', `bon-commande-${project.reference}.pdf`)}>
          <FileDown className="w-3.5 h-3.5" /> Bon de commande
        </Button>
        <Button size="sm" variant="secondary" onClick={() => downloadDoc('bon-livraison', `bon-livraison-${project.reference}.pdf`)}>
          <FileDown className="w-3.5 h-3.5" /> Bon de livraison
        </Button>
      </div>

      {/* Devis */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Devis</h2>
          <Button size="sm" onClick={generateQuote} loading={generating}>
            <Zap className="w-3.5 h-3.5" /> Générer un devis
          </Button>
        </div>

        {quotes.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400 text-sm">Aucun devis généré</div>
        ) : (
          quotes.map(q => (
            <div key={q.id} className="px-6 py-4 border-b border-gray-100 last:border-0">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="font-medium text-gray-800">Devis v{q.version}</span>
                  <Badge
                    label={q.status}
                    className={`ml-2 ${q.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-blue-700">{fmt(q.totalAmount)}</span>
                  {q.status === 'DRAFT' && (
                    <Button size="sm" variant="secondary" onClick={() => sendQuote(q.id)}>
                      <Send className="w-3.5 h-3.5" /> Envoyer
                    </Button>
                  )}
                  {(q.status === 'DRAFT' || q.status === 'SENT') && (
                    <Button size="sm" variant="secondary" onClick={() => acceptQuote(q.id)}>
                      <CheckCircle className="w-3.5 h-3.5" /> Accepter
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => downloadPdf(q.id, project.reference, q.version)}>
                    <FileDown className="w-3.5 h-3.5" /> PDF
                  </Button>
                </div>
              </div>
              <table className="w-full text-xs text-gray-600">
                <thead>
                  <tr className="text-gray-400 uppercase">
                    <th className="text-left py-1">Désignation</th>
                    <th className="text-right py-1">Qté</th>
                    <th className="text-right py-1">P.U.</th>
                    <th className="text-right py-1">Total</th>
                    {q.status === 'DRAFT' && <th className="py-1 w-6" />}
                  </tr>
                </thead>
                <tbody>
                  {q.lines.map(l => (
                    <tr key={l.id} className="border-t border-gray-100">
                      <td className="py-1">
                        {l.label} <span className="text-gray-400">({l.unit})</span>
                        {!l.computed && <span className="ml-1 text-blue-400 text-[10px]">manuel</span>}
                      </td>
                      <td className="text-right py-1">{Number(l.quantity).toLocaleString('fr-FR')}</td>
                      <td className="text-right py-1">{Number(l.unitPrice).toLocaleString('fr-FR')}</td>
                      <td className="text-right py-1 font-medium">{Number(l.totalPrice).toLocaleString('fr-FR')}</td>
                      {q.status === 'DRAFT' && (
                        <td className="py-1 pl-2">
                          <button onClick={() => removeLine(q.id, l.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  <tr className="border-t-2 border-gray-300 font-semibold text-gray-800">
                    <td colSpan={q.status === 'DRAFT' ? 4 : 3} className="py-1">Marge ({q.marginPercent}%)</td>
                    <td className="text-right py-1">{fmt(q.marginAmount)}</td>
                  </tr>
                  <tr className="font-bold text-blue-700 text-sm">
                    <td colSpan={q.status === 'DRAFT' ? 4 : 3} className="py-1">TOTAL</td>
                    <td className="text-right py-1">{fmt(q.totalAmount)}</td>
                  </tr>
                </tbody>
              </table>

              {q.status === 'DRAFT' && (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  {addingLine === q.id ? (
                    <div className="grid grid-cols-5 gap-2 items-end">
                      <input value={newLine.label} onChange={e => setNewLine({ ...newLine, label: e.target.value })} placeholder="Désignation *"
                        className="col-span-2 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400" />
                      <select value={newLine.category} onChange={e => setNewLine({ ...newLine, category: e.target.value })}
                        className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none">
                        <option value="material">Matériau</option>
                        <option value="labor">Main d'œuvre</option>
                        <option value="other">Autre</option>
                      </select>
                      <div className="flex gap-1">
                        <input value={newLine.quantity} onChange={e => setNewLine({ ...newLine, quantity: e.target.value })} placeholder="Qté" type="number" min="0"
                          className="w-16 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none" />
                        <input value={newLine.unitPrice} onChange={e => setNewLine({ ...newLine, unitPrice: e.target.value })} placeholder="P.U. *" type="number" min="0"
                          className="w-24 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none" />
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => addLine(q.id)}>Ajouter</Button>
                        <Button size="sm" variant="ghost" onClick={() => setAddingLine(null)}>✕</Button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setAddingLine(q.id)} className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700">
                      <Plus className="w-3.5 h-3.5" /> Ajouter une ligne manuelle
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Paiements */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Paiements</h2>
          <Button size="sm" variant="secondary" onClick={() => router.push(`/payments?projectId=${id}`)}>
            Ajouter un paiement
          </Button>
        </div>
        {(project.payments ?? []).length === 0 ? (
          <div className="px-6 py-8 text-center text-gray-400 text-sm">Aucun paiement enregistré</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {(project.payments ?? []).map(p => (
              <div key={p.id} className="px-6 py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-gray-800">{fmt(p.amount)}</p>
                  <p className="text-xs text-gray-400">{p.method} · {fmtDate(p.paidAt)}</p>
                </div>
                {p.reference && <p className="text-xs text-gray-400">{p.reference}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
