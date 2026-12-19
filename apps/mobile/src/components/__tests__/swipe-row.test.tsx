import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SwipeRow } from '../swipe-row';

// The gesture reports the side the row went to: 'right' opened the panel that completes
const { swipeMock } = jest.requireMock<{
  swipeMock: {
    props: { onSwipeableOpen: (direction: 'left' | 'right') => void };
    close: jest.Mock;
  };
}>('react-native-gesture-handler/ReanimatedSwipeable');

describe('SwipeRow', () => {
  beforeEach(() => {
    swipeMock.close.mockClear();
  });

  it('runs the complete action from the right swipe panel', async () => {
    const onTrigger = jest.fn();
    await render(
      <SwipeRow complete={{ label: 'Concluir', onTrigger }} onEdit={jest.fn()} onDelete={jest.fn()}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    await fireEvent.press(screen.getByLabelText('Concluir'));
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it('has no complete panel when the item cannot be completed', async () => {
    await render(
      <SwipeRow onEdit={jest.fn()} onDelete={jest.fn()}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    expect(screen.queryByLabelText('Concluir')).toBeNull();
    expect(screen.getByLabelText('Editar')).toBeTruthy();
  });

  it('opens the edit from the left swipe panel', async () => {
    const onEdit = jest.fn();
    await render(
      <SwipeRow onEdit={onEdit} onDelete={jest.fn()}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    await fireEvent.press(screen.getByLabelText('Editar'));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('asks for a second tap before deleting', async () => {
    const onDelete = jest.fn();
    await render(
      <SwipeRow onEdit={jest.fn()} onDelete={onDelete}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    await fireEvent.press(screen.getByLabelText('Excluir'));
    expect(onDelete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Confirmar?'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('completes only when the finger drags to the right', async () => {
    const onTrigger = jest.fn();
    await render(
      <SwipeRow complete={{ label: 'Concluir', onTrigger }} onEdit={jest.fn()} onDelete={jest.fn()}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    await act(() => {
      swipeMock.props.onSwipeableOpen('right');
    });
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(swipeMock.close).toHaveBeenCalled();
  });

  it('only shows edit and delete when the finger drags to the left', async () => {
    const onTrigger = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    await render(
      <SwipeRow complete={{ label: 'Concluir', onTrigger }} onEdit={onEdit} onDelete={onDelete}>
        <Text>Linha</Text>
      </SwipeRow>,
    );
    await act(() => {
      swipeMock.props.onSwipeableOpen('left');
    });
    expect(onTrigger).not.toHaveBeenCalled();
    expect(onEdit).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(swipeMock.close).not.toHaveBeenCalled();
  });
});
