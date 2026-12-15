import {
  buildCertificate,
  certificateFileName,
  drawCertificate,
  fitFontSize,
  formatCertificateDate,
  hasInvalidNameCharacters,
  isCertificateNames,
  isValidName,
  NAME_MAX_LENGTH,
  normalizeName,
} from '../../../../src/games/typing-speed-test/utils/certificate';
import { createFakeContext } from '../test-utils/canvas';
import { makeResult } from '../test-utils/fixtures';

describe('certificate names', () => {
  it('normalises and validates names', () => {
    expect(normalizeName('  Anna   Maria ')).toBe('Anna Maria');
    expect(isValidName('Vadym')).toBe(true);
    expect(isValidName(" Anna-Maria O'Neil ")).toBe(true);
    expect(isValidName('Вадим')).toBe(false);
    expect(isValidName('José')).toBe(false);
    expect(isValidName('Anna--Maria')).toBe(false);
    expect(isValidName('-Anna')).toBe(false);
    expect(isValidName('   ')).toBe(false);
    expect(isValidName('a'.repeat(NAME_MAX_LENGTH + 1))).toBe(false);
  });

  it('finds characters that are not English letters', () => {
    expect(hasInvalidNameCharacters("Anna-Maria O'Neil")).toBe(false);
    expect(hasInvalidNameCharacters('Вадим')).toBe(true);
    expect(hasInvalidNameCharacters('R2D2')).toBe(true);
  });

  it('recognises stored names', () => {
    expect(isCertificateNames({ firstName: 'A', lastName: 'B' })).toBe(true);
    expect(isCertificateNames({ firstName: 'A' })).toBe(false);
    expect(isCertificateNames(null)).toBe(false);
  });
});

describe('buildCertificate', () => {
  it('collects the result and the full name', () => {
    const finishedAt = new Date(2026, 11, 11, 10, 0).getTime();
    const data = buildCertificate(
      { firstName: ' Vadym ', lastName: 'Sambor' },
      makeResult({ wpm: 62, rawWpm: 65, accuracy: 97, duration: 45, finishedAt }),
    );

    expect(data).toEqual({
      fullName: 'Vadym Sambor',
      wpm: 62,
      rawWpm: 65,
      accuracy: 97,
      mode: 'Paragraphs, 45 seconds',
      date: formatCertificateDate(finishedAt),
    });
    expect(data.date).toBe('11 December 2026');
  });
});

describe('certificateFileName', () => {
  it('uses the name in the file name', () => {
    expect(certificateFileName('Vadym Sambor')).toBe('typing-certificate-vadym-sambor.pdf');
    expect(certificateFileName("Anna-Maria O'Neil")).toBe('typing-certificate-anna-maria-o-neil.pdf');
    expect(certificateFileName('---')).toBe('typing-certificate.pdf');
  });
});

describe('drawing', () => {
  it('shrinks the font until the text fits', () => {
    const { ctx } = createFakeContext();

    expect(fitFontSize(ctx, 'short', 100, 40, 'serif')).toBe(40);
    expect(fitFontSize(ctx, 'a very long name indeed', 100, 40, 'serif', 'bold')).toBe(12);
    expect(ctx.font).toBe('bold 12px serif');
  });

  it('draws the name and the result', () => {
    const { ctx, texts } = createFakeContext();

    drawCertificate(ctx, {
      fullName: 'Vadym Sambor',
      wpm: 62,
      rawWpm: 65,
      accuracy: 97,
      mode: 'Paragraphs, 45 seconds',
      date: '11 December 2026',
    });

    expect(texts).toEqual(
      expect.arrayContaining([
        'CERTIFICATE',
        'Vadym Sambor',
        '62 WPM',
        'with 97% accuracy  ·  raw speed 65 WPM',
        'Paragraphs, 45 seconds',
        '11 December 2026',
      ]),
    );
  });
});
