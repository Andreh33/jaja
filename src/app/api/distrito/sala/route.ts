import { db } from '@/lib/db';
import { createRoomHandler } from '@/lib/reflejo-red/handler';

export const runtime = 'nodejs';
export const POST = createRoomHandler(db.$client);
