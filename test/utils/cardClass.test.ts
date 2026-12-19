import { cardClass } from '../../src/utils/cardClass';

describe('cardClass', () => {
  it('is a page panel by default', () => {
    expect(cardClass()).toContain('rounded-3xl');
    expect(cardClass()).toContain('bg-slate-800');
  });

  it('gives each kind of card its own look', () => {
    const tones = ['panel', 'board', 'tile', 'soft', 'note', 'stat'] as const;
    expect(new Set(tones.map((tone) => cardClass(tone))).size).toBe(tones.length);
  });
});
