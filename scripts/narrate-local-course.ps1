param([int]$Module = 0)
$ErrorActionPreference = 'Stop'
if ($env:VERCEL) { throw 'El doblaje se ejecuta en el estudio local.' }
if ($Module -lt 0 -or $Module -gt 6) { throw 'Clase fuera de rango.' }
$env:PYTHONPATH = Join-Path (Get-Location) '.local/voz/lib'
$env:OMP_NUM_THREADS = '2'
if ($Module) { python scripts/course/voice.py $Module }
else { python scripts/course/voice.py }
if ($LASTEXITCODE -ne 0) { throw 'No se pudo completar la voz.' }
