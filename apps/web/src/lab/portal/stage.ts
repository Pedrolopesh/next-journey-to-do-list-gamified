import { type ArchTheme } from '../../qg/portal/arch';
import { createArchStage } from '../../qg/portal/stage';
import { type PortalStage, SCENE_H, SCENE_W, type SceneEnv } from '../../qg/scenes/types';

export type PortalDesign = 'arch' | 'previous';

type Options = {
  design: () => PortalDesign;
  theme: () => ArchTheme;
  /** `true` keeps the arch open and waiting, to look at the drawing. */
  hold: () => boolean;
  /** The screen is covered: time to put the new chapter in place. */
  onCrossed: () => void;
};

/** The previous portal darkened the screen a moment after opening. */
const DARK_AT = 1.5;
const FADE_SECONDS = 0.5;

/** The app's arch or, to compare, the portal each scenery draws, followed by a dark fade. */
export function createPortalStage({ design, theme, hold, onCrossed }: Options): PortalStage {
  const arch = createArchStage({ theme, crossing: () => !hold(), onCrossed });
  let since: number | null = null;
  let crossed = false;
  let landedAt: number | null = null;

  const dark = (env: SceneEnv, alpha: number): void => {
    env.ctx.save();
    env.ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    env.ctx.fillStyle = '#000000';
    env.ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    env.ctx.restore();
  };

  const isArch = (): boolean => design() === 'arch';

  return {
    enabled: isArch,
    items(env, groundY) {
      since = env.arrivedFor;
      if (since === null) crossed = false;
      return isArch() ? arch.items(env, groundY) : [];
    },
    hero: (env) => (isArch() ? arch.hero(env) : null),
    walking: () => isArch() && (arch.walking?.() ?? false),
    overlay(env, groundY) {
      if (isArch()) {
        arch.overlay?.(env, groundY);
        return;
      }
      if (since !== null) {
        if (since > DARK_AT) dark(env, (since - DARK_AT) / FADE_SECONDS);
        if (!crossed && since >= DARK_AT + FADE_SECONDS) {
          crossed = true;
          landedAt = env.t;
          onCrossed();
        }
        return;
      }
      if (landedAt === null) return;
      const left = 1 - (env.t - landedAt) / FADE_SECONDS;
      if (left <= 0) landedAt = null;
      else dark(env, left);
    },
  };
}
