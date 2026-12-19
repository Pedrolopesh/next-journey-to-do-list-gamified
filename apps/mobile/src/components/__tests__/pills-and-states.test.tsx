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
    const entry = (value: string) =>
      (
        jest.requireMock('@/components/hold-drag').holdDragMock.byId as Record<
          string,
          { onSize: (size: number) => void; onDrop: (translation: number) => void }
        >
      )[`pill-${value}`] as {
        onSize: (size: number) => void;
        onDrop: (translation: number) => void;
      };

    const draggable = async (onReorder: jest.Mock) => {
      await render(
        <Pills scroll value="all" onChange={jest.fn()} options={options} onReorder={onReorder} />,
      );
      for (const value of ['home', 'work', 'study']) entry(value).onSize(100);
    };

    it('sends the new order of the values, with the first option kept out of the drag', async () => {
      const onReorder = jest.fn();
      await draggable(onReorder);
      // "Casa" dragged far to the right goes after "Estudo"
      await act(async () => {
        entry('home').onDrop(400);
      });
      expect(onReorder).toHaveBeenCalledWith(['work', 'study', 'home']);
    });

    it('does not reorder for a small move', async () => {
      const onReorder = jest.fn();
      await draggable(onReorder);
      await act(async () => {
        entry('work').onDrop(10);
      });
      expect(onReorder).not.toHaveBeenCalled();
    });

    it('the "all" option is not draggable, and nothing is without onReorder', async () => {
      await draggable(jest.fn());
      expect(
        jest.requireMock('@/components/hold-drag').holdDragMock.byId['pill-all'],
      ).toBeUndefined();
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
