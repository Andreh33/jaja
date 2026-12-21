import * as T from 'three';
import type { instrument } from '../sound';
import type { salvo } from './salvo';
import { position, releaseIn, warning, type Lob } from './grenade';

// One reusable silhouette, a hot fuse and a clock face on the ground.
// Offscreen throws keep their directional HUD cue and accelerating sound.
export function grenadeView(scene: T.Scene, sound: ReturnType<typeof instrument>, fx: ReturnType<typeof salvo>) {
  const root = new T.Group();
  root.name = 'Guerra · efectos de granada';
  const point = new T.Vector3();
  const model = new T.LatheGeometry([
    [0,-.099],[.051,-.091],[.089,-.052],[.096,-.024],[.092,-.016],[.096,-.008],
    [.091,.045],[.051,.093],[.041,.099],[.041,.135],[0,.135],
  ].map(([x,y])=>new T.Vector2(x,y)),12);
  const shell = new T.Mesh(model,new T.MeshStandardMaterial({color:0x55482a,metalness:.43,roughness:.48}));
  const pin = new T.Mesh(new T.BoxGeometry(.061,.039,.159),new T.MeshBasicMaterial({color:new T.Color(3.2,.33,.06)}));
  pin.position.set(0,.15,.025);
  shell.add(pin);
  const dial = new T.Mesh(new T.RingGeometry(.87,1,48),
    new T.MeshBasicMaterial({color:0xff5338,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide}));
  dial.rotation.x = -Math.PI/2;
  const timer = new T.Mesh(new T.RingGeometry(.65,.77,48),
    new T.MeshBasicMaterial({color:0xffc28c,transparent:true,opacity:.93,depthWrite:false,side:T.DoubleSide}));
  dial.add(timer);
  root.add(shell,dial);
  root.visible = false;
  scene.add(root);
  let id = -1, played = -1, tick = 0, launched = false, landed = false;
  function update(g: Lob | undefined, at: T.Vector3, yaw: number, dt: number) {
    root.visible = !!g && g.left > 0;
    if (!g) {
      id = played = -1;
      return;
    }
    if (g.id !== id) {
      id = g.id;
      tick = 0;
      launched = landed = false;
    }
    if (g.left <= 0) {
      if (played !== g.id) {
        played = g.id;
        fx.blast(g.end,.69);
        sound.emit('burst',g.end,.85,.86);
      }
      return;
    }
    const elapsed = -releaseIn(g);
    shell.visible = elapsed >= 0;
    if (shell.visible) {
      position(g,point);
      shell.position.copy(point);
      const spin = Math.min(elapsed, g.flight + .42);
      shell.rotation.set(spin*9.1,spin*5.3,1.26*spin);
      if (!launched) {
        launched = true;
        if (elapsed < .38) sound.emit('clip',g.start,.37,1.24);
      }
      if (elapsed >= g.flight && !landed) {
        landed = true;
        sound.emit('alloy',g.end,.53,1.81);
      }
    }
    const threat = warning(g,at,yaw);
    dial.visible = !!threat;
    if (!threat) return;
    const pulse = .5+.5*Math.cos(g.left*12 + Math.log(g.left+.075)*7);
    dial.position.copy(g.end);
    dial.position.y -= .064;
    dial.scale.setScalar(.52 + .1*pulse);
    dial.material.opacity = .46 + .49*pulse;
    timer.geometry.setDrawRange(0,6*Math.ceil(48*g.left/(g.flight+1.84)));
    pin.material.color.setRGB(1+3*pulse,.12+.12*pulse,.05);
    tick -= dt;
    if (tick <= 0 && dt > 0) {
      tick = Math.max(.112,Math.min(.46,g.left*.28));
      sound.hit('light',Math.sin(threat.angle)*.83,.41,g.left<.77?1.19:.81);
    }
  }
  return {
    update,
    dispose() {
      root.removeFromParent();
      for (const mesh of [shell, pin, dial, timer]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
