import { renderHook } from '@testing-library/react';
import { useI18n } from '../../src/hooks/useI18n';

it('is English where nobody provides a language', () => {
  const { result } = renderHook(() => useI18n());
  expect(result.current.language).toBe('en');
  expect(result.current.t('games.title')).toBe('Games');
});
