'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/Card';
import api from '@/lib/api';
import { DashboardSummary } from '@/types';
import { fmt } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Clock, Wallet, CheckCircle, FileDown } from 'lucide-react';

interface Alert { type: string; message: string; projectId: string; reference: string; }
interface ProfitRow { id: string; reference: string; title: string; estimated: number; revenue: number; cost: number; profit: number; marginPercent: number; }

const ALERT_STYLES: Record<string, { icon: typeof AlertTriangle; bg: string; text: string }> = {
  deposit: { icon: Wallet, bg: 'bg-orange-50 border-orange-200', text: 'text-orange-700' },
  overdue:  { icon: Clock, bg: 'bg-red-50 border-red-200', text: 'text-red-700' },
  cost:     { icon: AlertTriangle, bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [profitability, setProfitability] = useState<ProfitRow[]>([]);

  useEffect(() => {
    api.get('/dashboard/summary').then(r => setSummary(r.data));
    api.get('/dashboard/alerts').then(r => setAlerts(r.data));
    api.get('/dashboard/profitability').then(r => setProfitability(r.data));
  }, []);

  const exportExcel = async (endpoint: string, filename: string) => {
    const res = await api.get(`/dashboard/export/${endpoint}`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-gray-500 text-sm mt-1">Vue d'ensemble de votre activité</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => exportExcel('projects', 'projets.xlsx')}>
            <FileDown className="w-4 h-4" /> Projets
          </Button>
          <Button variant="secondary" size="sm" onClick={() => exportExcel('payments', 'paiements.xlsx')}>
            <FileDown className="w-4 h-4" /> Paiements
          </Button>
          <Button variant="secondary" size="sm" onClick={() => exportExcel('rentabilite', 'rentabilite.xlsx')}>
            <FileDown className="w-4 h-4" /> Rentabilité
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Projets en cours" value={summary ? String(summary.projectsInProgress) : '—'} color="blue" />
        <StatCard label="CA signé" value={summary ? fmt(summary.totalSigned) : '—'} color="green" />
        <StatCard label="Encaissé" value={summary ? fmt(summary.totalCollected) : '—'} color="green" />
        <StatCard label="Reste à encaisser" value={summary ? fmt(summary.totalRemaining) : '—'} color="orange" />
      </div>

      {/* Alertes */}
      {alerts.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            Alertes ({alerts.length})
          </h2>
          <div className="space-y-2">
            {alerts.map((a, i) => {
              const style = ALERT_STYLES[a.type] ?? ALERT_STYLES.cost;
              const Icon = style.icon;
              return (
                <div
                  key={i}
                  onClick={() => router.push(`/projects/${a.projectId}`)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer hover:opacity-80 transition-opacity ${style.bg}`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${style.text}`} />
                  <div className="flex-1 min-w-0">
                    <span className={`font-medium text-sm ${style.text}`}>{a.reference}</span>
                    <span className="text-sm text-gray-600 ml-2">— {a.message}</span>
                  </div>
                  <span className="text-xs text-gray-400">Voir le projet →</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rentabilité */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Rentabilité par projet clôturé</h2>
          {profitability.length > 0 && (
            <div className="flex items-center gap-1 text-sm text-green-600">
              <CheckCircle className="w-4 h-4" />
              {profitability.filter(p => p.marginPercent > 0).length} / {profitability.length} rentables
            </div>
          )}
        </div>
        {profitability.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400 text-sm">Aucun projet clôturé pour l'instant</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-gray-500 text-xs uppercase">
                  <th className="px-5 py-3">Référence</th>
                  <th className="px-5 py-3">Projet</th>
                  <th className="px-5 py-3 text-right">Devis</th>
                  <th className="px-5 py-3 text-right">Coût réel</th>
                  <th className="px-5 py-3 text-right">Encaissé</th>
                  <th className="px-5 py-3 text-right">Bénéfice</th>
                  <th className="px-5 py-3 text-right">Marge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {profitability.map(p => (
                  <tr key={p.id} onClick={() => router.push(`/projects/${p.id}`)} className="hover:bg-gray-50 cursor-pointer">
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{p.reference}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{p.title}</td>
                    <td className="px-5 py-3 text-right text-gray-600">{fmt(p.estimated)}</td>
                    <td className="px-5 py-3 text-right text-gray-600">{p.cost > 0 ? fmt(p.cost) : <span className="text-gray-300 italic">non saisi</span>}</td>
                    <td className="px-5 py-3 text-right">{fmt(p.revenue)}</td>
                    <td className={`px-5 py-3 text-right font-semibold ${p.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{fmt(p.profit)}</td>
                    <td className="px-5 py-3 text-right">
                      <span className={`font-bold ${p.marginPercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>{p.marginPercent}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
