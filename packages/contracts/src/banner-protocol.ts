import { z } from 'zod';

/**
 * Message protocol between the app (React Native) and the banner (WebView).
 * Every message follows { v: 1, type, payload } and is validated with these schemas on both sides.
 * An invalid message is dropped and raises an ERROR. The banner never calls the API.
 */
export const BANNER_PROTOCOL_VERSION = 1 as const;

// ---------------------------------------------------------------------------
// Tipos de dado
// ---------------------------------------------------------------------------

export const sceneKindSchema = z.enum(['qg', 'journey', 'map']);
export type SceneKind = z.infer<typeof sceneKindSchema>;

export const timeOfDaySchema = z.enum(['morning', 'afternoon', 'night']);
export type TimeOfDay = z.infer<typeof timeOfDaySchema>;

/** Identifier of a piece or color of the LPC catalog (e.g. `hair-bob`, `dark_brown`). */
const lpcKeySchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9_-]+$/);

/**
 * Full LPC look, at the level of detail of the lab: body, skin color, hair and its color,
 * top, trousers and shoes with their colors. `null` = no piece (e.g. bald, barefoot).
 */
export const lpcLookSchema = z.object({
  bodyType: z.enum(['male', 'female']),
  skin: lpcKeySchema,
  hair: lpcKeySchema.nullable(),
  hairColor: lpcKeySchema,
  torso: lpcKeySchema.nullable(),
  torsoColor: lpcKeySchema,
  legs: lpcKeySchema.nullable(),
  legsColor: lpcKeySchema,
  feet: lpcKeySchema.nullable(),
  feetColor: lpcKeySchema,
});
export type LpcLook = z.infer<typeof lpcLookSchema>;

/**
 * Keys of the character layers (saved at sign-up). `skin`, `hair`, `outfit` and `accessory` are the
 * simple keys of the app (and of the achievement rewards); `look` is the detailed LPC look and, when
 * present, the banner uses it instead of the map of simple keys.
 */
export const characterLayersSchema = z.object({
  skin: z.string().min(1),
  hair: z.string().min(1),
  outfit: z.string().min(1),
  accessory: z.string().min(1).optional(),
  look: lpcLookSchema.optional(),
});
export type CharacterLayers = z.infer<typeof characterLayersSchema>;

/** Chapter progress, from 0 (right edge) to 1 (left edge). */
export const progressSchema = z.number().min(0).max(1);

const envelope = <T extends string, P extends z.ZodType>(type: T, payload: P) =>
  z.object({
    v: z.literal(BANNER_PROTOCOL_VERSION),
    type: z.literal(type),
    payload,
  });

const envelopeNoPayload = <T extends string>(type: T) =>
  z.object({ v: z.literal(BANNER_PROTOCOL_VERSION), type: z.literal(type) });

// ---------------------------------------------------------------------------
// App -> Banner
// ---------------------------------------------------------------------------

export const initMessageSchema = envelope(
  'INIT',
  z.object({
    scene: sceneKindSchema,
    character: characterLayersSchema,
    sceneKey: z.string().min(1),
    progress: progressSchema,
    timeOfDay: timeOfDaySchema,
    /** HQ scene only: the camera comes close to the character (editing the appearance). */
    closeUp: z.boolean().optional(),
    /** HQ scene only: the side the character faces (front by default), to see them from every angle. */
    direction: z.enum(['down', 'left', 'up', 'right']).optional(),
  }),
);

export const itemCheckedMessageSchema = envelope(
  'ITEM_CHECKED',
  z.object({ progress: progressSchema }),
);

export const chapterCompletedMessageSchema = envelope(
  'CHAPTER_COMPLETED',
  z.object({ nextSceneKey: z.string().min(1) }),
);

export const setCharacterMessageSchema = envelope(
  'SET_CHARACTER',
  z.object({ character: characterLayersSchema }),
);

export const setTimeOfDayMessageSchema = envelope(
  'SET_TIME_OF_DAY',
  z.object({ timeOfDay: timeOfDaySchema }),
);

export const pauseMessageSchema = envelopeNoPayload('PAUSE');
export const resumeMessageSchema = envelopeNoPayload('RESUME');

export const appToBannerMessageSchema = z.discriminatedUnion('type', [
  initMessageSchema,
  itemCheckedMessageSchema,
  chapterCompletedMessageSchema,
  setCharacterMessageSchema,
  setTimeOfDayMessageSchema,
  pauseMessageSchema,
  resumeMessageSchema,
]);
export type AppToBannerMessage = z.infer<typeof appToBannerMessageSchema>;

// ---------------------------------------------------------------------------
// Banner -> App
// ---------------------------------------------------------------------------

export const readyMessageSchema = envelope('READY', z.object({ bannerVersion: z.string().min(1) }));

export const chapterTransitionDoneMessageSchema = envelopeNoPayload('CHAPTER_TRANSITION_DONE');

export const errorMessageSchema = envelope(
  'ERROR',
  z.object({ code: z.string().min(1), message: z.string() }),
);

export const bannerToAppMessageSchema = z.discriminatedUnion('type', [
  readyMessageSchema,
  chapterTransitionDoneMessageSchema,
  errorMessageSchema,
]);
export type BannerToAppMessage = z.infer<typeof bannerToAppMessageSchema>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** WebViews exchange text: accepts a JSON string or an already decoded object. */
function decode(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export type ParseResult<T> = { ok: true; message: T } | { ok: false; error: string };

export function parseAppToBannerMessage(raw: unknown): ParseResult<AppToBannerMessage> {
  const result = appToBannerMessageSchema.safeParse(decode(raw));
  return result.success
    ? { ok: true, message: result.data }
    : { ok: false, error: result.error.message };
}

export function parseBannerToAppMessage(raw: unknown): ParseResult<BannerToAppMessage> {
  const result = bannerToAppMessageSchema.safeParse(decode(raw));
  return result.success
    ? { ok: true, message: result.data }
    : { ok: false, error: result.error.message };
}

/** Builds an ERROR already in the protocol format. */
export function createErrorMessage(code: string, message: string): BannerToAppMessage {
  return { v: BANNER_PROTOCOL_VERSION, type: 'ERROR', payload: { code, message } };
}
