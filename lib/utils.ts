export const PROJECT_TYPE_LABELS: Record<string, string> = {
  DOOR: 'Porte',
  GATE: 'Portail',
  WINDOW_GRILL: 'Fenêtre / Grille',
  ROOF_FRAME: 'Charpente',
  METAL_BOX: 'Caisse / Kiosque',
  CUSTOM: 'Ouvrage spécial',
};

export const STATUS_LABELS: Record<string, string> = {
  LEAD: 'Prospect',
  MEASUREMENT_PENDING: 'Métrage en attente',
  QUOTE_DRAFT: 'Devis en cours',
  QUOTE_SENT: 'Devis envoyé',
  QUOTE_ACCEPTED: 'Devis accepté',
  IN_PRODUCTION: 'En production',
  READY_FOR_DELIVERY: 'Prêt à livrer',
  DELIVERED: 'Livré',
  CLOSED: 'Clôturé',
  CANCELLED: 'Annulé',
};

export const STATUS_COLORS: Record<string, string> = {
  LEAD: 'bg-gray-100 text-gray-700',
  MEASUREMENT_PENDING: 'bg-yellow-100 text-yellow-700',
  QUOTE_DRAFT: 'bg-blue-100 text-blue-700',
  QUOTE_SENT: 'bg-indigo-100 text-indigo-700',
  QUOTE_ACCEPTED: 'bg-green-100 text-green-700',
  IN_PRODUCTION: 'bg-orange-100 text-orange-700',
  READY_FOR_DELIVERY: 'bg-teal-100 text-teal-700',
  DELIVERED: 'bg-emerald-100 text-emerald-700',
  CLOSED: 'bg-slate-100 text-slate-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Espèces',
  BANK_TRANSFER: 'Virement',
  MOBILE_MONEY: 'Mobile Money',
  CHEQUE: 'Chèque',
  OTHER: 'Autre',
};

export const fmt = (n: string | number | undefined) =>
  n === undefined || n === null
    ? '—'
    : Number(n).toLocaleString('fr-FR') + ' FCFA';

export const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('fr-FR') : '—';
