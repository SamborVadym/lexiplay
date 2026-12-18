import { useAppStore } from '../../src/store/appStore';
import { TEST } from '../mocks/results';

describe('tests in the store', () => {
  it('replaces a test with the database’s numbers, or adds it', () => {
    const { setTests, replaceTest } = useAppStore.getState();
    replaceTest(TEST);
    expect(useAppStore.getState().tests).toBeNull();

    setTests([{ ...TEST, clientId: 'older' }, TEST]);
    replaceTest({ ...TEST, wpm: 41 });
    expect(useAppStore.getState().tests?.map(({ clientId, wpm }) => [clientId, wpm])).toEqual([['older', TEST.wpm], [TEST.clientId, 41]]);

    replaceTest({ ...TEST, clientId: 'new', wpm: 30 });
    expect(useAppStore.getState().tests?.[0]).toMatchObject({ clientId: 'new', wpm: 30 });
    expect(useAppStore.getState().tests).toHaveLength(3);
  });
});
