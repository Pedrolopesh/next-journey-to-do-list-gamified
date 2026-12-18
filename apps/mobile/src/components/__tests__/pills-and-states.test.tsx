import { IconCalendarCheck } from '@tabler/icons-react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Pills } from '../pills';
import { EmptyState, ErrorState } from '../states';

describe('Pills', () => {
  it('selects an option and ignores the locked ones', async () => {
    const onChange = jest.fn();
    await render(
      <Pills
        label="Roupa"
        value="a"
        onChange={onChange}
        options={[
          { value: 'a', label: 'Túnica' },
          { value: 'b', label: 'Capa', disabled: true },
          { value: 'c', label: 'Armadura' },
        ]}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Roupa: Armadura' }));
    expect(onChange).toHaveBeenCalledWith('c');
    await fireEvent.press(screen.getByRole('button', { name: 'Roupa: Capa' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  describe('dragging', () => {
    const options = [
      { value: 'all', label: 'Todas' },
      { value: 'home', label: 'Casa' },
      { value: 'work', label: 'Trabalho' },
      { value: 'study', label: 'Estudo' },
    ];
    const pills = (): { onReorder: (event: { from: number; to: number }) => void } =>
      jest.requireMock('react-native-reorderable-list').reorderMock.pills;

    it('sends the new order of the values, with the first option kept out of the drag', async () => {
      const onReorder = jest.fn();
      await render(
        <Pills scroll value="all" onChange={jest.fn()} options={options} onReorder={onReorder} />,
      );
      // "Casa" is the first draggable pill: dropped on the third place, it goes after "Estudo"
      await act(async () => {
        pills().onReorder({ from: 0, to: 2 });
      });
      expect(onReorder).toHaveBeenCalledWith(['work', 'study', 'home']);
    });

    it('holding a pill picks it up, and a tap still selects it', async () => {
      const onChange = jest.fn();
      const startDrag = jest.requireMock('react-native-reorderable-list').reorderMock.startDrag;
      startDrag.mockClear();
      await render(
        <Pills
          scroll
          label="Categoria"
          value="all"
          onChange={onChange}
          options={options}
          onReorder={jest.fn()}
        />,
      );
      await fireEvent(screen.getByRole('button', { name: 'Categoria: Casa' }), 'longPress');
      expect(startDrag).toHaveBeenCalledTimes(1);
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Casa' }));
      expect(onChange).toHaveBeenCalledWith('home');
    });

    it('is not draggable without onReorder', async () => {
      const startDrag = jest.requireMock('react-native-reorderable-list').reorderMock.startDrag;
      startDrag.mockClear();
      await render(
        <Pills scroll label="Categoria" value="all" onChange={jest.fn()} options={options} />,
      );
      await fireEvent(screen.getByRole('button', { name: 'Categoria: Casa' }), 'longPress');
      expect(startDrag).not.toHaveBeenCalled();
    });
  });
});

describe('list states', () => {
  it('empty shows a title and a hint; error offers a retry', async () => {
    const onRetry = jest.fn();
    await render(
      <>
        <EmptyState title="Nenhum diário ainda" hint="Crie diários" icon={IconCalendarCheck} />
        <ErrorState
          message="Não foi possível carregar."
          retryLabel="Tentar de novo"
          onRetry={onRetry}
        />
      </>,
    );
    expect(screen.getByText('Nenhum diário ainda')).toBeTruthy();
    expect(screen.getByText('Crie diários')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
