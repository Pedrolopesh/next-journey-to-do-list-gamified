import '../engine.css';
import './portal.css';

import { JOURNEY_STOPS } from '../../qg/engine';
import { archTheme, drawArch } from '../../qg/portal/arch';
import { OPEN_AT, portalFrame } from '../../qg/portal/timeline';
import { SCENES } from '../../qg/scenes';
import { type SceneEnv, type TimeOfDay, TIMES } from '../../qg/scenes/types';
import { choiceGroup, h, panel, row } from '../dom';
import { createLabEngine, initialState, stage } from '../engine-host';
import type { LabPage } from '../page';
import { createPortalStage, type PortalDesign } from '../portal/stage';

/** Where the character starts the demonstration of a chapter end. */
const START_STOP = 2;
const PREVIEW = { width: 90, height: 96, scale: 3 };

const JOURNEYS = SCENES.filter((scene) => scene.journey);

/** Close view of the open arch of each story, side by side. Returns the cleanup. */
function gallery(host: HTMLElement): () => void {
  const list = h('div', 'portal-gallery');
  const draws = JOURNEYS.map((scene) => {
    const canvas = document.createElement('canvas');
    canvas.width = PREVIEW.width * PREVIEW.scale;
    canvas.height = PREVIEW.height * PREVIEW.scale;
    canvas.setAttribute('aria-label', `Arco da história ${scene.name}`);
    list.append(h('figure', '', canvas, h('figcaption', '', scene.name)));
    const ctx = canvas.getContext('2d');
    return (t: number): void => {
      if (!ctx) return;
      ctx.setTransform(PREVIEW.scale, 0, 0, PREVIEW.scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, PREVIEW.width, PREVIEW.height);
      // The arch only needs the context and the clock of the scene
      const env = { ctx, t } as SceneEnv;
      drawArch(
        env,
        archTheme(scene.id),
        portalFrame(OPEN_AT),
        PREVIEW.height - 6,
        PREVIEW.width / 2,
      );
    };
  });
  host.append(list);
  let raf = 0;
  const tick = (now: number): void => {
    for (const draw of draws) draw(now / 1000);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
  };
}

export const portalPage: LabPage = {
  id: 'portal',
  label: 'Portal de capítulo',
  async mount(host) {
    const { wrap, canvas } = stage('Jornada com o portal de fim de capítulo');
    let design: PortalDesign = 'arch';
    let hold = false;
    const initial = {
      ...initialState(),
      sceneId: 'beach',
      journey: true,
      anim: 'walk' as const,
      stop: START_STOP,
    };
    const levels = (): number =>
      JOURNEYS.find((scene) => scene.id === initial.sceneId)?.levels ?? 1;
    const chapters = h('span');

    const portalStage = createPortalStage({
      design: () => design,
      theme: () => archTheme(lab.state.sceneId),
      hold: () => hold,
      onCrossed: () => {
        lab.state.rush = false;
        lab.engine.placeHero(0);
        lab.state.level = (lab.state.level % levels()) + 1;
        renderChapters();
      },
    });
    const lab = await createLabEngine(canvas, initial, portalStage);
    const { state } = lab;

    function renderChapters(): void {
      chapters.replaceChildren(
        row(
          'Capítulo',
          choiceGroup(
            Array.from({ length: levels() }, (_, i) => ({
              value: String(i + 1),
              label: String(i + 1),
            })),
            () => String(state.level),
            (v) => {
              state.level = Number(v);
            },
          ),
        ),
      );
    }

    const action = (label: string, run: () => void): HTMLButtonElement => {
      const button = h('button', 'chip portal-action', label);
      button.type = 'button';
      button.onclick = run;
      return button;
    };
    const restart = (stop: number): void => {
      hold = false;
      state.rush = false;
      lab.engine.placeHero(stop);
    };

    renderChapters();
    host.append(
      h('h1', '', 'Portal de capítulo'),
      h(
        'p',
        'lead',
        'O que acontece quando um capítulo termina: um arco em pixel art sai do chão, se abre com a luz da história, o personagem entra, um clarão cobre a tela e o capítulo seguinte aparece. É o portal do app, em validação; o anterior fica aqui para comparar.',
      ),
      wrap,
      panel(
        'Demonstração',
        row(
          'Ação',
          action('Completar capítulo', () => {
            restart(START_STOP);
            state.rush = true;
            state.stop = JOURNEY_STOPS;
          }),
          action('Ver o portal aberto', () => {
            restart(JOURNEY_STOPS);
            hold = true;
          }),
          action('Voltar ao caminho', () => {
            restart(START_STOP);
          }),
        ),
        row(
          'Portal',
          choiceGroup<PortalDesign>(
            [
              { value: 'arch', label: 'Arco em pixel art (o do app)' },
              { value: 'previous', label: 'Anterior' },
            ],
            () => design,
            (v) => {
              design = v;
            },
          ),
        ),
        row(
          'História',
          choiceGroup(
            JOURNEYS.map((scene) => ({ value: scene.id, label: scene.name })),
            () => state.sceneId,
            (v) => {
              state.sceneId = v;
              initial.sceneId = v;
              state.level = 1;
              renderChapters();
              restart(START_STOP);
            },
          ),
        ),
        chapters,
        row(
          'Hora',
          choiceGroup<TimeOfDay>(
            TIMES,
            () => state.time,
            (v) => {
              state.time = v;
            },
          ),
        ),
      ),
    );
    const gallerySection = panel('O arco em cada história');
    host.append(gallerySection);
    const stopGallery = gallery(gallerySection);
    return () => {
      stopGallery();
      lab.destroy();
    };
  },
};
