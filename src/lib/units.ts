export type UnitCategory = 'length' | 'mass' | 'temperature' | 'time' | 'volume' | 'data';

interface FactorUnit { name: string; factor: number; }
interface TempUnit { name: string; toK: (v: number) => number; fromK: (k: number) => number; }

const lengthUnits: FactorUnit[] = [
  { name: 'mm',   factor: 0.001 },
  { name: 'cm',   factor: 0.01 },
  { name: 'm',    factor: 1 },
  { name: 'km',   factor: 1000 },
  { name: 'in',   factor: 0.0254 },
  { name: 'ft',   factor: 0.3048 },
  { name: 'yd',   factor: 0.9144 },
  { name: 'mi',   factor: 1609.344 },
];

const massUnits: FactorUnit[] = [
  { name: 'mg',  factor: 0.000001 },
  { name: 'g',   factor: 0.001 },
  { name: 'kg',  factor: 1 },
  { name: 't',   factor: 1000 },
  { name: 'oz',  factor: 0.02834952 },
  { name: 'lb',  factor: 0.45359237 },
];

const timeUnits: FactorUnit[] = [
  { name: 'ms',   factor: 0.001 },
  { name: 's',    factor: 1 },
  { name: 'min',  factor: 60 },
  { name: 'h',    factor: 3600 },
  { name: 'd',    factor: 86400 },
  { name: 'wk',   factor: 604800 },
];

const volumeUnits: FactorUnit[] = [
  { name: 'ml',     factor: 0.001 },
  { name: 'l',      factor: 1 },
  { name: 'm³',     factor: 1000 },
  { name: 'tsp',    factor: 0.00492892 },
  { name: 'tbsp',   factor: 0.01478676 },
  { name: 'cup',    factor: 0.2365882 },
  { name: 'gal-us', factor: 3.785411784 },
  { name: 'gal-uk', factor: 4.54609 },
];

const dataUnits: FactorUnit[] = [
  { name: 'B',   factor: 1 },
  { name: 'KB',  factor: 1024 },
  { name: 'MB',  factor: 1024 ** 2 },
  { name: 'GB',  factor: 1024 ** 3 },
  { name: 'TB',  factor: 1024 ** 4 },
];

const tempUnits: TempUnit[] = [
  { name: '°C', toK: (v) => v + 273.15,             fromK: (k) => k - 273.15 },
  { name: '°F', toK: (v) => (v - 32) * 5 / 9 + 273.15, fromK: (k) => (k - 273.15) * 9 / 5 + 32 },
  { name: 'K',  toK: (v) => v,                       fromK: (k) => k },
];

export const CATEGORIES: { id: UnitCategory; label: string; units: string[] }[] = [
  { id: 'length',      label: 'Length',      units: lengthUnits.map(u => u.name) },
  { id: 'mass',        label: 'Mass',        units: massUnits.map(u => u.name) },
  { id: 'temperature', label: 'Temperature', units: tempUnits.map(u => u.name) },
  { id: 'time',        label: 'Time',        units: timeUnits.map(u => u.name) },
  { id: 'volume',      label: 'Volume',      units: volumeUnits.map(u => u.name) },
  { id: 'data',        label: 'Data',        units: dataUnits.map(u => u.name) },
];

export function convert(category: UnitCategory, value: number, from: string, to: string): number {
  if (Number.isNaN(value)) return NaN;
  if (category === 'temperature') {
    const f = tempUnits.find((u) => u.name === from);
    const t = tempUnits.find((u) => u.name === to);
    if (!f || !t) return NaN;
    return t.fromK(f.toK(value));
  }
  const map: Record<UnitCategory, FactorUnit[]> = {
    length: lengthUnits, mass: massUnits, time: timeUnits, volume: volumeUnits, data: dataUnits, temperature: [],
  };
  const list = map[category];
  const f = list.find((u) => u.name === from);
  const t = list.find((u) => u.name === to);
  if (!f || !t) return NaN;
  return (value * f.factor) / t.factor;
}

export function format(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-4) return n.toExponential(4);
  return parseFloat(n.toPrecision(6)).toString();
}
