import { downloadBlob, downloadCertificatePdf } from '../../../../src/games/typing-speed-test/utils/certificatePdf';
import { createFakeContext } from '../test-utils/canvas';

const mockAddImage = jest.fn();
const mockOutput = jest.fn(() => new Blob(['pdf']));
const mockJsPDF = jest.fn().mockImplementation(() => ({ addImage: mockAddImage, output: mockOutput }));

jest.mock('jspdf', () => ({ jsPDF: mockJsPDF }));

const data = {
  fullName: 'Vadym Sambor',
  wpm: 60,
  rawWpm: 62,
  accuracy: 98,
  mode: 'Paragraphs, 30 seconds',
  date: '11 December 2026',
};

describe('certificate PDF', () => {
  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:certificate');
    URL.revokeObjectURL = jest.fn();
  });

  it('downloads a blob through a temporary link', () => {
    jest.useFakeTimers();
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadBlob(new Blob(['x']), 'file.pdf');

    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('file.pdf');
    expect(link.href).toBe('blob:certificate');
    expect(link.isConnected).toBe(false);
    jest.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:certificate');

    click.mockRestore();
    jest.useRealTimers();
  });

  it('draws the certificate and saves it as an A4 PDF', async () => {
    const { ctx, texts } = createFakeContext();
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>);
    jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;x');
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await downloadCertificatePdf(data);

    expect(texts).toContain('Vadym Sambor');
    expect(mockJsPDF).toHaveBeenCalledWith({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    expect(mockAddImage).toHaveBeenCalledWith('data:image/jpeg;x', 'JPEG', 0, 0, 297, 210);
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe(
      'sokeeable-typing-certificate-vadym-sambor.pdf',
    );
    jest.restoreAllMocks();
  });

  it('fails when the browser has no canvas', async () => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    await expect(downloadCertificatePdf(data)).rejects.toThrow('Canvas is not supported');
    jest.restoreAllMocks();
  });

  it('reports a library that cannot be loaded as a PdfLoadError', async () => {
    jest.resetModules();
    jest.doMock('jspdf', () => {
      throw new Error('chunk 404');
    });
    const { createFakeContext: fakeContext } = await import('../test-utils/canvas');
    const { ctx } = fakeContext();
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(ctx as unknown as ReturnType<HTMLCanvasElement['getContext']>);
    const fresh = await import('../../../../src/games/typing-speed-test/utils/certificatePdf');

    await expect(fresh.downloadCertificatePdf(data)).rejects.toBeInstanceOf(fresh.PdfLoadError);
    jest.dontMock('jspdf');
    jest.restoreAllMocks();
  });
});
