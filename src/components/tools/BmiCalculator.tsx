'use client';

import { useMemo, useState } from 'react';

type System = 'metric' | 'imperial';
type Gender = 'male' | 'female' | 'other';

function category(bmi: number): { label: string; color: string } {
  if (!Number.isFinite(bmi) || bmi <= 0) return { label: '—', color: '#94a3b8' };
  if (bmi < 18.5)  return { label: 'Underweight', color: '#0ea5e9' };
  if (bmi < 25)    return { label: 'Healthy',     color: '#10b981' };
  if (bmi < 30)    return { label: 'Overweight',  color: '#f59e0b' };
  return              { label: 'Obese',       color: '#ef4444' };
}

// Devine formula — returns ideal weight range in kg
function idealWeightKg(heightCm: number, gender: Gender): { min: number; max: number } | null {
  if (heightCm <= 0) return null;
  const heightIn = heightCm / 2.54;
  if (heightIn <= 60) return null;
  const base = gender === 'female' ? 45.5 : 50; // 'other' falls back to male formula
  const center = base + 2.3 * (heightIn - 60);
  return { min: center * 0.9, max: center * 1.1 };
}

function fmt(n: number, p = 1): string {
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(p);
}

export function BmiCalculator() {
  const [system, setSystem] = useState<System>('metric');
  const [cm, setCm]   = useState('170');
  const [kg, setKg]   = useState('70');
  const [ft, setFt]   = useState('5');
  const [inch, setInch] = useState('7');
  const [lb, setLb]   = useState('150');
  const [age, setAge]       = useState('30');
  const [gender, setGender] = useState<Gender>('male');

  // Canonical SI from current inputs
  const canonical = useMemo(() => {
    if (system === 'metric') {
      return { heightCm: parseFloat(cm), weightKg: parseFloat(kg) };
    }
    const totalIn = parseFloat(ft) * 12 + parseFloat(inch);
    const heightCm = totalIn * 2.54;
    const weightKg = parseFloat(lb) * 0.45359237;
    return { heightCm, weightKg };
  }, [system, cm, kg, ft, inch, lb]);

  const bmi = useMemo(() => {
    const h = canonical.heightCm / 100;
    if (h <= 0 || canonical.weightKg <= 0) return NaN;
    return canonical.weightKg / (h * h);
  }, [canonical]);

  const cat = category(bmi);
  const ageN = parseFloat(age);
  const ideal = idealWeightKg(canonical.heightCm, gender);

  // Cross-unit live readouts
  const heightCmRead = canonical.heightCm;
  const heightFtIn = (() => {
    const ti = canonical.heightCm / 2.54;
    const f = Math.floor(ti / 12);
    const i = ti - f * 12;
    return { f, i };
  })();
  const weightKgRead = canonical.weightKg;
  const weightLbRead = canonical.weightKg / 0.45359237;

  return (
    <div className="space-y-5">
      <div className="card p-4 flex flex-wrap gap-2">
        {(['metric', 'imperial'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSystem(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              system === s ? 'btn-brand py-1.5 px-3.5' : 'btn-ghost'
            }`}
          >
            {s === 'metric' ? 'Metric (cm / kg)' : 'Imperial (ft, in / lb)'}
          </button>
        ))}
      </div>

      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {system === 'metric' ? (
          <>
            <Field label="Height (cm)" value={cm} onChange={setCm} />
            <Field label="Weight (kg)" value={kg} onChange={setKg} />
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Height (ft)" value={ft} onChange={setFt} />
              <Field label="Height (in)" value={inch} onChange={setInch} />
            </div>
            <Field label="Weight (lb)" value={lb} onChange={setLb} />
          </>
        )}

        <Field label="Age (years)" value={age} onChange={setAge} min={1} />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>Gender</label>
          <div className="flex gap-2" role="radiogroup" aria-label="Gender">
            {(['male', 'female', 'other'] as Gender[]).map((g) => {
              const active = gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setGender(g)}
                  className={
                    active
                      ? 'flex-1 px-3 py-2 rounded-lg text-sm font-semibold capitalize text-white shadow-md ring-2 ring-brand/40'
                      : 'flex-1 px-3 py-2 rounded-lg text-sm font-medium capitalize btn-ghost'
                  }
                  style={active ? { backgroundImage: 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)', border: '1px solid transparent' } : undefined}
                >
                  <span className="inline-flex items-center justify-center gap-1.5">
                    {active && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                    {g}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card p-6 text-center">
        <p className="text-xs uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>Your BMI</p>
        <p className="mt-2 text-5xl font-extrabold gradient-text">
          {Number.isFinite(bmi) ? bmi.toFixed(1) : '—'}
        </p>
        <p className="mt-3 inline-block px-3 py-1 rounded-full text-sm font-semibold" style={{ background: cat.color + '22', color: cat.color }}>
          {cat.label}
        </p>

        {Number.isFinite(ageN) && ageN > 0 && ageN < 18 && (
          <p className="mt-4 text-xs max-w-md mx-auto px-3 py-2 rounded-lg" style={{ background: 'rgba(245,158,11,0.10)', color: '#b45309' }}>
            Standard BMI categories apply to adults (18+). For children and teens, BMI is evaluated against age- and sex-specific percentile charts.
          </p>
        )}

        {ideal && (
          <p className="mt-4 text-sm" style={{ color: 'rgb(var(--ink-soft))' }}>
            Estimated healthy weight range:{' '}
            <span className="font-semibold" style={{ color: 'rgb(var(--ink))' }}>
              {fmt(ideal.min)}–{fmt(ideal.max)} kg
            </span>{' '}
            <span style={{ color: 'rgb(var(--ink-mute))' }}>
              ({fmt(ideal.min / 0.45359237)}–{fmt(ideal.max / 0.45359237)} lb)
            </span>
          </p>
        )}

        <p className="mt-4 text-xs max-w-md mx-auto" style={{ color: 'rgb(var(--ink-mute))' }}>
          BMI categories per WHO: &lt;18.5 underweight, 18.5–24.9 healthy, 25–29.9 overweight, ≥30 obese.
        </p>
      </div>

      {/* Live unit conversion helper */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold">Unit conversion</p>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: 'rgba(24,182,198,0.10)', color: '#08777C' }}>Live</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <ConvRow
            label="Height"
            metric={`${fmt(heightCmRead)} cm`}
            imperial={`${heightFtIn.f} ft ${fmt(heightFtIn.i)} in`}
          />
          <ConvRow
            label="Weight"
            metric={`${fmt(weightKgRead)} kg`}
            imperial={`${fmt(weightLbRead)} lb`}
          />
        </div>
        <p className="mt-4 text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>
          Need more conversions (length, volume, data, temperature)? Open the{' '}
          <a href="/tools/unit-converter/" className="text-brand font-medium hover:underline">Unit Converter</a>.
        </p>
      </div>
    </div>
  );
}

function ConvRow({ label, metric, imperial }: { label: string; metric: string; imperial: string }) {
  return (
    <div className="rounded-lg p-3" style={{ background: 'rgb(var(--bg-soft))', border: '1px solid rgb(var(--line))' }}>
      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--ink-mute))' }}>{label}</p>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <span className="font-mono">{metric}</span>
        <span style={{ color: 'rgb(var(--ink-mute))' }}>=</span>
        <span className="font-mono">{imperial}</span>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, min = 0 }: { label: string; value: string; onChange: (v: string) => void; min?: number }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'rgb(var(--ink-mute))' }}>{label}</label>
      <input type="number" min={min} value={value} onChange={(e) => onChange(e.target.value)} className="input-base w-full" />
    </div>
  );
}
