'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LocateFixed, Minus, Plus } from 'lucide-react';
import type { Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { STUDIO_DIRECTIONS } from '@/lib/studio-location';
import css from './StudioMap.module.css';

type Label = { name: string; x: number; y: number; length: number; angle: number; rank: number };
const center: [number, number] = [0, 0];
const reserved: Label[] = [
  { name: 'Calle Puente', x: 10, y: -45, length: 120, angle: -84, rank: 3 },
  { name: 'Ayuntamiento', x: -39, y: 155, length: 150, angle: 0, rank: 2 },
  { name: 'Puebla de la Calzada', x: -90, y: -160, length: 320, angle: 0, rank: 2 },
];

function placeNames(map: LeafletMap, layer: HTMLDivElement, data: Label[]) {
  const { x: width, y: height } = map.getSize();
  const scale = map.getZoomScale(map.getZoom(), 0);
  const placed: number[][] = [];
  const fragment = document.createDocumentFragment();
  const pin = map.latLngToContainerPoint(center);
  placed.push(
    [pin.x - 25, pin.y - 25, pin.x + 25, pin.y + 25],
    [0, height - 84, 204, height],
    [width - 62, 0, width, 173],
  );
  for (const label of [...reserved, ...data]) {
    const { angle, rank } = label;
    const point = map.latLngToContainerPoint([-label.y, label.x]);
    const isStreet = rank < 2;
    if (label === reserved[2] && scale > 0.86) continue;
    if (label === reserved[0]) {
      // Keep the arrival street alongside the pin, also at half zoom steps.
      point.y = pin.y - Math.min(96, Math.max(87, 58 * scale));
      point.x = pin.x - 5 * Math.min(scale, 2);
      if (point.y < 54 && pin.y + 86 < height - 69) point.y = pin.y + 86;
    }
    const length = label.name.length * (isStreet ? 5.8 : 6.7) + 10;
    if (isStreet && (length > label.length * scale * 1.12 || (!rank && scale < 0.76))) continue;
    const w = Math.abs(length * Math.cos((angle * Math.PI) / 180)) + 19;
    const h = Math.abs(length * Math.sin((angle * Math.PI) / 180)) + 19;
    const x = point.x + (rank === 3 ? 24 : 0),
      y = point.y - (isStreet ? 8 : 0);
    const left = x - w / 2,
      right = x + w / 2,
      top = y - h / 2,
      bottom = y + h / 2;
    if (
      left < 1 ||
      right > width - 1 ||
      top < 1 ||
      bottom > height - 1 ||
      placed.some(([x0, y0, x1, y1]) => left < x1 && right > x0 && top < y1 && bottom > y0)
    )
      continue;
    placed.push([left, top, right, bottom]);
    const el = document.createElement('span');
    el.textContent = label.name;
    el.dataset.rank = String(rank);
    el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) rotate(' + angle + 'deg)';
    fragment.append(el);
  }
  layer.replaceChildren(fragment);
}

export default function Map() {
  const host = useRef<HTMLDivElement>(null);
  const streetNames = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [zoom, setZoom] = useState(0);
  const active = useRef<LeafletMap | null>(null);
  useEffect(() => {
    const el = host.current,
      layer = streetNames.current;
    if (!el || !layer) return;
    let disposed = false,
      frame = 0;
    let observer: ResizeObserver | undefined;
    const abort = new AbortController();
    const prepare = async () => {
      try {
        const [L, data] = await Promise.all([
          import('leaflet').then((m) => m.default),
          fetch('/estudio/puebla.json', { signal: abort.signal })
            .then((r) => r.json())
            .catch(() => ({ labels: [] })),
        ]);
        if (disposed) return;
        const map = L.map(el, {
          crs: L.CRS.Simple,
          center,
          zoom: 0,
          zoomSnap: 0.25,
          minZoom: -0.75,
          maxZoom: 2,
          scrollWheelZoom: false,
          zoomControl: false,
          attributionControl: false,
          maxBounds: [
            [-880, -880],
            [880, 880],
          ],
          maxBoundsViscosity: 1,
          zoomAnimation: false,
          markerZoomAnimation: false,
          dragging: false,
          doubleClickZoom: false,
          touchZoom: false,
          boxZoom: false,
          keyboard: false,
        });
        active.current = map;
        const update = () => {
          if (frame || disposed) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            if (!disposed) placeNames(map, layer, data.labels);
          });
        };
        map.on('move zoom resize', update);
        map.on('zoomend', () => {
          if (!disposed) setZoom(map.getZoom());
        });
        observer = new ResizeObserver(() => map.invalidateSize({ animate: false, pan: false }));
        observer.observe(el);
        const image = L.imageOverlay(
          '/estudio/puebla.svg',
          [
            [-900, -900],
            [900, 900],
          ],
          { alt: 'Plano de Puebla de la Calzada' },
        );
        image.on('error', () => {
          if (!disposed) setFailed(true);
        });
        image.addTo(map);
        const marker = document.createElement('span');
        marker.className = css.pin;
        const icon = L.divIcon({
          className: css.ring,
          html: marker,
          iconSize: [48, 48],
          iconAnchor: [24, 24],
        });
        L.marker(center, { icon, alt: 'Latech, Calle Puente 3', title: 'Latech · Calle Puente 3' })
          .addTo(map)
          .bindPopup('<b>Latech</b><br/>Calle Puente 3<br/>Puebla de la Calzada, Badajoz', {
            offset: [0, -22],
          });
        update();
      } catch {
        if (!disposed) setFailed(true);
      }
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          void prepare();
        }
      },
      { rootMargin: '320px' },
    );
    io.observe(el);
    return () => {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      observer?.disconnect();
      active.current?.remove();
      active.current = null;
    };
  }, []);
  const toggle = () => {
    const map = active.current;
    if (!map) return;
    const method = interactive ? 'disable' : 'enable';
    for (const action of [map.dragging, map.doubleClickZoom, map.touchZoom, map.keyboard]) action[method]();
    if (interactive) map.flyTo(center, 0, { duration: 0.7 });
    setInteractive(!interactive);
  };
  return (
    <div
      className={css.shell}
      data-failed={failed}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && interactive) toggle();
      }}
    >
      <div ref={host} className={css.map} role="region" aria-label="Ubicación del estudio de Latech" />
      <div className={css.names} aria-hidden="true" ref={streetNames} />
      {failed ? (
        <a className={css.recover} href={STUDIO_DIRECTIONS} target="_blank" rel="noopener noreferrer">
          Abrir en Google Maps <ArrowUpRight size={17} />
        </a>
      ) : (
        <>
          <button className={css.switcher} type="button" onClick={toggle} aria-pressed={interactive}>
            {interactive ? 'Centrar y bloquear' : 'Mover el mapa'}
          </button>
          <div className={css.tools}>
            <button
              type="button"
              aria-label="Acercar plano"
              disabled={zoom >= 2}
              onClick={() => active.current?.zoomIn(0.5)}
            >
              <Plus size={19} />
            </button>
            <button
              type="button"
              aria-label="Alejar plano"
              disabled={zoom <= -0.75}
              onClick={() => active.current?.zoomOut(0.5)}
            >
              <Minus size={19} />
            </button>
            <button
              type="button"
              aria-label="Centrar en Latech"
              onClick={() => active.current?.flyTo(center, 0, { duration: 0.7 })}
            >
              <LocateFixed size={18} />
            </button>
          </div>
        </>
      )}
      <a
        className={css.credit}
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
