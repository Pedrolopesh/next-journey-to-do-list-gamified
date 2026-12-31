import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CategoriesScreen from '@/app/settings/categories';

const mockRemove = jest.fn();
const mockUpdate = jest.fn();
const mockCreate = jest.fn();
const categories = [
  { id: 'a', name: 'Trabalho', color: '#7c3aed' },
  { id: 'b', name: 'Casa', color: '#10b981' },
];

jest.mock('@/api/queries', () => ({
  useCategories: () => ({ data: categories }),
  useReorderCategories: () => ({ mutate: jest.fn() }),
  useCategoryMutations: () => ({
    create: { mutate: mockCreate, isPending: false },
    update: { mutate: mockUpdate, isPending: false },
    remove: { mutate: mockRemove, isPending: false },
  }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const open = async () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CategoriesScreen />
    </SafeAreaProvider>,
  );

describe('CategoriesScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows one compact row per category with the count, no inline buttons', async () => {
    await open();
    expect(screen.getByText('2 de 10 categorias')).toBeTruthy();
    expect(screen.getByLabelText('Editar categoria Trabalho')).toBeTruthy();
    expect(screen.queryByText('Renomear')).toBeNull();
  });

  it('creates a category from the sheet', async () => {
    await open();
    await fireEvent.press(screen.getByText('Nova categoria'));
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Saúde');
    await fireEvent.press(screen.getByText('Salvar'));
    expect(mockCreate).toHaveBeenCalledWith(
      { name: 'Saúde', color: '#7c3aed' },
      expect.any(Object),
    );
  });

  it('edits the name of a category tapped in the list', async () => {
    await open();
    await fireEvent.press(screen.getByLabelText('Editar categoria Casa'));
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Lar');
    await fireEvent.press(screen.getByText('Salvar'));
    expect(mockUpdate).toHaveBeenCalledWith(
      { id: 'b', body: { name: 'Lar', color: '#10b981' } },
      expect.any(Object),
    );
  });

  it('only deletes after choosing where the items go', async () => {
    await open();
    await fireEvent.press(screen.getByLabelText('Editar categoria Trabalho'));
    await fireEvent.press(screen.getByText('Excluir'));
    await fireEvent.press(screen.getByText('Excluir e mover os itens'));
    expect(mockRemove).not.toHaveBeenCalled();
    // The first "Casa" is the row behind the sheet; the last is the destination option
    await fireEvent.press(screen.getAllByText('Casa').at(-1)!);
    await fireEvent.press(screen.getByText('Excluir e mover os itens'));
    expect(mockRemove).toHaveBeenCalledWith({ id: 'a', moveTo: 'b' }, expect.any(Object));
  });
});
