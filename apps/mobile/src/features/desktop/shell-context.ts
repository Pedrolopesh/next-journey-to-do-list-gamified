import { createContext, type ReactNode, useContext } from 'react';

export type ShellPage = { title: string; children: ReactNode; scroll: boolean };

/**
 * On the desktop layout the stacked screens are drawn inside the shell (top bar and menu). The root
 * layout hands the shell down as a function, so the shared screen frame does not import it.
 */
export const ShellContext = createContext<((page: ShellPage) => ReactNode) | null>(null);

export function useShell(): ((page: ShellPage) => ReactNode) | null {
  return useContext(ShellContext);
}
