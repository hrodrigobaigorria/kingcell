import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { parseSpreadsheet, detectMapping } from '@/lib/admin/import';
import { aiEnabled } from '@/lib/ai/openai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_FILE = 12 * 1024 * 1024; // 12 MB
const MAX_ROWS = 5000;

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'falta el archivo' }, { status: 400 });
  const name = file.name.toLowerCase();
  if (!name.endsWith('.xlsx')) {
    return NextResponse.json({ error: 'Subí un archivo .xlsx (Excel). Si tenés .xls o CSV, guardalo como .xlsx.' }, { status: 400 });
  }
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX_FILE) return NextResponse.json({ error: 'el archivo supera 12 MB' }, { status: 413 });

  try {
    const { headers, rows } = await parseSpreadsheet(Buffer.from(bytes));
    if (headers.length === 0 || rows.length === 0) {
      return NextResponse.json({ error: 'No se encontraron datos en la planilla. Revisá que la primera fila tenga los títulos de columna.' }, { status: 400 });
    }
    const truncated = rows.length > MAX_ROWS;
    return NextResponse.json({
      headers,
      rows: rows.slice(0, MAX_ROWS),
      total: rows.length,
      truncated,
      mapping: detectMapping(headers),
      ai: aiEnabled(),
    });
  } catch {
    return NextResponse.json({ error: 'No se pudo leer el Excel. Verificá que sea un .xlsx válido.' }, { status: 400 });
  }
}
