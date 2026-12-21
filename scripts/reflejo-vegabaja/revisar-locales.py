"""Revisa las fichas públicas de tiendas en Vegas Bajas. No publica ni modifica el mapa."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import parse_qs, unquote, urljoin, urlsplit

from lxml import etree, html
import requests


HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / ".local" / "vega" / "revision-locales"
REFERENCE = "referencia.json"
LAST = "ultima.json"
DIFF = "diferencias.json"
# Sólo fichas de tienda y contacto. Las páginas raíz elegidas incluyen la propia
# tienda o la sección de sedes. No seguir enlaces, imágenes, scripts ni mapas.
SOURCES = {
    "zonasport": ("https://zonasportpuebla.com/contacto", "https://zonasportpuebla.com/"),
    "autoescuela-agora": ("https://autoescuelaagora.com/#sedes",),
    "panelex": ("https://panelexpanelsandwich.com/contacto",),
    "autos-rs-montijo": ("https://autosrsmontijo.com/",),
    "jdc-gallery": ("https://jdcgallery.com/contacto",),
    "05-maquinaria": ("https://05maquinaria.com/contacto",),
    "gonzalez-del-viejo": ("https://ferreteria-gonzalez-del-viejo.vercel.app/contacto",),
    "precios-locos": ("https://www.precioslocosmontijo.com/contacto",),
}
# Lista cerrada de fotos públicas. No solicitar imágenes extraídas del HTML.
PHOTOS = {
    "Zona Sport · tienda": "https://zonasportpuebla.com/category-photos/tienda-real.jpg",
    "Ágora · Puebla": "https://autoescuelaagora.com/gallery/fachada-puebla.jpg",
    "Ferrokey · González del Viejo": "https://www.ferrokey.eu/media/wysiwyg/img_6797.jpg",
    "Ágora · Montijo": "https://autoescuelaagora.com/gallery/fachada-montijo.jpg",
}
DGT = "DGT · Ágora Montijo BA0346/02"
DGT_QUERY = "https://gis.dgt.es/server/rest/services/Hosted/Autoescuelas/FeatureServer/0/query"
MAX_BYTES = 6 * 1024 * 1024
ADDRESS = re.compile(
    r"(?<!\w)(calle\b|c[./]|avenida\b|av(?:da)?\b\.?|ronda\b|plaza\b|paseo\b|ctra\b\.?|carretera\b|"
    r"poligono(?: industrial)?\b|travesia\b|camino\b)\s*"
    r"([a-z][a-z' -]{0,61}?)(?:\s*,\s*|\s+)(?:n(?:umero|\.)?[º°o]?\s*)?"
    r"(\d{1,4}(?:\s*(?:bis|[a-z]))?|s/?n)(?!\w)", re.I
)
IMAGE_MARK = re.compile(
    r"\b(fachadas?|escaparates?|exterior(?:es)?|sede[s]?|tienda[s]?|"
    r"entradas?|taller(?:es)?|almacen(?:es)?|boutique|local(?:es)?|"
    r"concesionario|naves?|store|interior(?:es)?)\b"
)


def clean(text):
    text = unicodedata.normalize("NFKD", text.casefold())
    return " ".join("".join(c for c in text if not unicodedata.combining(c)).split())


def signature(text):
    return sha256(text.encode("utf-8")).hexdigest()[:20]


def addresses(text):
    """Sólo firmas de vía y número. El resto del texto nunca sale de memoria."""
    for kind, street, number in ADDRESS.findall(clean(text)):
        if kind in {"c.", "c/"}:
            kind = "calle"
        elif kind.startswith("av"):
            kind = "avenida"
        elif kind.startswith("ctra"):
            kind = "carretera"
        street = re.sub(r"^(?:de la |de |del )", "", street)
        yield signature(f"{kind} {street.strip()} {number.replace(' ', '')}")


def structured(obj):
    if isinstance(obj, dict):
        for key, value in obj.items():
            if key == "streetAddress" and isinstance(value, str):
                yield value
            elif key in ("address", "location", "@graph", "department", "subOrganization"):
                yield from structured(value)
    elif isinstance(obj, list):
        for item in obj:
            yield from structured(item)


def photo_path(raw, base):
    raw = raw.strip()
    if not raw or raw.startswith(("data:", "blob:")):
        return ""
    try:
        split = urlsplit(urljoin(base, raw))
        if split.path.endswith("/_next/image"):
            source = parse_qs(split.query).get("url", [""])[0]
            split = urlsplit(urljoin(base, source))
        if split.scheme not in ("https", "http"):
            return ""
        # Omitir tokens, redimensionado, parámetros de seguimiento y despliegue.
        return (split.hostname or "") + unquote(split.path)
    except ValueError:
        return ""


def images(page, base):
    marks = set()
    for raw in page.xpath('//meta[@property="og:image" or @name="og:image"]/@content'):
        path = photo_path(raw, base)
        if path:
            marks.add("og:image-" + signature(path))
    for node in page.xpath("//img | //picture/source"):
        alt = node.get("alt", "")
        if node.tag == "source":
            alt = node.xpath("string(ancestor::picture[1]//img/@alt)")
        alts = clean(alt)
        paths = {node.get("src", ""), node.get("data-src", "")}
        for key in ("srcset", "data-srcset"):
            for candidate in node.get(key, "").split(","):
                if candidate.strip():
                    paths.add(candidate.split()[0])
        for raw in paths:
            path = photo_path(raw, base)
            if not path or "/blog-covers/" in path:
                continue
            hint = clean(path.partition("/")[2].replace("_", " ") + " " + alts)
            if IMAGE_MARK.search(hint):
                # No guardar alt, URL de fotos, nombres ni textos literales de terceros.
                marks.add("foto-" + signature(path) + "-" + signature(alts))
    return sorted(marks)


def inspect(body, url):
    page = html.fromstring(body, parser=html.HTMLParser(encoding="utf-8", no_network=True))
    snippets = page.xpath(
        "//body//text()[not(ancestor::style or ancestor::script or ancestor::form "
        "or ancestor::template)]"
    )
    if not page.xpath("//title") or not any(s.strip() for s in snippets):
        raise ValueError("No hay ficha")
    for blob in page.xpath('//script[@type="application/ld+json"]/text()'):
        try:
            snippets.extend(structured(json.loads(blob)))
        except (ValueError, RecursionError):
            continue
    for node in page.xpath('//address | //*[@itemprop="streetAddress"] | //p[span] | //li[span]'):
        if node.xpath('ancestor::form | .//input'):
            continue
        snippets.append(" ".join(node.itertext()))
    streets = sorted({key for s in snippets for key in addresses(s)})
    return {"direcciones": streets, "imagenes": images(page, url)}


def read_public(url):
    try:
        with requests.Session() as session:
            # No cargar credenciales .netrc, cookies ni configuración de navegador.
            session.trust_env = False
            with session.get(url, headers={"User-Agent": "Latech-RevisionLocales/1.0", "Accept": "text/html"},
                             allow_redirects=False, timeout=(5, 12), stream=True) as response:
                if response.status_code != 200:
                    return None, f"HTTP {response.status_code}"
                if "text/html" not in response.headers.get("Content-Type", "").lower():
                    return None, "No es una página HTML"
                body = bytearray()
                for chunk in response.iter_content(chunk_size=65536):
                    body.extend(chunk)
                    if len(body) > MAX_BYTES:
                        return None, "Supera el límite de lectura"
            return inspect(bytes(body), url), None
    except (requests.RequestException, ValueError, etree.LxmlError) as err:
        return None, type(err).__name__


def check_school():
    # La coordenada DGT cae fuera de Extremadura. La posición del portal
    # se obtiene del Catastro y aquí se comprueba sólo la dirección pública.
    params = {
        "where": "cescuela='BA0346' AND cseccion='02'",
        "outFields": "nombre_autoescuela,cescuela,cseccion,tpoblaci,ctipovia,tnombvia,tnumevia,codposta",
        "returnGeometry": "false",
        "f": "json",
    }
    try:
        with requests.Session() as session:
            session.trust_env = False
            with session.get(DGT_QUERY, params=params, timeout=(5, 12), allow_redirects=False,
                             headers={"User-Agent": "Latech-RevisionLocales/1.0", "Accept": "application/json"}) as response:
                if response.status_code != 200:
                    return None, f"HTTP {response.status_code}"
                data = response.json()
        if "error" in data or data.get("exceededTransferLimit"):
            return None, "Consulta DGT incompleta"
        features = data["features"]
        if len(features) != 1:
            return None, "Revisar el alta de la sección BA0346/02"
        a = features[0]["attributes"]
        if (a["cescuela"], a["cseccion"], clean(a["nombre_autoescuela"]),
                clean(a["tpoblaci"]), a["codposta"]) != ("BA0346", "02", "agora", "montijo", "06480"):
            return None, "Revisar el nombre, la sección o el municipio en la DGT"
        street = f"{a['ctipovia']} {a['tnombvia']}, {a['tnumevia']}"
        return {"direcciones": sorted(set(addresses(street)))}, None
    except (requests.RequestException, ValueError, KeyError, TypeError, AttributeError) as err:
        return None, type(err).__name__


def read_reference(key):
    if key == DGT:
        return check_school()
    if key not in PHOTOS:
        return read_public(key)
    try:
        with requests.Session() as session:
            session.trust_env = False
            with session.head(PHOTOS[key], allow_redirects=False, timeout=(5, 12),
                              headers={"User-Agent": "Latech-RevisionLocales/1.0", "Accept-Encoding": "identity"}) as response:
                if response.status_code != 200:
                    return None, f"HTTP {response.status_code}"
                if not response.headers.get("Content-Type", "").lower().startswith("image/"):
                    return None, "No es una imagen"
                tag = response.headers.get("ETag", "").strip()
                if not tag:
                    return None, "Falta ETag"
                return {"etag": [signature(tag)]}, None
    except requests.RequestException as err:
        return None, type(err).__name__


def storefronts():
    return json.loads((HERE / "partners.json").read_text(encoding="utf-8"))


def write(name, obj):
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / name
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    tmp.replace(target)


def differences(previous, latest):
    changes = {}
    for url, fields in latest.items():
        old = previous.get(url, {})
        for key, values in fields.items():
            a, b = set(old.get(key, ())), set(values)
            if a != b:
                changes.setdefault(url, {})[key] = {"añadidas": sorted(b - a), "retiradas": sorted(a - b)}
    return changes


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--aceptar", action="store_true", help="Guardar los resultados actuales como nueva referencia local")
    args = parser.parse_args()
    base = OUT / REFERENCE
    previous = json.loads(base.read_text(encoding="utf-8"))["paginas"] if base.exists() else {}
    urls = list(dict.fromkeys(url for pages in SOURCES.values() for url in pages))
    urls.extend(PHOTOS)
    urls.append(DGT)
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(read_reference, urls))
    timestamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
    pages, failed = {}, {}
    for url, (result, error) in zip(urls, results):
        if error:
            failed[url] = error
            print(f"ERROR {url} ({error})")
        else:
            pages[url] = result
    locations = {}
    for row in storefronts():
        urls = SOURCES.get(row["project"], ())
        if row["project"] == "autoescuela-agora" and row["town"] == 0:
            urls = (DGT,)
        found = {key for u in urls for key in pages.get(u, {}).get("direcciones", ())}
        expected = set(addresses(row["address"]))
        if not urls:
            status = "sin fuente pública configurada"
        elif expected & found:
            status = "coincide"
        elif not all(url in pages for url in urls):
            status = "sin lectura completa"
        elif not found:
            status = "sin calle verificable en la fuente"
        else:
            status = "dirección por revisar"
        locations[row["name"]] = status
        print(f"{row['name']} — {status}")
    snapshot = {"fechaUTC": timestamp, "paginas": pages, "sedes": locations, "errores": failed}
    changes = differences(previous, pages) if previous else {}
    write(LAST, snapshot)
    write(DIFF, {"fechaUTC": timestamp, "cambios": changes, "errores": failed})
    for url, changed in changes.items():
        print(f"CAMBIO {url} ({', '.join(changed)})")
    if failed:
        print("Lectura incompleta. Se conserva la referencia anterior.")
        return 2
    if any(v != "coincide" for v in locations.values()):
        print("Hay sedes sin verificar frente a partners.json. Se conserva la referencia anterior.")
        return 1
    if not previous or args.aceptar:
        write(REFERENCE, snapshot)
        print(f"Referencia local guardada en {base}")
    elif changes:
        print("Revisar las fichas antes de aceptar. La referencia se conserva.")
        return 1
    if previous and not args.aceptar:
        print("Sin cambios en las referencias públicas examinadas.")
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(run())
