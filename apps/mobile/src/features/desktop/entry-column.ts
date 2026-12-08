import { createContext, useContext } from 'react';

export const EntryColumn = createContext(false);

/** True for a screen drawn beside the desktop scenery: it groups its content in the middle. */
export const useInEntryColumn = (): boolean => useContext(EntryColumn);
