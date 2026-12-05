import { z } from 'zod';

/**
 * List of the downloadable tracks. It is a public static file: the app trusts a track only after its
 * hash matches, and accepts https addresses only.
 */
export const AUDIO_MANIFEST_VERSION = 1 as const;

/** Ceiling per track: a wrong or hostile manifest cannot fill the device. */
export const AUDIO_TRACK_MAX_BYTES = 8 * 1024 * 1024;

export const audioTrackSchema = z.object({
  /** Story slug (`beach`, `castle`...). With the hash, names the file kept on the device. */
  slug: z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),
  url: z.url({ protocol: /^https$/ }),
  bytes: z.number().int().positive().max(AUDIO_TRACK_MAX_BYTES),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export type AudioTrack = z.infer<typeof audioTrackSchema>;

export const audioManifestSchema = z.object({
  v: z.literal(AUDIO_MANIFEST_VERSION),
  tracks: z.array(audioTrackSchema).max(50),
});
export type AudioManifest = z.infer<typeof audioManifestSchema>;
