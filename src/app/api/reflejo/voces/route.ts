import { inbox } from '@/lib/reflejo-red/voice-inbox-db';

export const runtime = 'nodejs';
export async function GET() { return inbox.list(); }
export async function POST(request: Request) { return inbox.upload(request); }
