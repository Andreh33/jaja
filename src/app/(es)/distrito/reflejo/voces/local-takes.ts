export type StoredTake = {
  id: string;
  secret: string;
  line: string;
  alias: string;
  number: number;
  name: string;
  audio: Blob;
  synced: boolean;
};

// Store the original bytes and MIME type separately. Some mobile browsers
// accept Blob values in IndexedDB but fail to read them after a restart.
type RecordOnDisk = Omit<StoredTake, 'audio'> & { bytes: ArrayBuffer; mime: string };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('latech-reflejo-voces', 1);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Cierra las otras pestañas de la cabina y vuelve a intentarlo.'));
    };
    request.onupgradeneeded = () => {
      if (blocked) return request.transaction?.abort();
      const store = request.result.createObjectStore('takes', { autoIncrement: true });
      store.createIndex('byId', 'id', { unique: true });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) return db.close();
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function transaction(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void): Promise<void> {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('takes', mode);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('No se pudo acceder a las tomas de este dispositivo.'));
      run(tx.objectStore('takes'));
    });
  } finally {
    db.close();
  }
}

// Preserve invocation order even while reading audio asynchronously. A late
// conversion must never reinsert a take after the user has just deleted it.
let pending = Promise.resolve();
function inOrder<T>(run: () => Promise<T>): Promise<T> {
  const result = pending.then(run);
  pending = result.then(() => undefined, () => undefined);
  return result;
}

export async function loadTakes(): Promise<StoredTake[]> {
  return inOrder(async () => {
    const takes: StoredTake[] = [];
    await transaction('readonly', store => {
      const request = store.openCursor(null, 'prev');
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const { bytes, mime, ...fields } = cursor.value as RecordOnDisk;
        takes.push({ ...fields, audio: new Blob([bytes], { type: mime }) });
        cursor.continue();
      };
    });
    return takes;
  });
}

export async function keepTake({ audio, ...fields }: StoredTake): Promise<void> {
  return inOrder(async () => {
    // Finish asynchronous work before opening the transaction. IndexedDB
    // closes idle transactions between event turns, especially in Safari.
    const row: RecordOnDisk = { ...fields, bytes: await audio.arrayBuffer(), mime: audio.type };
    await transaction('readwrite', store => {
      const request = store.index('byId').getKey(row.id);
      // Reusing the key keeps the original recording order on sync.
      request.onsuccess = () => store.put(row, request.result);
    });
  });
}

export async function forgetTake(id: string): Promise<void> {
  return inOrder(() => transaction('readwrite', store => {
    const request = store.index('byId').getKey(id);
    request.onsuccess = () => {
      if (request.result !== undefined) store.delete(request.result);
    };
  }));
}
