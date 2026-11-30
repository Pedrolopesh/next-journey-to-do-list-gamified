import '../engine.css';
import './stories.css';

import { SCENES } from '../../qg/scenes';
import { type TimeOfDay, TIMES } from '../../qg/scenes/types';
import { choiceGroup, h, panel, row } from '../dom';
import { createLabEngine, initialState, stage } from '../engine-host';
import type { LabPage } from '../page';
import { STORY_SCRIPTS, type StoryScript } from '../stories/content';

type Mode = 'one' | 'all';

function storyPage(story: StoryScript): LabPage {
  return {
    id: `historia-${story.slug}`,
    label: story.name,
    section: 'Histórias',
    async mount(host) {
      const { wrap, canvas } = stage(`Cenário da história ${story.name}`);
      const lab = await createLabEngine(canvas, {
        ...initialState(),
        sceneId: story.slug,
        journey: true,
        anim: 'walk',
      });
      const { state } = lab;
      let mode: Mode = 'one';
      let part = 1;
      const levels = SCENES.find((scene) => scene.id === story.slug)?.levels ?? 1;
      const reader = h('article', 'story-reader');
      const picker = h('span');

      /** Opens a part: the text and the scenery level where it happens. */
      const open = (next: number): void => {
        part = next;
        // A story with more parts than the scenery has levels keeps the last one
        state.level = Math.min(next, levels);
        renderPicker();
        renderReader();
      };

      const section = (index: number): HTMLElement => {
        const { title, text } = story.parts[index] as StoryScript['parts'][number];
        return h(
          'section',
          'story-part',
          h('p', 'story-number', `Parte ${index + 1} de ${story.parts.length}`),
          h('h2', '', title),
          h('p', 'story-text', text),
        );
      };

      function renderReader(): void {
        if (mode === 'all') {
          reader.replaceChildren(...story.parts.map((_, index) => section(index)));
          return;
        }
        const last = part === story.parts.length;
        const next = h('button', 'chip story-next', last ? 'Ler do começo' : 'Próxima parte');
        next.type = 'button';
        next.onclick = () => {
          open(last ? 1 : part + 1);
          wrap.scrollIntoView({ block: 'start', behavior: 'smooth' });
        };
        reader.replaceChildren(section(part - 1), next);
      }

      function renderPicker(): void {
        picker.replaceChildren(
          row(
            'Parte',
            choiceGroup(
              story.parts.map((_, index) => ({
                value: String(index + 1),
                label: String(index + 1),
              })),
              () => String(part),
              (v) => {
                open(Number(v));
              },
            ),
          ),
        );
      }

      renderPicker();
      renderReader();
      host.append(
        h('h1', '', story.name),
        h(
          'p',
          'lead',
          `As ${story.parts.length} partes que o app mostra, cada uma num nível do cenário. As próximas ficam fora do repositório.`,
        ),
        wrap,
        panel(
          'Leitura',
          row(
            'Mostrar',
            choiceGroup<Mode>(
              [
                { value: 'one', label: 'Uma parte por vez' },
                { value: 'all', label: 'História inteira' },
              ],
              () => mode,
              (v) => {
                mode = v;
                renderReader();
              },
            ),
          ),
          picker,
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
        reader,
      );
      return lab.destroy;
    },
  };
}

/** One page for the story of each journey scenery, under the "Histórias" menu item. */
export const STORY_PAGES: LabPage[] = STORY_SCRIPTS.map(storyPage);
