import type { BufferGeometry, InstancedMesh, Mesh, TypedArray } from 'three';

// A streamed shell can occupy several consecutive slices in a shared sector
// buffer. Skip empty slices and coalesce the split sides of a shopfront.
export type Slice = [shell: number, first: number, end: number];
export function claim(slices: Slice[], id: number | undefined, first: number, end: number) {
  if (id === undefined || first === end) return;
  const last = slices[slices.length - 1];
  if (last && last[0] === id && last[2] === first) last[2] = end;
  else slices.push([id, first, end]);
}

type Toggle = (hide: boolean) => void;
export type Masking = ReturnType<typeof masking>;

/** Damage outlives streamed geometry. Only visible layers subscribe. Damage
 * changes touch one shell's ranges, with no extra draw or per-frame traversal. */
export function masking() {
  const hidden = new Set<number>();
  const layers = new Map<number, Set<Toggle>>();
  let version = 0;

  function set(id: number, hide: boolean) {
    if (hidden.has(id) === hide) return;
    if (hide) hidden.add(id);
    else hidden.delete(id);
    version++;
    layers.get(id)?.forEach((toggle) => toggle(hide));
  }

  function track(id: number, geometry: BufferGeometry, toggle: Toggle) {
    let hooks = layers.get(id);
    if (!hooks) layers.set(id, (hooks = new Set()));
    hooks.add(toggle);
    if (hidden.has(id)) toggle(true);
    function release() {
      geometry.removeEventListener('dispose', release);
      hooks!.delete(toggle);
      if (!hooks!.size) layers.delete(id);
    }
    geometry.addEventListener('dispose', release);
  }

  return {
    set,
    has: (id: number) => hidden.has(id),
    get version() {
      return version;
    },
    clear() {
      for (const id of hidden) set(id, false);
    },
    // Collapse the triangles to one vertex, leaving the neighbouring parcels,
    // pavement, vertex normals and material coordinates intact.
    indexed(mesh: Mesh, slices: Slice[]) {
      const index = mesh.geometry.index!;
      for (const [id, first, end] of slices) {
        let saved: TypedArray | undefined;
        track(id, mesh.geometry, (hide) => {
          if (hide) {
            saved = index.array.slice(first, end);
            index.array.fill(saved[0], first, end);
          } else {
            index.array.set(saved!, first);
            saved = undefined;
          }
          index.addUpdateRange(first, end - first);
          index.needsUpdate = true;
        });
      }
    },
    // Move only the translations well below all cameras. Retaining non-zero
    // basis vectors keeps the facade's inverse scale and normals well-defined.
    instances(mesh: InstancedMesh, slices: Slice[]) {
      const attr = mesh.instanceMatrix;
      for (const [id, first, end] of slices) {
        let saved: Float32Array | undefined;
        track(id, mesh.geometry, (hide) => {
          if (hide) saved = new Float32Array((end - first) / 16);
          for (let i = first + 13, j = 0; i < end; i += 16, j++) {
            if (hide) {
              saved![j] = attr.array[i];
              attr.array[i] = -8192;
            } else attr.array[i] = saved![j];
          }
          if (!hide) saved = undefined;
          attr.addUpdateRange(first, end - first);
          attr.needsUpdate = true;
        });
      }
    },
    object(mesh: Mesh, id: number | undefined) {
      if (id !== undefined) track(id, mesh.geometry, (hide) => { mesh.visible = !hide; });
    },
  };
}
