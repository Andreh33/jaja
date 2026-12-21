import type { Client } from '@libsql/client';

// Keep in sync with scripts/sql/reflejo.sql. No unrelated schema or migrations here.
export const roomTables = [
  `CREATE TABLE IF NOT EXISTS reflejo_rooms (
  id TEXT PRIMARY KEY NOT NULL,
  version TEXT NOT NULL,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  creator TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  damage TEXT NOT NULL,
  bridge REAL NOT NULL DEFAULT 0,
  author TEXT,
  CONSTRAINT "reflejo_bridge" CHECK(bridge BETWEEN 0 AND 1)
)`,
  `CREATE TABLE IF NOT EXISTS reflejo_seats (
  room TEXT NOT NULL,
  seat INTEGER NOT NULL,
  player TEXT NOT NULL,
  credential TEXT NOT NULL,
  network TEXT NOT NULL,
  connection TEXT NOT NULL,
  avatar TEXT NOT NULL,
  pose TEXT NOT NULL,
  seen INTEGER NOT NULL,
  frame INTEGER NOT NULL DEFAULT 0,
  seq INTEGER NOT NULL DEFAULT 0,
  rtc INTEGER NOT NULL,
  paused INTEGER NOT NULL DEFAULT 0,
  signals TEXT NOT NULL DEFAULT '{}',
  signaled INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(room,seat),
  CONSTRAINT "reflejo_seat" CHECK(seat BETWEEN 0 AND 4)
)`,
  `CREATE TABLE IF NOT EXISTS reflejo_motion (
  room TEXT PRIMARY KEY NOT NULL,
  bridge_from REAL NOT NULL DEFAULT 0,
  bridge_started INTEGER NOT NULL DEFAULT 0,
  vehicles TEXT NOT NULL DEFAULT '{}',
  cranes TEXT NOT NULL DEFAULT '{}',
  CONSTRAINT "reflejo_bridge_from" CHECK(bridge_from BETWEEN 0 AND 1)
)`,
];

export function ensureTables(client: Client) {
  let ready: Promise<unknown> | undefined;
  return () => (ready ??= client.batch(roomTables, 'write').catch(error => {
    ready = undefined;
    throw error;
  }));
}
