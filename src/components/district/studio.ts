import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  ShaderMaterial,
  UniformsLib,
  TextureLoader,
  type Texture,
  TorusGeometry,
  Vector3,
  Material,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Paint = string | Material;
export const black = '#151d29',
  steel = '#8193a6',
  paper = '#fff5db',
  amber = '#ffcb79';

// Reusable local geometries and materials. Each independent moving assembly gets its own batch.
export class Workshop {
  constructor(private readonly smallTextures = false) {}
  readonly shapes = new Map<string, BufferGeometry>();
  readonly paint = new Map<string, Material>();
  readonly maps = new Map<string, Texture>();
  private readonly loader = new TextureLoader();
  readonly external = new Set<Group>();
  invalidate?: () => void;
  private closed = false;
  get disposed() {
    return this.closed;
  }
  readonly onDispose = new Set<() => void>();
  readonly signs = new Set<MeshBasicMaterial>();
  readonly flares = new Set<SpriteMaterial | MeshBasicMaterial>();
  readonly exposure = { value: 1 };
  readonly headlights = { value: new Vector3(0, 1, 0) };
  readonly distance = { value: 0 };
  readonly time = { value: 0 };
  readonly rain = { value: 0 };
  readonly onVisit = new Map<string, () => void>();
  readonly tracking = new Map<string, Group>();
  readonly showrooms = new Map<number, Group>();
  readonly turns: Array<(t: number) => void> = [];
  readonly batch = new Set<Group>();
  // Animated materials share their original paint across all geometries in the same model.
  readonly animatedPaint = new Set<Material>();
  // Each storefront has one physical interaction. Blending it separately keeps passive motion consistent.
  readonly displays = new Map<string, number>();
  action(id: string) {
    return this.displays.get(id) ?? 0;
  }
  updateDisplay(id: string, active: boolean, dt: number) {
    const current = this.action(id),
      target = active ? 1 : 0;
    this.displays.set(
      id,
      Math.abs(current - target) < 0.0002 ? target : current + (target - current) * (1 - Math.exp(-dt * 5.1)),
    );
  }
  readonly root = new Group();

  geometry(key: string, draw: () => BufferGeometry) {
    if (!this.shapes.has(key)) this.shapes.set(key, draw());
    return this.shapes.get(key)!;
  }

  material(key: string, draw: () => Material) {
    if (!this.paint.has(key)) this.paint.set(key, draw());
    return this.paint.get(key)!;
  }

