'use client';
import { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';

const OPERATORS = [
  { key: 'wave',   label: 'Wave',         color: 'bg-blue-500',   textColor: 'text-white',  border: 'border-blue-500'  },
  { key: 'orange', label: 'Orange Money', color: 'bg-orange-500', textColor: 'text-white',  border: 'border-orange-500' },
  { key: 'mtn',    label: 'MTN MoMo',     color: 'bg-yellow-400', textColor: 'text-gray-900', border: 'border-yellow-400' },
];

const STORAGE_KEY = 'mobile_money_phones';

function loadPhones(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

interface Props {
  amount: string;
}

export function MobileMoneyQR({ amount }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    setPhones(loadPhones());
  }, []);

  const savePhone = (op: string) => {
    const updated = { ...phones, [op]: editValue.trim() };
    setPhones(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setEditing(null);
  };

  const qrValue = (op: string) => {
    const phone = phones[op] ?? '';
    const amt = amount ? `&amount=${amount}` : '';
    return `${op}://pay?to=${phone}${amt}`;
  };

  return (
    <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
      <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Choisir l'opérateur Mobile Money</p>
      <div className="flex gap-2 mb-4">
        {OPERATORS.map(op => (
          <button
            key={op.key}
            type="button"
            onClick={() => setSelected(selected === op.key ? null : op.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-all ${
              selected === op.key
                ? `${op.color} ${op.textColor} ${op.border}`
                : `bg-white text-gray-600 border-gray-200 hover:border-gray-400`
            }`}
          >
            {op.label}
          </button>
        ))}
      </div>

      {selected && (
        <div className="flex flex-col items-center gap-4">
          {phones[selected] ? (
            <>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <QRCode value={qrValue(selected)} size={180} />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-800">{OPERATORS.find(o => o.key === selected)?.label}</p>
                <p className="text-sm text-gray-500">{phones[selected]}</p>
                {amount && <p className="text-base font-bold text-blue-700 mt-1">{Number(amount).toLocaleString('fr-FR')} FCFA</p>}
              </div>
              <button
                type="button"
                onClick={() => { setEditing(selected); setEditValue(phones[selected]); }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                Modifier le numéro
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs">
              <p className="text-sm text-gray-500">Entrez votre numéro {OPERATORS.find(o => o.key === selected)?.label}</p>
              <input
                type="tel"
                placeholder="ex: +225 07 00 00 00 00"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                type="button"
                onClick={() => savePhone(selected)}
                disabled={!editValue.trim()}
                className="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-semibold disabled:opacity-40 hover:bg-blue-700"
              >
                Enregistrer et afficher le QR
              </button>
            </div>
          )}

          {editing === selected && (
            <div className="flex flex-col items-center gap-2 w-full max-w-xs mt-2">
              <input
                type="tel"
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                className="w-full border border-blue-400 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <div className="flex gap-2 w-full">
                <button type="button" onClick={() => savePhone(selected)}
                  className="flex-1 bg-blue-600 text-white rounded-lg py-1.5 text-sm font-semibold hover:bg-blue-700">
                  Enregistrer
                </button>
                <button type="button" onClick={() => setEditing(null)}
                  className="flex-1 bg-gray-100 text-gray-600 rounded-lg py-1.5 text-sm hover:bg-gray-200">
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
