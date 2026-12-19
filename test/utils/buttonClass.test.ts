import { buttonClass } from '../../src/utils/buttonClass';

describe('buttonClass', () => {
  it('defaults to a medium primary button', () => {
    const cls = buttonClass();
    expect(cls).toContain('btn-primary');
    expect(cls).toContain('h-11');
    expect(cls).not.toContain('w-full');
  });

  it('gives each size one height', () => {
    expect(buttonClass({ size: 'sm' })).toContain('h-9');
    expect(buttonClass({ size: 'lg' })).toContain('h-14');
  });

  it('keeps the same corner radius for every variant', () => {
    for (const variant of ['primary', 'secondary', 'quiet', 'light', 'link', 'danger', 'danger-soft', 'success'] as const) {
      expect(buttonClass({ variant })).toContain('rounded-xl');
    }
  });

  it('adds full width and extra classes', () => {
    const cls = buttonClass({ variant: 'secondary', fullWidth: true, className: 'self-start' });
    expect(cls).toContain('btn-secondary');
    expect(cls).toContain('w-full');
    expect(cls).toContain('self-start');
  });
});
