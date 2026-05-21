'use client';

import { useEffect, useState } from 'react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; msg: string; }

let listeners: ((items: ToastItem[]) => void)[] = [];
let items: ToastItem[] = [];
let counter = 0;

function emit() { listeners.forEach((fn) => fn([...items])); }

export const toast = {
  success: (msg: string) => push('success', msg),
  error:   (msg: string) => push('error', msg),
  info:    (msg: string) => push('info', msg),
};

function push(kind: ToastKind, msg: string) {
  const id = ++counter;
  items.push({ id, kind, msg });
  emit();
  setTimeout(() => {
    items = items.filter((i) => i.id !== id);
    emit();
  }, 3500);
}

export function ToastHost() {
  const [list, setList] = useState<ToastItem[]>([]);
  useEffect(() => {
    listeners.push(setList);
    return () => { listeners = listeners.filter((fn) => fn !== setList); };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {list.map((t) => (
        <div
          key={t.id}
          role="status"
          className="card px-4 py-3 text-sm shadow-lg animate-fade-up"
          style={{
            borderColor: t.kind === 'success' ? '#18B6C6' : t.kind === 'error' ? '#ef4444' : 'rgb(var(--line))',
            color: 'rgb(var(--ink))',
          }}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
