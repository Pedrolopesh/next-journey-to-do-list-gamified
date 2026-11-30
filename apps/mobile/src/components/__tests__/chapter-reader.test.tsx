import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChapterReader } from '../chapter-reader';

const props = {
  storyName: 'Praia',
  number: 2,
  title: 'A canga vermelha',
  text: 'Você estende o tecido e ajeita o canto contra o vento.',
  hook: 'Lá longe, um barco cruza o mar.',
  hasNext: true,
  accent: '#0ea5e9',
  onNext: jest.fn(),
  onClose: jest.fn(),
};

describe('ChapterReader', () => {
  beforeEach(() => {
    props.onNext.mockClear();
    props.onClose.mockClear();
  });

  it('shows the chapter, the text and the hook to the next one', async () => {
    await render(<ChapterReader {...props} />);
    expect(screen.getByText('Praia · Capítulo 2')).toBeTruthy();
    expect(screen.getByText('A canga vermelha')).toBeTruthy();
    expect(screen.getByText(props.text)).toBeTruthy();
    expect(screen.getByText('A SEGUIR')).toBeTruthy();
    expect(screen.getByText(props.hook)).toBeTruthy();
  });

  it('shows each paragraph on its own', async () => {
    await render(<ChapterReader {...props} text={'Primeiro.\n\nContinua...'} />);
    expect(screen.getByText('Primeiro.')).toBeTruthy();
    expect(screen.getByText('Continua...')).toBeTruthy();
  });

  it('opens the next chapter and goes back to the list', async () => {
    await render(<ChapterReader {...props} />);
    await fireEvent.press(screen.getByText('Próximo capítulo'));
    expect(props.onNext).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText('Voltar aos capítulos'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('without a hook or an unlocked next chapter it only offers to go back', async () => {
    await render(<ChapterReader {...props} hook={null} hasNext={false} />);
    expect(screen.queryByText('A SEGUIR')).toBeNull();
    expect(screen.queryByText('Próximo capítulo')).toBeNull();
    expect(screen.getByText('Voltar aos capítulos')).toBeTruthy();
  });
});
