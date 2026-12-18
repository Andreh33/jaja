-- Formación comercial, edición 2026-12-r4. Adición idempotente para SQLite y libSQL.
-- Requiere los identificadores originales modulo-0 … modulo-5 en course_modules.
-- Mantiene los perfiles, los intentos y las respuestas anteriores.
CREATE TABLE IF NOT EXISTS course_exam_drafts (
  commercial_id TEXT PRIMARY KEY NOT NULL REFERENCES commercials(id) ON DELETE CASCADE,
  ticket TEXT NOT NULL, revision INTEGER NOT NULL, updated INTEGER NOT NULL, data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS course_lesson_drafts (
  commercial_id TEXT NOT NULL REFERENCES commercials(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  version TEXT NOT NULL, watched INTEGER NOT NULL, data TEXT NOT NULL, solved INTEGER NOT NULL,
  PRIMARY KEY(commercial_id, module_id, version)
);
CREATE TABLE IF NOT EXISTS course_case_results (
  attempt_id TEXT PRIMARY KEY NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  version TEXT NOT NULL, total INTEGER NOT NULL, passed INTEGER NOT NULL, review TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS course_access (
  commercial_id TEXT PRIMARY KEY NOT NULL REFERENCES commercials(id) ON DELETE CASCADE,
  password_hash TEXT,
  session_epoch INTEGER NOT NULL DEFAULT 1,
  recovery_hash TEXT,
  recovery_until INTEGER,
  recovery_admin TEXT,
  updated INTEGER NOT NULL
);
