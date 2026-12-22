import { auth } from '@/lib/auth';
import { visits } from '@/lib/reflejo-red/visitas-db';
import { visitHandler } from '@/lib/reflejo-red/visitas';

export const runtime = 'nodejs';
export const POST = visitHandler(visits, async () => (await auth())?.user?.name ?? null);
