import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useI18n } from '../../../../src/games/word-builder/hooks/useI18n';
import type { Language } from '../../../../src/games/word-builder/types/i18n';
import { LanguageContext } from '../../../../src/hooks/useI18n';

const wrap = (language: Language) => ({ children }: { children: ReactNode }) => (
  <LanguageContext value={language}>{children}</LanguageContext>
);

describe('useI18n', () => {
  it('is English where Sokeeable provides no language', () => {
    const { result } = renderHook(() => useI18n());
    expect(result.current.language).toBe('en');
    expect(result.current.t('start.start')).toBe('Start');
  });

  it("translates into Sokeeable's interface language", () => {
    const { result } = renderHook(() => useI18n(), { wrapper: wrap('uk') });
    expect(result.current.t('start.start')).toBe('Старт');
    expect(result.current.t('unit.days', { count: 3 })).toBe('дні');
  });
});
