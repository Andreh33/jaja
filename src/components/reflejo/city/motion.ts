import { Box3, Matrix4, Vector3 } from 'three';
import { cranes, craneTravel, type CraneInput } from './cranes';
import type { Ground } from '../ground';
import type { structures } from '../materials';

// Pure functions of elapsed time. Only ornamentation moves. The authored layout,
// solid world, map, IDs, player movement and room snapshots stay independent.
export function mechanisms(ground: Ground, blocks: Pick<ReturnType<typeof structures>, 'update'>) {
  const box = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5));
  const rotation = new Matrix4();
  const links = ground.pieces.flatMap((piece) => {
    const motion = piece.part.motion;
    if (!motion) return [];
    const [x, y, z] = motion.pivot;
    const origin = new Matrix4().makeTranslation(x, y, z);
    const rest = new Matrix4().makeTranslation(-x, -y, -z).multiply(piece.matrix);
    return [{ piece, motion, origin, rest, rotation: NaN, vertical: NaN }];
  });
  return {
    update(time: number, input?: CraneInput) {
      for (const link of links) {
        const { piece, motion, origin, rest } = link;
        // Workshop owns detached parts. A restored mechanism re-enters at the
        // right phase and can be animated from the ground in the same frame.
        if (piece.dead) {
          link.rotation = NaN;
          continue;
        }
        const { axis, rate, swing, phase = 0 } = motion;
        const t = time * rate + phase;
        const { crane, lift, h, lever } = piece.part;
        const command = crane && input?.[crane];
        let angle = command
          ? Math.max(-craneTravel.turn, Math.min(craneTravel.turn, command.yaw))
          : swing === undefined
            ? t
            : swing * Math.sin(t);
        if (lever) {
          const pose = input?.[lever];
          const raw =
            axis === 'x'
              ? (pose?.yaw ?? 0) / craneTravel.turn
              : (pose?.lift ?? 0) / (pose && pose.lift < 0 ? craneTravel.down : craneTravel.up);
          angle = Math.max(-1, Math.min(1, raw)) * 0.418 * cranes[lever].turn;
        }
        const vertical =
          command && lift ? Math.max(-craneTravel.down, Math.min(craneTravel.up, command.lift)) : 0;
        // Stationary arms and handles can share a draw with thousands of
        // details. Avoid re-uploading their buffers on every stopped frame.
        // Invalidate on detachment so repairs always reapply the live pose.
        if (
          input &&
          (lever || crane) &&
          Math.abs(link.rotation - angle) < 1e-8 &&
          Math.abs(link.vertical - vertical) < 1e-7
        )
          continue;
        link.rotation = angle;
        link.vertical = vertical;
        if (axis === 'x') rotation.makeRotationX(angle);
        else if (axis === 'y') rotation.makeRotationY(angle);
        else rotation.makeRotationZ(angle);
        piece.matrix.multiplyMatrices(origin, rotation).multiply(rest);
        if (command && lift) {
          const dy = vertical;
          if (lift === 'magnet') piece.matrix.elements[13] += dy;
          else {
            // The rope's upper eye remains attached to the jib. Positive
            // hoist shortens it from the lower end; its local Y axis is vertical.
            piece.matrix.elements[13] += dy * 0.5;
            piece.matrix.elements[5] = h - dy;
          }
        }
        piece.inverse.copy(piece.matrix).invert();
        piece.box.copy(box).applyMatrix4(piece.matrix);
        blocks.update(piece);
      }
    },
  };
}
