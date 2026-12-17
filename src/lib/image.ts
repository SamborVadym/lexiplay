import { AVATAR_SIZE, centreSquare } from '../utils/avatar';

const toBlob = (canvas: HTMLCanvasElement, type: string): Promise<Blob | null> =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, type, 0.85);
  });

/**
 * The centre square of a picture, shrunk to `size` px, as WebP (or JPEG where the browser can't write WebP).
 * Rejects when the browser can't decode the file.
 */
export const squareThumbnail = async (file: Blob, size = AVATAR_SIZE): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  try {
    const { x, y, side } = centreSquare(bitmap.width, bitmap.height);
    const target = Math.min(size, side);
    const canvas = document.createElement('canvas');
    canvas.width = target;
    canvas.height = target;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, x, y, side, side, 0, 0, target, target);
    // A browser that can't write WebP silently gives PNG instead: then use JPEG, which every browser writes.
    const webp = await toBlob(canvas, 'image/webp');
    if (webp?.type === 'image/webp') return webp;
    const jpeg = await toBlob(canvas, 'image/jpeg');
    if (!jpeg) throw new Error('Could not encode the image');
    return jpeg;
  } finally {
    bitmap.close();
  }
};
