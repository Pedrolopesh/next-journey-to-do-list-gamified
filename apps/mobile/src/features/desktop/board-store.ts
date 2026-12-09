import { create } from 'zustand';

type BoardState = {
  /** Text of the top bar search; the board filters its columns by it. */
  search: string;
  setSearch: (search: string) => void;
  /** "New item" pressed on another page: the board opens the panel when it shows up. */
  newRequested: boolean;
  requestNew: (requested: boolean) => void;
};

export const useBoardStore = create<BoardState>((set) => ({
  search: '',
  setSearch: (search) => {
    set({ search });
  },
  newRequested: false,
  requestNew: (newRequested) => {
    set({ newRequested });
  },
}));
