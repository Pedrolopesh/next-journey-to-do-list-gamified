import { afterEach, describe, expect, it, vi } from 'vitest';

import { createMusic } from './music';

const url = (slug: string) => `https://audio.example.com/${slug}.m4a`;
const manifest = {
  v: 1,
  tracks: ['beach', 'castle'].map((slug) => ({
    slug,
    url: url(slug),
    bytes: 1,
    sha256: 'a'.repeat(64),
  })),
};

async function setup() {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(JSON.stringify(manifest))));
  const played: string[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    played.push(this.src);
    return Promise.resolve();
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  const button = document.createElement('button');
  button.hidden = true;
  const music = createMusic(button, button, 'beach');
  await music.load();
  return { music, button, played, pause };
}

describe('site music', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('starts off and shows the button once the tracks are known', async () => {
    const { music, button, played } = await setup();
    music.choose('castle');
    expect(button.hidden).toBe(false);
    expect(played).toEqual([]);
  });

  it('follows the chosen scenery while on, and stops when turned off', async () => {
    const { music, button, played, pause } = await setup();
    button.click();
    music.choose('castle');
    expect(played).toEqual([url('beach'), url('castle')]);
    expect(button.textContent).toBe('Desligar música');
    pause.mockClear();
    button.click();
    expect(pause).toHaveBeenCalled();
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });
});
