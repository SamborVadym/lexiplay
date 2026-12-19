import { FALLBACK_PICTURES } from '../../../../src/games/picture-match/data/fallbackPictures';
import { ROUND_LENGTH } from '../../../../src/games/picture-match/utils/round';

describe('the bundled pictures', () => {
  it('fill a round, every picture and word different, each with two others in its group', () => {
    expect(FALLBACK_PICTURES.length).toBeGreaterThanOrEqual(ROUND_LENGTH);
    expect(new Set(FALLBACK_PICTURES.map(({ word }) => word)).size).toBe(FALLBACK_PICTURES.length);
    expect(new Set(FALLBACK_PICTURES.map(({ emoji }) => emoji)).size).toBe(FALLBACK_PICTURES.length);
    for (const { category } of FALLBACK_PICTURES) {
      expect(FALLBACK_PICTURES.filter((picture) => picture.category === category).length).toBeGreaterThanOrEqual(3);
    }
  });
});
