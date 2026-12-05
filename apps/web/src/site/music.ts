import type { AudioManifest } from '@nextjourney/contracts';

/**
 * Background music of the presentation page: the same tracks the app downloads, one per scenery. It
 * starts off (browsers block sound that nobody asked for) and the button turns it on and off.
 */
export function createMusic(button: HTMLButtonElement, label: HTMLElement, initial: string) {
  const player = new Audio();
  player.loop = true;
  player.preload = 'none';
  player.volume = 0.5;
  let tracks = new Map<string, string>();
  let scene = initial;
  let on = false;

  const apply = (): void => {
    const url = tracks.get(scene);
    if (on && url && !document.hidden) {
      if (player.src !== url) player.src = url;
      // Refused or unreachable: the button goes back to off
      void player.play().catch((cause: unknown) => {
        // A newer choice replaced this track while it was loading
        if (cause instanceof DOMException && cause.name === 'AbortError') return;
        set(false);
      });
    } else player.pause();
  };

  const set = (value: boolean): void => {
    on = value;
    button.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'Desligar música' : 'Ligar música';
    apply();
  };

  button.onclick = () => {
    set(!on);
  };
  document.addEventListener('visibilitychange', apply);

  return {
    /** The list of tracks; without it the button stays hidden. */
    async load(): Promise<void> {
      const response = await fetch('/audio/manifest.json');
      // Only the type from the contracts: its validator would double the weight of the page
      const manifest = (await response.json()) as AudioManifest;
      tracks = new Map(
        manifest.tracks
          .filter((track) => track.url.startsWith('https://'))
          .map((track) => [track.slug, track.url]),
      );
      button.hidden = tracks.size === 0;
    },
    choose(slug: string): void {
      scene = slug;
      apply();
    },
  };
}
