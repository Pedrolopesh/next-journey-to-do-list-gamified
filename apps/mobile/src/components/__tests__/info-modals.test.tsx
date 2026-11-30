import { fireEvent, render, screen } from '@testing-library/react-native';

import { CoinsInfoModal, LevelInfoModal } from '../info-modals';

describe('info modals', () => {
  it('coins: shows the balance and the game rules and closes', async () => {
    const onClose = jest.fn();
    await render(<CoinsInfoModal visible coins={7} onClose={onClose} />);
    expect(screen.getByText('Você está com 7 moedas.')).toBeTruthy();
    expect(screen.getByText(/1 no fácil, 2 no médio e 4 no difícil/)).toBeTruthy();
    expect(screen.getByText(/mais 10 de bônus/)).toBeTruthy();
    // the price of unchecking depends on the chapter, from the first to the last
    expect(screen.getByText(/3 no capítulo 1, 5 no capítulo 2 e até 20 no último/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Entendi' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('level: shows the current experience and what the level unlocks', async () => {
    const onClose = jest.fn();
    await render(
      <LevelInfoModal
        visible
        level={2}
        expInLevel={50}
        expForNextLevel={400}
        chapter={2}
        storySlug="beach"
        onClose={onClose}
      />,
    );
    expect(screen.getByText('Nível 2')).toBeTruthy();
    expect(screen.getByText('50 de 400 EXP para o nível 3')).toBeTruthy();
    expect(screen.getByText(/fácil 5, médio 10, difícil 20/)).toBeTruthy();
    // the level gives the bonus; the chapter comes from the bar of each story
    expect(screen.getByText(/sobe de nível e ganha 10 moedas de bônus/)).toBeTruthy();
    expect(screen.getByText(/Cada história tem a própria barra/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
