"""Genera un candidato independiente y lo contrasta con la edición del juego."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1]
CANDIDATE = BASE / ".local/vega/revision-cartografia"
DATA = Path("public/district/reflejo/vega/valle.json")


def signature(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:14]


def run():
    work = CANDIDATE / "scripts/reflejo-vegabaja"
    work.mkdir(parents=True, exist_ok=True)
    (CANDIDATE / "src/components/reflejo/vega").mkdir(parents=True, exist_ok=True)
    for path in HERE.glob("*.json"):
        shutil.copyfile(path, work / path.name)
    for name in ("buildings.py", "roads.py", "compile.py"):
        shutil.copyfile(HERE / name, work / name)
        subprocess.run([sys.executable, "-X", "utf8", str(work / name), "--refresh"], check=True, cwd=CANDIDATE)
    live = signature(BASE / DATA)
    proposed = signature(CANDIDATE / DATA)
    source = CANDIDATE / ".local/vega"
    editions = json.loads((source / "buildings-meta.json").read_text("utf8"))
    for town in editions["towns"]:
        print(town["name"], town["updated"], flush=True)
    print("En el proyecto", live, "Candidato", proposed)
    if live != proposed:
        print("CAMBIO. Revisar la red viaria, las plazas y las entradas antes de actualizar la escena.")
        return 1
    print("El mapa generado con los datos actuales coincide con la edición del proyecto.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(run())
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print("Comprobación incompleta. Revisar fuentes o anclajes.", error, file=sys.stderr)
        raise SystemExit(2)
