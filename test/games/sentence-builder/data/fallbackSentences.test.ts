import { FALLBACK_SENTENCES } from '../../../../src/games/sentence-builder/data/fallbackSentences';
import { SENTENCE_LEVELS } from '../../../../src/games/sentence-builder/utils/levels';

describe('the bundled sentences', () => {
  it('cover every level', () => {
    expect(new Set(FALLBACK_SENTENCES.map(({ level }) => level))).toEqual(new Set(SENTENCE_LEVELS));
  });

  it.each(FALLBACK_SENTENCES)('$id: every right order uses exactly its tiles, the first one in order', ({ tiles, answers }) => {
    expect(answers[0]).toBe(tiles.join(' '));
    answers.forEach((answer) => expect(answer.split(' ').sort()).toEqual([...tiles].sort()));
  });
});
