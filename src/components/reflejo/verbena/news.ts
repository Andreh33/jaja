import type { homes } from '../casa/world';
import { local, rise } from '../casa/plan';
import type { TownCue, Talk } from './guion';
type Report = Extract<TownCue, `news${string}`>;
const headlines: Partial<Record<TownCue, [Report, string]>> = {
  married: ['newsWedding', 'Boda exprés en el ayuntamiento'],
  fridge: ['newsGame', 'Vuelo sin motor de una nevera'],
  fridgeRecord: ['newsGame', 'Nuevo récord de lanzamiento'],
  taxiDone: ['newsTaxi', 'Un taxi llega a su destino'],
  drunkExit: ['newsTaxi', 'El último viaje de la noche'],
  catPrank: ['newsPet', 'El gato vuelve a probar la gravedad'],
  cavyCar: ['newsPet', 'Una cobaya al volante'],
  radarDog: ['newsPet', 'Un perro se lleva el radar'],
  followDog: ['newsPet', 'Una amistad a cuatro patas'],
  petLook: ['newsPet', 'Pasarela de mascotas'],
  egg: ['newsPrank', 'Lluvia de huevos en el barrio'],
  trunk: ['newsPrank', 'Un pasajero en el maletero'],
  bellPrank: ['newsPrank', 'El misterio del telefonillo'],
  chair: ['newsPrank', 'Primera fila con silla de plástico'],
  keysFound: ['newsPrank', 'Aparecen las llaves perdidas'],
  mask: ['newsPrank', 'Ni tocar el pasamontañas'],
  party: ['newsHome', 'Fiesta privada en el patio'],
  dance: ['newsHome', 'Latech estrena coreografía'],
  complaint: ['newsHome', 'Un vecino denuncia la fiesta'],
  bargain: ['newsMarket', 'Acuerdo en el mercadillo'],
};
type Story = { cue: Report; title: string; place: string; photo?: HTMLCanvasElement };
function paint(
  canvas: HTMLCanvasElement,
  s: Story | undefined,
  index: number,
  total: number,
  phase: number,
) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const w = canvas.width,
    h = canvas.height;
  g.save();
  g.setTransform(w / 640, 0, 0, h / 360, 0, 0);
  const background = g.createLinearGradient(0, 0, 540, 320);
  background.addColorStop(0, '#024457');
  background.addColorStop(1, '#121834');
  g.fillStyle = background;
  g.fillRect(0, 0, 640, 360);
  if (s?.photo) {
    const zoom = 1 + 0.06 * phase;
    g.drawImage(s.photo, 320 * (1 - zoom), 180 * (1 - zoom), 640 * zoom, 360 * zoom);
  } else {
    g.strokeStyle = '#52b89b';
    g.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      g.beginPath();
      g.ellipse(493, 150, 108, 5 + i * 6, 0.42 + i * 0.04 + phase * 0.6, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#fffcde';
    g.font = '900 60px sans-serif';
    g.fillText('LA VEGA', 27, 153);
    g.fillText('AL DÍA', 27, 211);
  }
  g.fillStyle = '#072038';
  g.fillRect(18, 18, 150, 40);
  g.fillRect(0, 260, 640, 100);
  g.fillStyle = '#f6faf8';
  g.font = '900 22px sans-serif';
  g.fillText('LATECH', 30, 46);
  g.fillStyle = '#ffc34e';
  g.fillRect(124, 18, 44, 40);
  g.fillStyle = '#072038';
  g.fillText('TV', 130, 46);
  g.fillStyle = '#ff795d';
  g.fillRect(20, 225, 222, 35);
  g.fillStyle = '#071f2d';
  g.font = 'bold 18px sans-serif';
  g.fillText(s ? 'ÚLTIMA HORA' : 'AVANCE', 33, 249);
  g.fillStyle = '#fffef6';
  g.font = 'bold 31px sans-serif';
  g.fillText(s?.title ?? 'Noticias de tu partida', 20, 301, 600);
  g.fillStyle = '#9edfdc';
  g.font = 'bold 18px sans-serif';
  g.fillText(s ? s.place.toUpperCase() : 'PRÓXIMAMENTE · CRÓNICA LOCAL', 21, 335, 498);
  if (s) g.fillText(index + 1 + ' / ' + total, 563, 335);
  g.fillStyle = '#ffc34e';
  g.fillRect(0, 354, 640 * phase, 6);
  g.restore();
}
export function newsroom(houses: ReturnType<typeof homes>, say: Talk, published?:(s:Story)=>void) {
  const feed: Story[] = [];
  let pending: Story | undefined,
    when = 0,
    lastShot = -10000,
    lastDamage = -20000;
  let now = 0,
    place = 'La Vega',
    wanted = false,
    broken: number | undefined,
    nextFrame = 0,
    storyAt = 0,
    index = 0,
    playing = false,
    announced: Story | undefined;
  function submit(cue: Report, title: string) {
    if (pending && cue === 'newsCrash') return;
    pending = { cue, title, place };
    when = now + 300;
  }
  function note(cue: TownCue) {
    const pair = headlines[cue];
    if (pair) submit(...pair);
  }
  function afterDraw(
    source: HTMLCanvasElement,
    time: number,
    here: string,
    lost: number,
    pursuit: boolean,
    body: { x: number; y?: number; z: number },
  ) {
    now = time;
    place = here;
    if (pursuit && !wanted) submit('newsPolice', 'Persecución en las calles');
    if (broken !== undefined && lost > broken && now - lastDamage > 13000) {
      lastDamage = now;
      submit('newsCrash', 'Destrozos en plena calle');
    }
    broken = lost;
    wanted = pursuit;
    if (pending && now >= when && now - lastShot > 1800 && source.width > 0 && source.height > 0) {
      // Copy the WebGL framebuffer in the same frame. Never read the DOM, ask for screen capture or upload it.
      const photo = document.createElement('canvas');
      photo.width = 576;
      photo.height = 324;
      const c = photo.getContext('2d');
      const w = Math.min(source.width, (source.height * 16) / 9),
        h = (w * 9) / 16;
      if (c)
        try {
          c.drawImage(source, (source.width - w) / 2, (source.height - h) / 2, w, h, 0, 0, 576, 324);
          pending.photo = photo;
        } catch {
          /* no image for this edition */
        }
      feed.unshift(pending);
      published?.(pending);
      if (feed.length > 7) feed.pop();
      pending = undefined;
      lastShot = time;
      index = 0;
      storyAt = time;
    }
    if (now < nextFrame) return;
    nextFrame = now + 180;
    let reached = false;
    for (const [id, site] of houses.sites) {
      const screen = site.model?.screen;
      if (!screen) continue;
      const p = local(id, body);
      if (Math.hypot(p.x - 9, p.z - 7) > 15) continue;
      if (!playing) {
        storyAt = time;
        index = 0;
        playing = true;
      }
      if (time - storyAt >= 9200) {
        storyAt = time;
        index = (index + 1) % Math.max(1, feed.length);
        if (feed.length > 1) announced = undefined;
      }
      reached = true;
      const story = feed[index];
      paint(screen.image, story, index, feed.length, (time - storyAt) / 9200);
      screen.needsUpdate = true;
      if (
        story &&
        story !== announced &&
        site.plan.objects.some((o) => o.kind === 'tv' && !o.off &&
          !!o.floor === (!!site.plan.upper && (body.y ?? 0) > rise - .74) &&
          Math.hypot(p.x - o.x, p.z - o.z) < 4.2)
      ) {
        say(story.cue, body.x, body.z);
        announced = story;
      }
    }
    if (!reached) {
      playing = false;
      announced = undefined;
    }
  }
  return {
    note,
    leaving(){
      // Don't illustrate a headline with the next town when the player
      // travels from a paused transaction before its first draw.
      if(!pending)return;
      feed.unshift(pending);
      if(feed.length>7)feed.pop();
      published?.(pending);pending=undefined;index=0;storyAt=now;
    },
    headline(title:string){submit('newsMarket',title);when=now},
    theatre(delivered:boolean){submit('newsHome',delivered?'El vestido llega a tiempo al teatro':'Un mantel salva la función de Puebla')},
    afterDraw,
    get size() {
      return feed.length;
    },
    reset() {
      feed.length = 0;
      pending = announced = undefined;
      broken = undefined;
      wanted = playing = false;
      lastDamage = -20000;
      lastShot = -10000;
    },
  };
}
