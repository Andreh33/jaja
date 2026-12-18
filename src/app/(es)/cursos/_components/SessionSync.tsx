'use client';
import { useEffect } from 'react';

// Only an invalidation event travels between tabs. The identity and courses stay on the server.
const channel = 'latech-course-session';
const event = 'session-change';
let connection: BroadcastChannel | null = null;

export function changedSession() {
  try {
    // Sending on the same connection prevents our own window from reloading during navigation.
    if (connection) connection.postMessage(event);
    else {
      localStorage.setItem(channel, String(Date.now()));
      localStorage.removeItem(channel);
    }
  } catch {
    // Embedded browsers can disable cross-tab communication. The server independently checks each write.
  }
}

export default function SessionSync() {
  useEffect(() => {
    let sync: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel === 'function') sync = new BroadcastChannel(channel);
    } catch {
      sync = null;
    }
    connection = sync;
    const reset = () => window.location.replace('/cursos');
    const changed = (message: MessageEvent) => {
      if (message.data === event) reset();
    };
    const storage = (message: StorageEvent) => {
      if (message.key === channel && message.newValue) reset();
    };
    // A restored tab can contain a previous learner's grade or an expired exam.
    const restored = (page: PageTransitionEvent) => {
      if (page.persisted) window.location.reload();
    };
    sync?.addEventListener('message', changed);
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', restored);
    return () => {
      sync?.close();
      if (connection === sync) connection = null;
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', restored);
    };
  }, []);
  return null;
}
