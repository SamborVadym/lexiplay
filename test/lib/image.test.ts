import { squareThumbnail } from '../../src/lib/image';

type Encoded = Record<string, Blob | null>;

/** jsdom can't decode or draw images: stand in for createImageBitmap and the canvas. */
const setUp = (encoded: Encoded, { width = 800, height = 600, context = true } = {}) => {
  const close = jest.fn();
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: jest.fn(async () => ({ width, height, close })),
  });
  const drawImage = jest.fn();
  const canvas = document.createElement('canvas');
  jest.spyOn(canvas, 'getContext').mockReturnValue((context ? { drawImage } : null) as unknown as RenderingContext);
  jest
    .spyOn(canvas, 'toBlob')
    .mockImplementation((callback: BlobCallback, type?: string) => callback(encoded[type ?? ''] ?? null));
  const create = document.createElement.bind(document);
  jest.spyOn(document, 'createElement').mockImplementation((tag: string) => (tag === 'canvas' ? canvas : create(tag)));
  return { canvas, drawImage, close };
};

const webp = new Blob(['w'], { type: 'image/webp' });
const png = new Blob(['p'], { type: 'image/png' });
const jpeg = new Blob(['j'], { type: 'image/jpeg' });

afterEach(() => jest.restoreAllMocks());

describe('squareThumbnail', () => {
  it('draws the centre square at 256 px as WebP', async () => {
    const { canvas, drawImage, close } = setUp({ 'image/webp': webp });
    expect(await squareThumbnail(new Blob(['photo']))).toBe(webp);
    expect(canvas.width).toBe(256);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 100, 0, 600, 600, 0, 0, 256, 256);
    expect(close).toHaveBeenCalled();
  });

  it('never makes a small picture bigger', async () => {
    const { canvas } = setUp({ 'image/webp': webp }, { width: 100, height: 120 });
    await squareThumbnail(new Blob(['photo']));
    expect(canvas.height).toBe(100);
  });

  it('falls back to JPEG where the browser cannot write WebP', async () => {
    setUp({ 'image/webp': png, 'image/jpeg': jpeg });
    expect(await squareThumbnail(new Blob(['photo']))).toBe(jpeg);
  });

  it('rejects when nothing can be drawn or encoded', async () => {
    setUp({}, { context: false });
    await expect(squareThumbnail(new Blob(['photo']))).rejects.toThrow('No 2D canvas');
    jest.restoreAllMocks();
    setUp({});
    await expect(squareThumbnail(new Blob(['photo']))).rejects.toThrow('Could not encode');
  });
});
