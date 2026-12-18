import { z } from 'zod';
import { signalQuality, signalSeed, signalTarget } from '@/components/home/playground/signal-model';

const headers = { 'Cache-Control': 'no-store' };
const submission = z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), captures: z.array(z.object({ frequency: z.number().int().min(0).max(100), phase: z.number().int().min(0).max(99) }).strict()).length(3) }).strict();
export function GET() {
  return Response.json({ day: new Date().toISOString().slice(0, 10), version: 1 }, { headers });
}
export async function POST(request: Request) {
  if (Number(request.headers.get('content-length')) > 2048) return Response.json({ error: 'Transmisión demasiado larga.' }, { status: 413, headers });
  let raw: unknown;
  try { const text = await request.text(); if (text.length > 2048) return Response.json({ error: 'Transmisión demasiado larga.' }, { status: 413, headers }); raw = JSON.parse(text); }
  catch { return Response.json({ error: 'Transmisión ilegible.' }, { status: 400, headers }); }
  const parsed = submission.safeParse(raw);
  if (!parsed.success) return Response.json({ error: 'Faltan los tres fragmentos de la transmisión.' }, { status: 400, headers });
  const { day, captures } = parsed.data;
  const date = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== day || date > Date.now() || Date.now() - date > 7 * 86400000) return Response.json({ error: 'Esa transmisión ya no está en el archivo. Prueba el reto de hoy.' }, { status: 400, headers });
  const scores = captures.map((value, stage) => signalQuality(value, signalTarget(day, stage)));
  if (scores.some(score => score < 92)) return Response.json({ error: 'Aún hay interferencia en la transmisión.' }, { status: 422, headers });
  const score = Math.round(scores.reduce((sum, value) => sum + value, 0) / 3);
  const fingerprint = signalSeed(`${day}:${JSON.stringify(captures)}`).toString(36).toUpperCase();
  return Response.json({ code: `LT-${day.replaceAll('-', '')}-${fingerprint}`, score, scores, version: 1 }, { headers });
}
