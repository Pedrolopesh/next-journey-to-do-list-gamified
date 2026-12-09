import { createContext, type ReactNode, useContext } from 'react';

export const EntryColumn = createContext(false);

/** True for a screen drawn beside the desktop scenery: it groups its content in the middle. */
export const useInEntryColumn = (): boolean => useContext(EntryColumn);

export type SplitProps = {
  /** What fills the left side; the castle of the entry when absent. */
  art?: ReactNode;
  /** Writes the welcome over the art; on by default only for the castle. */
  caption?: boolean;
  /** Drawn over the top left corner of the art. */
  back?: ReactNode;
  children: ReactNode;
};

type RenderSplit = (props: SplitProps) => ReactNode;

/**
 * Draws the desktop split. The layout hands it down, so the screens shared with the phone do not
 * load the scenery code. Null outside the desktop.
 */
export const SplitContext = createContext<RenderSplit | null>(null);
export const useSplit = (): RenderSplit | null => useContext(SplitContext);

/** Size of the art side of the split, for a scene that has to fill it. */
export const ArtPanel = createContext<{ width: number; height: number } | null>(null);
export const useArtPanel = () => useContext(ArtPanel);
