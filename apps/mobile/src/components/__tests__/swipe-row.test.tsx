import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SwipeRow } from '../swipe-row';

describe('SwipeRow', () => {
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
});
