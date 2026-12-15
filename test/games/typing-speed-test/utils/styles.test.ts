import { charClassName, heatClassName, optionClassName } from '../../../../src/games/typing-speed-test/utils/styles';

describe('styles', () => {
  it('maps states to classes', () => {
    expect(charClassName('correct')).toContain('text-slate-100');
    expect(charClassName('corrected')).toContain('text-emerald-400');
    expect(charClassName('incorrect')).toContain('text-rose-400');
    expect(charClassName('pending')).toContain('text-slate-500');
    expect(optionClassName(true)).toContain('bg-amber-400');
    expect(optionClassName(false)).not.toContain('bg-amber-400');
  });

  it('colours keys by how often they were missed', () => {
    expect(heatClassName(0)).toContain('bg-slate-800');
    expect(heatClassName(3)).toContain('bg-rose-500');
  });
});
