import Papa from 'papaparse';

export interface SplitOpts {
  mode: 'rows' | 'size';
  rowsPerFile: number;
  mbPerFile: number;
  includeHeader: boolean;
  delimiter: string; // 'auto' or actual char
}

export function splitByRows(file: File, opts: SplitOpts, onProgress?: (pct: number) => void): Promise<string[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      worker: true,
      header: false,
      skipEmptyLines: true,
      delimiter: opts.delimiter === 'auto' ? '' : opts.delimiter,
      complete: (res) => {
        const data = res.data as string[][];
        if (!data.length) return reject(new Error('CSV is empty'));
        const header = data[0];
        const body = data.slice(1);
        const out: string[] = [];
        for (let i = 0; i < body.length; i += opts.rowsPerFile) {
          const chunk = body.slice(i, i + opts.rowsPerFile);
          const rows = opts.includeHeader ? [header, ...chunk] : chunk;
          out.push(Papa.unparse(rows, { delimiter: res.meta.delimiter }));
          onProgress?.(Math.round(((i + chunk.length) / body.length) * 100));
        }
        resolve(out);
      },
      error: (e) => reject(new Error(e.message)),
    });
  });
}

export function splitBySize(file: File, opts: SplitOpts, onProgress?: (pct: number) => void): Promise<string[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      worker: true,
      header: false,
      skipEmptyLines: true,
      delimiter: opts.delimiter === 'auto' ? '' : opts.delimiter,
      complete: (res) => {
        const data = res.data as string[][];
        if (!data.length) return reject(new Error('CSV is empty'));
        const header = data[0];
        const body = data.slice(1);
        const target = opts.mbPerFile * 1024 * 1024;
        const enc = new TextEncoder();
        const headerStr = Papa.unparse([header], { delimiter: res.meta.delimiter }) + '\n';
        const headerBytes = enc.encode(headerStr).length;

        const out: string[] = [];
        let cur: string[][] = [];
        let bytes = 0;

        for (let i = 0; i < body.length; i++) {
          const rowStr = Papa.unparse([body[i]], { delimiter: res.meta.delimiter }) + '\n';
          const rb = enc.encode(rowStr).length;
          if (cur.length && bytes + rb > target) {
            const rows = opts.includeHeader ? [header, ...cur] : cur;
            out.push(Papa.unparse(rows, { delimiter: res.meta.delimiter }));
            cur = [];
            bytes = opts.includeHeader ? headerBytes : 0;
          }
          cur.push(body[i]);
          bytes += rb;
          onProgress?.(Math.round(((i + 1) / body.length) * 100));
        }
        if (cur.length) {
          const rows = opts.includeHeader ? [header, ...cur] : cur;
          out.push(Papa.unparse(rows, { delimiter: res.meta.delimiter }));
        }
        resolve(out);
      },
      error: (e) => reject(new Error(e.message)),
    });
  });
}

export function parsePreview(file: File, n = 100): Promise<{ headers: string[]; rows: string[][]; delimiter: string }> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      preview: n + 1,
      header: false,
      skipEmptyLines: true,
      complete: (res) => {
        const data = res.data as string[][];
        if (!data.length) return reject(new Error('File appears empty'));
        resolve({ headers: data[0], rows: data.slice(1), delimiter: res.meta.delimiter });
      },
      error: (e) => reject(new Error(e.message)),
    });
  });
}
