import { inbox } from '@/lib/reflejo-red/voice-inbox-db';

export const runtime = 'nodejs';
type Context = { params: Promise<{id: string}> };

export async function GET(request: Request, context: Context) {
  return inbox.audio(request, (await context.params).id);
}

export async function DELETE(request: Request, context: Context) {
  return inbox.remove(request, (await context.params).id);
}
