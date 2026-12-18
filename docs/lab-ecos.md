# Laboratorio de ecos

El entorno de H usa la base de pruebas local. En una base SQLite de archivo, la primera jugada prepara su tabla. En una base remota la preparación automática está deshabilitada.

La ruta GET /api/lab/eco recupera un recorrido de seis dígitos y su origen general. Si falta el archivo, las luces se ordenan con una semilla diaria. El visitante puede completar el reto sin enviar nada. Al pulsar «Dejar mi eco», el cliente envía únicamente seis posiciones a POST /api/lab/eco. La modalidad de enlace codifica esas posiciones en el fragmento de la URL y no hace esa petición.

El archivo tiene un máximo de 128 posiciones de seis dígitos cada una. Las jugadas se ocultan a las 48 horas y se purgan en la siguiente escritura. No contiene identificadores personales, texto libre ni grabaciones del dispositivo.

Antes de habilitar en otros entornos, revisar y aplicar la siguiente migración por el procedimiento del proyecto. Ninguna migración se ha ejecutado fuera de la base de pruebas local.

```sql
CREATE TABLE IF NOT EXISTS lab_echo_tracks (
    slot INTEGER PRIMARY KEY CHECK(slot >= 0 AND slot < 128),
    pattern TEXT NOT NULL CHECK(length(pattern) = 6 AND pattern NOT GLOB '*[^012]*'),
    created_at INTEGER NOT NULL
);
```
