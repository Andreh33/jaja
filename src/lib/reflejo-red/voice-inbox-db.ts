import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { voiceInbox } from './voice-inbox';

export const inbox = voiceInbox(db.$client, async () => (await auth())?.user?.role === 'ADMIN');
