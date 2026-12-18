import { Vector3, type Group, type Raycaster, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { driverView, setCockpit, updateCarMirrors, dashboardHit } from './vehicles';

function progress(t: number) {
  return t * t * (3 - 2 * t);
}

// A short lens push cuts at full black. Interpolating through the actual bonnet would
// show the underside of the roof, the windscreen and the reverse of the dashboard.
export function driverCamera(canvas: HTMLCanvasElement, camera: PerspectiveCamera) {
  let car: Group | undefined,
    opening = 0,
    covered = false,
    lastGaze = 0;
  const panel = canvas.parentElement;
  const target = new Vector3();
  const near = camera.near;
  const requested = (item: Group | undefined) => {
    if (car === item) return;
    if (car) {
      car.userData.atWheel = false;
      setCockpit(car, false);
    }
    car = item;
    if (car) {
      car.userData.atWheel = true;
      setCockpit(car, true);
    }
  };
  return {
    get active() {
      return !!car;
    },
    get vehicle() {
      return car;
    },
    hit(ray: Raycaster) {
      return car && opening < 0.38 ? dashboardHit(car, ray) : null;
    },
    advance(vehicle: Group | undefined, dt: number) {
      if (vehicle === car && opening === 0 && !covered) return;
      const enter = vehicle !== car;
      opening = Math.max(0, Math.min(1, opening + dt * (enter ? 4.186 : -2.531)));
      covered = opening === 1;
      if (covered) requested(vehicle);
      panel?.style.setProperty('--shutter', String(progress(opening)));
      camera.near = car ? 0.041 : near;
    },
    pose(x: number, y: number, time: number, gaze: number | undefined, rolling?: Group) {
      if (!car) {
        if (!opening) return;
        camera.fov *= 1 - 0.192 * progress(opening);
      } else {
        const { eye, target: forward, fov } = driverView(car, camera.aspect);
        camera.position.copy(eye);
        // Keep a small amount of engine and suspension vibration in the seated perspective.
        camera.position.y += Math.sin(time * 29.84) * 0.00044 + Math.sin(time * 7.53) * 0.00086;
        if (rolling === car) {
          const wide = Math.min(1, Math.max(0, (camera.aspect - 0.65) / 0.696));
          if (gaze !== undefined) lastGaze = gaze;
          const pan = progress(lastGaze);
          const yaw = 0.213 + 1.314 * pan + x * (0.488 + 0.557 * wide);
          const pitch = 0.231 - pan * 0.521 - y * 0.476;
          camera.position.set(-0.045, 1.363, -0.514).applyMatrix4(car.matrixWorld);
          camera.position.y += lastGaze * 0.0081 * Math.sin(time * 8.15);
          target.set(Math.sin(yaw), pitch, -Math.cos(yaw)).add(camera.position);
          camera.lookAt(target);
          camera.fov = (103.2 - 42.6 * wide + pan * 17.82 * wide) * (1 - 0.116 * progress(opening));
        } else {
          camera.lookAt(forward);
          camera.rotateY(-x * 1.217);
          camera.rotateX(-y * 0.568);
          camera.fov = fov * (1 - 0.116 * progress(opening));
        }
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
    mirrors(renderer: WebGLRenderer, scene: Scene, time: number) {
      if (car) updateCarMirrors(car, renderer, scene, time);
    },
    dispose() {
      requested(undefined);
      panel?.style.removeProperty('--shutter');
    },
  };
}
