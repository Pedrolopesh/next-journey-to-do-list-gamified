import { type AudioManifest, audioManifestSchema } from '@nextjourney/contracts';

export type ManifestIo = {
  fetchJson: (url: string) => Promise<unknown>;
  read: () => Promise<string | null>;
  save: (value: string) => Promise<void>;
};

const parse = (value: unknown): AudioManifest | null => {
  const result = audioManifestSchema.safeParse(value);
  return result.success ? result.data : null;
};

/** The fresh list when there is network, otherwise the last good one kept on the device. */
export async function loadManifest(
  url: string | undefined,
  io: ManifestIo,
): Promise<AudioManifest | null> {
  if (!url?.startsWith('https://')) return null;
  try {
    const fresh = parse(await io.fetchJson(url));
    if (fresh) {
      await io.save(JSON.stringify(fresh));
      return fresh;
    }
  } catch {
    // No network: falls back to the saved list
  }
  try {
    const saved = await io.read();
    return saved ? parse(JSON.parse(saved)) : null;
  } catch {
    return null;
  }
}
