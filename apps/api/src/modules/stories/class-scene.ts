/**
 * Passages that change with the character class (RF-28). A chapter text keeps every version, one
 * marked paragraph each, in a row; whoever reads gets only the one of their class.
 */
/** The version read by the classes a story has no passage for, and by who picked no class. */
const FALLBACK = 'knight';

const MARK = /^\{class:([a-z]+)\} /;

/** The paragraphs a class scene becomes inside the stored text. */
export function classParagraphs(scene: Readonly<Record<string, string>>): string[] {
  return Object.entries(scene).map(([name, text]) => `{class:${name}} ${text}`);
}

/** The chapter text for one reader: unmarked paragraphs plus their version of each class scene. */
export function textForClass(text: string, characterClass: string | null): string {
  const out: string[] = [];
  let scene = new Map<string, string>();
  const closeScene = () => {
    const version = scene.get(characterClass ?? FALLBACK) ?? scene.get(FALLBACK);
    if (version !== undefined) out.push(version);
    scene = new Map();
  };
  for (const paragraph of text.split('\n\n')) {
    const mark = MARK.exec(paragraph);
    const name = mark?.[1];
    if (mark && name) {
      // a repeated class means the next scene started right after this one
      if (scene.has(name)) closeScene();
      scene.set(name, paragraph.slice(mark[0].length));
    } else {
      closeScene();
      out.push(paragraph);
    }
  }
  closeScene();
  return out.join('\n\n');
}
