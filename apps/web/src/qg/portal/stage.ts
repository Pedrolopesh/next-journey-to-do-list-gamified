import { JOURNEY_STOPS, journeyX } from '../engine';
import { type PortalStage, SCENE_H, SCENE_W, type SceneEnv } from '../scenes/types';
import { ARCH_X, type ArchTheme, drawArch } from './arch';
import { CROSSING_SECONDS, entryPose, OPEN_AT, portalFrame, TIMING } from './timeline';

type Options = {
  theme: () => ArchTheme;
  /** `true` once the chapter is ending: until then the arch opens and waits for the character. */
  crossing: () => boolean;
  /** The screen is covered: time to put the new chapter in place. */
  onCrossed: () => void;
  /** The cover is gone: the crossing is over. */
  onLanded?: () => void;
};

/** The arch at the end of the journey: the character walks into it and a flash covers the screen. */
export function createArchStage({ theme, crossing, onCrossed, onLanded }: Options): PortalStage {
  /** Clock of the crossing on the current frame; `null` while the character is on the way. */
  let now: number | null = null;
  /** Seconds the arch stood open before the crossing was asked for. */
  let waited: number | null = null;
  let crossed = false;
  /** Scene time the new chapter appeared, while the cover is still fading out. */
  let landedAt: number | null = null;

  const clock = (arrivedFor: number | null): number | null => {
    if (arrivedFor === null) {
      waited = null;
      crossed = false;
      return null;
    }
    if (!crossing()) {
      waited = null;
      return Math.min(arrivedFor, OPEN_AT);
    }
    // A long wait must not skip the walk into the arch
    waited ??= Math.max(0, arrivedFor - OPEN_AT);
    return arrivedFor - waited;
  };

  const cover = (env: SceneEnv, alpha: number): void => {
    env.ctx.save();
    env.ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    env.ctx.fillStyle = theme().energy[3];
    env.ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    env.ctx.restore();
  };

  return {
    enabled: () => true,
    items(env, groundY) {
      now = clock(env.arrivedFor);
      if (now === null) return [];
      const frame = portalFrame(now);
      return [{ y: groundY - 1, draw: () => drawArch(env, theme(), frame, groundY) }];
    },
    hero() {
      if (now === null) return null;
      const { enter } = portalFrame(now);
      return enter > 0 ? entryPose(enter, journeyX(JOURNEY_STOPS), ARCH_X) : null;
    },
    walking() {
      if (now === null) return false;
      const { enter } = portalFrame(now);
      return enter > 0 && enter < 1;
    },
    overlay(env, groundY) {
      if (now !== null) {
        const { flash } = portalFrame(now);
        if (flash > 0) {
          env.ctx.save();
          env.ctx.fillStyle = theme().energy[3];
          env.ctx.globalAlpha = Math.min(1, flash * 1.6);
          env.ctx.beginPath();
          env.ctx.arc(ARCH_X, groundY - 32, 10 + flash * flash * 460, 0, Math.PI * 2);
          env.ctx.fill();
          env.ctx.restore();
        }
        if (!crossed && now >= CROSSING_SECONDS) {
          crossed = true;
          landedAt = env.t;
          cover(env, 1);
          onCrossed();
        }
        return;
      }
      if (landedAt === null) return;
      const left = 1 - (env.t - landedAt) / TIMING.flash;
      if (left > 0) {
        cover(env, left);
        return;
      }
      landedAt = null;
      onLanded?.();
    },
  };
}
