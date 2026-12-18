-- Solo almacenamiento temporal de la sala y del juego. No se guarda el texto del usuario.
CREATE TABLE IF NOT EXISTS demo_rooms (
  id TEXT PRIMARY KEY NOT NULL,
  screen TEXT NOT NULL,
  revision INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS lab_echo_tracks (
  slot INTEGER PRIMARY KEY CHECK(slot >= 0 AND slot < 128),
  pattern TEXT NOT NULL CHECK(length(pattern) = 6 AND pattern NOT GLOB '*[^012]*'),
  created_at INTEGER NOT NULL
);
