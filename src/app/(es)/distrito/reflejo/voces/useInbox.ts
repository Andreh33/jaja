import { useEffect, useState } from 'react';
import { forgetTake, keepTake, loadTakes, type StoredTake } from './local-takes';

const path = '/api/reflejo/voces';
type Status = 'saving' | 'queued' | 'saved' | 'pending' | 'rejected' | 'removed' | 'deleting';
export type Take = StoredTake & { status: Status; notice?: string };
type Recording = Omit<StoredTake, 'id' | 'secret' | 'synced'>;

async function send(take: StoredTake): Promise<Pick<Take, 'status' | 'notice'>> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + take.secret,
        'X-Take-Id': take.id,
        'X-Take-File': take.name,
        'X-Voice-Permission': 'review-v1',
      },
      body: take.audio,
      // Larger keepalive requests can be rejected without reaching the server.
      keepalive: take.audio.size < 60_000,
      signal: AbortSignal.timeout(25_000),
    });
    if (response.ok && (await response.json()).id === take.id) return {status: 'saved'};
    if (response.status === 410) return {status: 'removed', notice: 'Retirada de la bandeja'};
    if ([400,409,413,415].includes(response.status)) return {status: 'rejected', notice: 'No admitida. Descarga esta toma y graba otra.'};
    if (response.status === 507) return {status: 'pending', notice: 'Bandeja llena. Avisa al equipo.'};
    if (response.status === 429) return {status: 'pending', notice: 'Vuelve a intentarlo en un minuto.'};
  } catch { /* Leave the original bytes queued for the next visit. */ }
  return {status: 'pending', notice: 'Pendiente de envío'};
}

export function useInbox() {
  const [takes, setTakes] = useState<Take[]>([]);
  const [loading, setLoading] = useState(true);
  const [localError, setLocalError] = useState('');
  function storageIssue() {
    setLocalError('El navegador no ha podido guardar la copia local. Espera la confirmación de subida o descarga el ZIP antes de salir.');
  }
  function patch(id: string, change: Partial<Take>) {
    setTakes(list => list.map(take => take.id === id ? {...take, ...change} : take));
  }
  function retry() {
    setTakes(list => list.map(take => take.status === 'pending' ? {...take, status: 'queued', notice: undefined} : take));
  }
  useEffect(() => {
    let active = true;
    loadTakes().then(rows => {
      if (active) setTakes(rows.map(take => ({...take, status: take.synced ? 'saved' : 'queued'})));
    }).catch(() => { if (active) storageIssue(); }).finally(() => { if (active) setLoading(false); });
    const resume = () => { if (!document.hidden) retry(); };
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', resume);
    return () => {
      active = false;
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);

  // Process one at a time, oldest first. Recording the next line never waits
  // on the network, even when resuming a session with many pending clips.
  const next = takes.findLast(t => t.status === 'queued');
  useEffect(() => {
    if (!next) return;
    let active = true;
    const { id, secret, name, alias, line, number, audio } = next;
    const row = { id, secret, name, alias, line, number, audio, synced: false };
    void send(row).then(result => {
      if (!active) return;
      const synced = result.status === 'saved';
      if (synced) void keepTake({...row, synced}).catch(storageIssue);
      if (result.status === 'removed') void forgetTake(id).catch(storageIssue);
      patch(id, {...result, synced});
    });
    return () => { active = false; };
  }, [next]);

  async function add(recording: Recording) {
    const row = {...recording, id: crypto.randomUUID(), secret: crypto.randomUUID(), synced: false};
    setTakes(list => [{...row, status: 'saving'}, ...list]);
    await keepTake(row).catch(storageIssue);
    patch(row.id, {status: 'queued'});
  }

  async function remove(take: Take) {
    if (['saving','queued','deleting'].includes(take.status)) return;
    patch(take.id, {status:'deleting'});
    try {
      if (take.status !== 'removed' && take.status !== 'rejected') {
        const response = await fetch(path + '/' + take.id, {
          method: 'DELETE', headers: {Authorization:'Bearer ' + take.secret}, signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok || (await response.json()).id !== take.id) throw Error();
      }
    } catch {
      patch(take.id, {status:take.status, notice:'No se pudo retirar. Comprueba la conexión y vuelve a intentarlo.'});
      return;
    }
    await forgetTake(take.id).catch(storageIssue);
    setTakes(list => list.filter(t => t.id !== take.id));
  }
  return { takes, loading, localError, add, remove, retry };
}
