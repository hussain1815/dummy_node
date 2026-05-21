'use client';

import { useMemo, useState } from 'react';
import { CATEGORIES, convert, format, type UnitCategory } from '@/lib/units';

export function UnitConverter() {
  const [cat, setCat] = useState<UnitCategory>('length');
  const cur = useMemo(() => CATEGORIES.find((c) => c.id === cat)!, [cat]);
  const [from, setFrom] = useState(cur.units[0]);
  const [to, setTo] = useState(cur.units[1]);
  const [val, setVal] = useState('1');

  function changeCat(id: UnitCategory) {
    setCat(id);
    const next = CATEGORIES.find((c) => c.id === id)!;
    setFrom(next.units[0]);
    setTo(next.units[1] ?? next.units[0]);
  }

  const result = convert(cat, parseFloat(val), from, to);

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => changeCat(c.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              cat === c.id ? 'btn-brand py-1.5 px-3.5' : 'btn-ghost'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="card p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'rgb(var(--ink-mute))' }}>From</p>
            <div className="flex gap-2">
              <input
                type="number"
                value={val}
                onChange={(e) => setVal(e.target.value)}
                className="input-base flex-1"
              />
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="input-base">
                {cur.units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'rgb(var(--ink-mute))' }}>To</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={format(result)}
                readOnly
                className="input-base flex-1 font-semibold"
              />
              <select value={to} onChange={(e) => setTo(e.target.value)} className="input-base">
                {cur.units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm" style={{ color: 'rgb(var(--ink-mute))' }}>
          {val} {from} = <span className="font-semibold" style={{ color: 'rgb(var(--ink))' }}>{format(result)} {to}</span>
        </p>
      </div>
    </div>
  );
}