  photo(url: string) {
    if (!this.maps.has(url)) {
      const map = this.loader.load(url, (texture) => {
        if (this.closed) {
          texture.dispose();
          return;
        }
        // The originals stay available to the rest of the site. Fit the GPU copy to the
        // physical display size so a full tour does not retain 18 full-size decoded murals.
        const isSign = url.includes('/brands/');
        const limit = isSign ? (this.smallTextures ? 768 : 1024) : this.smallTextures ? 704 : 1280;
        const source = texture.image as HTMLImageElement;
        const factor = limit / Math.max(source.naturalWidth, source.naturalHeight);
        if (factor < 0.99) {
          const sample = document.createElement('canvas');
          sample.width = Math.round(source.naturalWidth * factor);
          sample.height = Math.round(source.naturalHeight * factor);
          const ctx = sample.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(source, 0, 0, sample.width, sample.height);
            (texture as Texture).image = sample;
          }
        }
        this.invalidate?.();
      });
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 6;
      this.maps.set(url, map);
    }
    return this.maps.get(url)!;
  }

  texture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    if (!this.maps.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      draw(canvas.getContext('2d')!);
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      this.maps.set(key, map);
    }
    return this.maps.get(key)!;
  }

  metal(color: string, roughness = 0.33) {
    return this.material('metal' + color + roughness, () => new MeshStandardMaterial({ color, roughness, metalness: 0.66 }));
  }

  lamp(color: string, intensity = 1) {
    return this.material('lamp' + color + intensity, () => {
      const mat = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity) });
      this.signs.add(mat);
      mat.userData.base = mat.color.clone();
      return mat;
    });
  }

  mesh(parent: Object3D, shape: BufferGeometry, finish: Paint, x: number, y: number, z: number) {
    const mat =
      typeof finish === 'string'
        ? this.material('paint' + finish, () => new MeshStandardMaterial({ color: finish, roughness: 0.78 }))
        : finish;
    const mesh = new Mesh(shape, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = mat instanceof MeshStandardMaterial;
    parent.add(mesh);
    return mesh;
  }

  group(parent: Object3D, x = 0, y = 0, z = 0) {
    const group = new Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  box(parent: Object3D, x: number, y: number, z: number, w: number, h: number, d: number, finish: Paint, round = 0) {
    // Scale a unit bevel for frequently repeated soft edges.
    const geom = this.geometry(round ? 'soft' + round : 'box', () =>
      round ? new RoundedBoxGeometry(1, 1, 1, 1, round) : new BoxGeometry(),
    );
    const mesh = this.mesh(parent, geom, finish, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }

  tube(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    finish: Paint,
    top = 1,
    segments = 16,
  ) {
    const geom = this.geometry('tube/' + top + '/' + segments, () => new CylinderGeometry(top, 1, 1, segments));
    const mesh = this.mesh(parent, geom, finish, x, y, z);
    mesh.scale.set(radius, height, radius);
    return mesh;
  }

  pole(parent: Object3D, start: number[], end: number[], radius: number, finish: Paint, segments = 8) {
    const from = new Vector3(...start),
      to = new Vector3(...end);
    const center = from.clone().lerp(to, 0.5);
    const rod = this.tube(parent, center.x, center.y, center.z, radius, from.distanceTo(to), finish, 1, segments);
    rod.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
    return rod;
  }

  ring(parent: Object3D, x: number, y: number, z: number, radius: number, width: number, finish: Paint) {
    const geom = this.geometry('torus' + width, () => new TorusGeometry(1, width, 8, 32));
    const mesh = this.mesh(parent, geom, finish, x, y, z);
    mesh.scale.setScalar(radius);
    return mesh;
  }

  cone(parent: Object3D, x: number, y: number, z: number, radius: number, h: number, finish: Paint, sides = 8) {
    const mesh = this.mesh(
      parent,
      this.geometry('cone/' + sides, () => new ConeGeometry(1, 1, sides)),
      finish,
      x,
      y,
      z,
    );
    mesh.scale.set(radius, h, radius);
    return mesh;
  }

  ball(parent: Object3D, x: number, y: number, z: number, radius: number, finish: Paint, faceted = false) {
    const geom = this.geometry(faceted ? 'leaf' : 'ball', () =>
      faceted ? new IcosahedronGeometry(1, 0) : new SphereGeometry(1, 16, 10),
    );
    const mesh = this.mesh(parent, geom, finish, x, y, z);
    mesh.scale.setScalar(radius);
    return mesh;
  }

  custom(parent: Object3D, key: string, path: number[][], depth: number, finish: Paint, bevel = 0.02) {
    const geom = this.geometry('profile' + key, () => {
      const shape = new Shape();
      path.forEach(([x, y], i) => {
        if (!i) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      });
      shape.closePath();
      return new ExtrudeGeometry(shape, {
        steps: 1,
        depth,
        bevelEnabled: !!bevel,
        bevelSegments: 2,
        bevelSize: bevel,
        bevelThickness: bevel,
      });
    });
    return this.mesh(parent, geom, finish, 0, 0, -depth / 2);
  }

  text(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    value: string,
    color: string,
    font = '900 104px Arial',
    border = false,
  ) {
    const key = 'text' + value + color + font + width + height;
    const mat = this.material(key, () => {
      const h = 160,
        w = Math.round(Math.min(1536, (h * width) / height));
      // Domain names on the door are only 13 cm high. Preserve the letter spacing
      // at a lower raster size while still allowing for the closest camera and 2x DPR.
      const scale = Math.min(1, Math.max(0.32, height * (this.smallTextures ? 1.64 : 2.37)));
      const pixels = Math.ceil(w * scale),
        rows = Math.ceil(h * scale);
      const map = this.texture(key, pixels, rows, (ctx) => {
        ctx.scale(pixels / w, rows / h);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.font = font;
        ctx.shadowColor = color;
        const metrics = ctx.measureText(value);
        const ratio = Math.min(1.7, (w - 30) / Math.max(1, metrics.width));
        ctx.translate(w / 2, h / 2 + 5);
        ctx.scale(ratio, 1);
        ctx.shadowBlur = 12 * scale;
        ctx.fillText(value, 0, 0);
        ctx.shadowBlur = 0;
        ctx.fillText(value, 0, 0);
        ctx.restore();
        if (border) {
          ctx.lineWidth = 5;
          ctx.strokeRect(5, 5, w - 10, h - 10);
        }
      });
      return new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide });
    });
    const text = this.mesh(
      parent,
      this.geometry('plane', () => new PlaneGeometry()),
      mat,
      x,
      y,
      z,
    );
    text.scale.set(width, height, 1);
    text.renderOrder = 2;
    return text;
  }

  private falloff() {
    return this.texture('pool', 128, 128, (ctx) => {
      const radial = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [stop, value] of [
        [0, 1],
        [0.12, 0.87],
        [0.35, 0.43],
        [0.58, 0.2],
        [1, 0],
      ]) {
        radial.addColorStop(stop, 'rgba(255,255,255,' + value + ')');
      }
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, 128, 128);
    });
  }

  light(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    color: string,
    intensity: number,
    mode: 'air' | 'wall' | 'floor' = 'air',
  ) {
    const tex = this.falloff();
    const sprite = mode === 'air';
    const key = 'light/' + sprite + color + intensity;
    const mat = this.material(key, () => {
      const params = {
        map: tex,
        transparent: true,
        depthWrite: false,
        color,
        opacity: intensity,
        blending: AdditiveBlending,
      };
      const m = sprite ? new SpriteMaterial(params) : new MeshBasicMaterial(params);
      this.flares.add(m);
      m.userData.base = intensity;
      return m;
    });
    const node = sprite
      ? new Sprite(mat as SpriteMaterial)
      : new Mesh(
          this.geometry('plane', () => new PlaneGeometry()),
          mat,
        );
    if (mode === 'floor') node.rotation.x = -Math.PI / 2;
    node.position.set(x, y, z);
    node.scale.set(width, height, 1);
    node.renderOrder = 1;
    node.userData.effect = sprite ? 'glow' : 'pool';
    parent.add(node);
    return node;
  }

  shadow(parent: Object3D, x: number, y: number, z: number, width: number, height: number, strength = 0.8) {
    const mat = this.material(
      'shadow' + strength,
      () =>
        new MeshBasicMaterial({
          map: this.falloff(),
          color: '#00020c',
          opacity: strength,
          transparent: true,
          depthWrite: false,
        }),
    );
    const shade = this.mesh(
      parent,
      this.geometry('plane', () => new PlaneGeometry()),
      mat,
      x,
      y,
      z,
    );
    shade.rotation.x = -Math.PI / 2;
    shade.userData.effect = 'shade';
    shade.scale.set(width, height, 1);
    return shade;
  }

  animate(owner: Group, run: (t: number) => void) {
    this.batch.add(owner);
    this.turns.push(run);
  }

  // Instanced translucent planes. Each quad's local Z is zero, so its unused depth scale stores opacity.
  // Glows face the camera, pools and shadows retain the actual orientation of the surface.
  private packEffects(group: Group, items: Array<Mesh | Sprite>, key: string, inverse: Matrix4) {
    const glow = key === 'glow',
      shadow = key === 'shade';
    const mat = this.material(
      'batch/' + key,
      () =>
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          ...(shadow ? {} : { blending: AdditiveBlending }),
          fog: true,
          uniforms: {
            ...UniformsLib.fog,
            pool: { value: this.maps.get('pool') },
            energy: shadow ? { value: 1 } : this.exposure,
          },
          vertexShader: `
        varying vec2 at;
        varying vec4 paint;
        #include <fog_pars_vertex>
        void main(){
          at=uv;
          paint=vec4(instanceColor,length(instanceMatrix[2].xyz));
          mat4 transform=modelViewMatrix*instanceMatrix;
          vec4 mvPosition=transform*vec4(position,1.);
          ${glow ? 'mvPosition=transform[3];mvPosition.xy+=position.xy*vec2(length(transform[0].xyz),length(transform[1].xyz));' : ''}
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }
      `,
          fragmentShader: `
        uniform sampler2D pool;
        uniform float energy;
        varying vec2 at;
        varying vec4 paint;
        #include <fog_pars_fragment>
        void main(){
          gl_FragColor=vec4(paint.rgb,paint.a*texture2D(pool,at).a*energy);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
        }),
    );
    const inst = new InstancedMesh(
      this.geometry('plane', () => new PlaneGeometry()),
      mat,
      items.length,
    );
    inst.renderOrder = shadow ? 0 : 1;
    const m = new Matrix4();
    items.forEach((item, i) => {
      const original = item.material as MeshBasicMaterial | SpriteMaterial;
      m.multiplyMatrices(inverse, item.matrixWorld);
      const alpha = original.userData.base ?? original.opacity;
      for (let j = 8; j < 11; j++) m.elements[j] *= alpha;
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, original.color);
      item.removeFromParent();
    });
    group.add(inst);
  }

  // Pack the static parts of each diorama into instanced meshes by shape. Opaque paints
  // use instance colors, keeping all of a building's walls in a single draw.
  pack(group: Group) {
    const groups = new Map<string, Mesh<BufferGeometry, Material>[]>();
    const effects = new Map<string, (Mesh | Sprite)[]>();
    const gather = (node: Object3D) => {
      if (node instanceof Group && this.external.has(node)) return;
      if (node instanceof Group && this.batch.has(node)) {
        this.pack(node);
        return;
      }
      const effect = node.userData.effect;
      if (effect && (node instanceof Mesh || node instanceof Sprite)) {
        if (!effects.has(effect)) effects.set(effect, []);
        effects.get(effect)!.push(node);
      } else if (
        node instanceof Mesh &&
        node.material instanceof Material &&
        (!node.material.transparent || this.animatedPaint.has(node.material))
      ) {
        const mat = node.material;
        const key =
          node.geometry.uuid +
          (this.animatedPaint.has(mat)
            ? mat.uuid
            : mat instanceof MeshStandardMaterial
              ? 'body/' + mat.metalness + '/' + mat.roughness
              : 'lamp');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(node);
      }
      node.children.forEach(gather);
    };
    group.children.forEach(gather);
    group.updateWorldMatrix(true, true);
    const inv = group.matrixWorld.clone().invert();
    for (const [effect, items] of effects) if (items.length > 1) this.packEffects(group, items, effect, inv);
    for (const meshes of groups.values()) {
      if (meshes.length < 2) continue;
      const base = meshes[0].material as MeshStandardMaterial | MeshBasicMaterial;
      const animated = this.animatedPaint.has(base);
      const mat = animated
        ? base
        : this.material('batch/' + base.uuid, () => {
            const shared = base.clone();
            shared.color.setScalar(1);
            if (shared instanceof MeshBasicMaterial) {
              this.signs.add(shared);
              shared.userData.base = shared.color.clone();
            }
            return shared;
          });
      const inst = new InstancedMesh(meshes[0].geometry, mat, meshes.length);
      inst.receiveShadow = inst.castShadow = meshes[0].castShadow;
      const m = new Matrix4();
      meshes.forEach((mesh, i) => {
        inst.setMatrixAt(i, m.multiplyMatrices(inv, mesh.matrixWorld));
        if (!animated)
          inst.setColorAt(
            i,
            mesh.material.userData.base ?? (mesh.material as MeshStandardMaterial | MeshBasicMaterial).color,
          );
        mesh.removeFromParent();
      });
      group.add(inst);
    }
  }

  private lastLightCount = 0;
  illuminate(energy: number) {
    // At a steady hour no colour changes until a newly built block brings in extra lamps.
    const count = this.signs.size + this.flares.size;
    if (count === this.lastLightCount && Math.abs(this.exposure.value - energy) < 0.00001) return;
    this.lastLightCount = count;
    this.exposure.value = energy;
    this.signs.forEach((m) => m.color.copy(m.userData.base).multiplyScalar(energy));
    this.flares.forEach((m) => {
      m.opacity = m.userData.base * energy;
    });
  }

  dispose() {
    this.closed = true;
    this.onDispose.forEach((fn) => fn());
    this.root.traverse((node) => {
      if (node instanceof InstancedMesh) node.dispose();
    });
    this.shapes.forEach((g) => g.dispose());
    this.maps.forEach((t) => {
      t.dispose();
      if (typeof HTMLCanvasElement !== 'undefined' && t.image instanceof HTMLCanvasElement) {
        t.image.width = 0;
        t.image.height = 0;
      }
    });
    this.paint.forEach((m) => m.dispose());
  }
}
