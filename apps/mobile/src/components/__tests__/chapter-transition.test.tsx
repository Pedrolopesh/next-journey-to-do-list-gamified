import { act, renderHook } from '@testing-library/react-native';

import { useFeedbackStore } from '@/features/feedback/feedback-store';
import { useJourneyStore } from '@/features/qg/journey-store';
import { TRANSITION_FALLBACK_MS, useChapterTransition } from '@/features/qg/use-chapter-transition';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'user-1:beach';

async function setup(active = true) {
  const send = jest.fn();
  const bannerRef = { current: { send, reset: jest.fn() } };
  const hook = await renderHook(
    (props: { active: boolean; chapter: number }) =>
      useChapterTransition({ bannerRef, journeyKey: KEY, ...props }),
    { initialProps: { active, chapter: 2 } },
  );
  return { send, hook };
}

describe('useChapterTransition', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useFeedbackStore.getState().clear();
    useJourneyStore.setState({ shownChapter: { [KEY]: 1 } });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('does nothing while there is no portal to cross', async () => {
    const { send } = await setup(false);
    expect(send).not.toHaveBeenCalled();
  });

  it('asks for the crossing once, even if more checks arrive meanwhile', async () => {
    const { send, hook } = await setup();
    await hook.rerender({ active: true, chapter: 3 });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]![0]).toMatchObject({
      type: 'CHAPTER_COMPLETED',
      payload: { nextSceneKey: 'beach-chapter-2' },
    });
  });

  it('on the banner answer, shows the crossed chapter and frees the modals', async () => {
    useFeedbackStore.getState().hold([{ kind: 'level', level: 2 }]);
    const { hook } = await setup();
    await act(async () => {
      hook.result.current();
    });
    expect(useJourneyStore.getState().shownChapter[KEY]).toBe(2);
    expect(useFeedbackStore.getState().modals).toHaveLength(1);
  });

  it('without an answer from the banner, finishes after the deadline', async () => {
    await setup();
    await act(async () => {
      jest.advanceTimersByTime(TRANSITION_FALLBACK_MS);
    });
    expect(useJourneyStore.getState().shownChapter[KEY]).toBe(2);
  });
});
