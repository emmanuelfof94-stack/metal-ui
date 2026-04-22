'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { Quote } from '@/types';
import { fmt, fmtDate } from '@/lib/utils';
import { FileDown, CheckCircle, Send } from 'lucide-react';

const QUOTE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Brouillon',
  SENT: 'Envoyé',
  ACCEPTED: 'Accepté',
  REJECTED: 'Refusé',
  EXPIRED: 'Expiré',
};

const QUOTE_STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  SENT: 'bg-blue-100 text-blue-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  EXPIRED: 'bg-yellow-100 text-yellow-700',
};

export default function QuotesPage() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [filter, setFilter] = useState('');

  const load = () => api.get('/quotes').then(r => setQuotes(r.data));
  useEffect(() => { load(); }, []);

  const filtered = filter ? quotes.filter(q => q.status === filter) : quotes;

  const downloadPdf = async (quoteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await api.get(`/quotes/${quoteId}/pdf`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `devis-${quoteId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const changeStatus = async (quoteId: string, status: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.patch(`/quotes/${quoteId}/status`, { status });
      load();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur');
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Devis</h1>
          <p className="text-gray-500 text-sm mt-1">{filtered.length} devis</p>
        </div>
        <Select value={filter} onChange={e => setFilter(e.target.value)} className="w-44">
          <option value="">Tous les statuts</option>
          {Object.entries(QUOTE_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map(q => (
          <div
            key={q.id}
            onClick={() => router.push(`/quotes/${q.id}`)}
            className="bg-white rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 cursor-pointer transition-colors"
          >
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-semibold text-gray-900">{q.project?.title}</p>
                    <Badge label={`v${q.version}`} className="bg-slate-100 text-slate-600 text-xs" />
                    <Badge label={QUOTE_STATUS_LABELS[q.status]} className={QUOTE_STATUS_COLORS[q.status]} />
                  </div>
                  <p className="text-sm text-gray-500">
                    {q.project?.customer?.fullName} · {q.project?.reference} · {fmtDate(q.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-blue-700">{fmt(q.totalAmount)}</span>
                <div className="flex items-center gap-2">
                  {q.status === 'DRAFT' && (
                    <Button size="sm" variant="secondary" onClick={e => changeStatus(q.id, 'SENT', e)}>
                      <Send className="w-3.5 h-3.5" /> Envoyer
                    </Button>
                  )}
                  {(q.status === 'DRAFT' || q.status === 'SENT') && (
                    <Button size="sm" variant="secondary" onClick={e => changeStatus(q.id, 'ACCEPTED', e)}>
                      <CheckCircle className="w-3.5 h-3.5" /> Accepter
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={e => downloadPdf(q.id, e)}>
                    <FileDown className="w-3.5 h-3.5" /> PDF
                  </Button>
                </div>
              </div>
            </div>

            {/* Résumé lignes */}
            <div className="px-6 pb-4 grid grid-cols-3 gap-3 text-xs text-gray-500">
              <div className="bg-gray-50 rounded-lg px-3 py-2">
                <span className="font-medium text-gray-700">Matériaux</span>
                <span className="float-right">{fmt(q.subtotalMaterial)}</span>
              </div>
              <div className="bg-gray-50 rounded-lg px-3 py-2">
                <span className="font-medium text-gray-700">Main d'œuvre</span>
                <span className="float-right">{fmt(q.subtotalLabor)}</span>
              </div>
              <div className="bg-gray-50 rounded-lg px-3 py-2">
                <span className="font-medium text-gray-700">Marge {q.marginPercent}%</span>
                <span className="float-right">{fmt(q.marginAmount)}</span>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400 text-sm">
            {filter ? 'Aucun devis avec ce statut' : 'Aucun devis généré'}
          </div>
        )}
      </div>
    </AppShell>
  );
}
