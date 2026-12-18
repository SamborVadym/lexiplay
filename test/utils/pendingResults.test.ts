import { addPending, newClientId, PENDING_LIMIT, readPending, removePending } from '../../src/utils/pendingResults';
import type { PendingResult } from '../../src/types/results';
import { ROUND, TEST } from '../mocks/results';

const round = (clientId: string): PendingResult => ({ kind: 'word-builder', result: { ...ROUND, clientId } });

describe('pending results', () => {
  it('keeps results in order, and takes out the ones that were sent', () => {
    addPending(round('a'));
    addPending({ kind: 'typing-test', result: TEST });
    expect(readPending().map(({ result }) => result.clientId)).toEqual(['a', 't-1']);
    removePending(['a']);
    expect(readPending()).toEqual([{ kind: 'typing-test', result: TEST }]);
    removePending(['t-1']);
    expect(sessionStorage.getItem('sokeeable:unsent-results')).toBeNull();
  });

  it('keeps results that waited in this tab under the old name (Lexiplay)', () => {
    sessionStorage.setItem('lexiplay:unsent-results', JSON.stringify([round('old')]));
    expect(readPending().map(({ result }) => result.clientId)).toEqual(['old']);
    expect(sessionStorage.getItem('lexiplay:unsent-results')).toBeNull();
  });

  it(`keeps only the latest ${PENDING_LIMIT}`, () => {
    for (let index = 0; index < PENDING_LIMIT + 2; index += 1) addPending(round(`r${index}`));
    const kept = readPending();
    expect(kept).toHaveLength(PENDING_LIMIT);
    expect(kept[0]?.result.clientId).toBe('r2');
  });

  it('ignores broken or foreign values, and blocked storage', () => {
    sessionStorage.setItem('sokeeable:unsent-results', '{oops');
    expect(readPending()).toEqual([]);
    sessionStorage.setItem('sokeeable:unsent-results', JSON.stringify([{ kind: 'chess', result: {} }, 3, { kind: 'typing-test', result: null }]));
    expect(readPending()).toEqual([]);
    sessionStorage.setItem('sokeeable:unsent-results', JSON.stringify({}));
    expect(readPending()).toEqual([]);

    const blocked = { getItem: () => '[]', setItem: () => { throw new Error('full'); }, removeItem: () => undefined } as unknown as Storage;
    expect(() => addPending(round('x'), blocked)).not.toThrow();
  });

  it('makes a new id each time', () => {
    expect(newClientId()).not.toBe(newClientId());
    expect(newClientId()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
