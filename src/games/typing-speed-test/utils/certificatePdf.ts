import {
  CERTIFICATE_HEIGHT,
  CERTIFICATE_WIDTH,
  certificateFileName,
  drawCertificate,
} from './certificate';
import type { CertificateData } from '../types/certificate';

/** A4 landscape in millimetres. */
const PAGE_WIDTH_MM = 297;
const PAGE_HEIGHT_MM = 210;
const JPEG_QUALITY = 0.92;

/** The PDF library could not be loaded, for example from an outdated open tab or a lost connection. */
export class PdfLoadError extends Error {}

/** Loaded only when someone asks for a certificate, so the app itself stays small. */
const loadJsPdf = async () => {
  try {
    return (await import('jspdf')).jsPDF;
  } catch (cause) {
    throw new PdfLoadError('Could not load the PDF library', { cause });
  }
};

/** Saves a blob as a file through a temporary link. */
export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the URL is released.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Draws the certificate on a canvas and downloads it as a one-page PDF. */
export const downloadCertificatePdf = async (data: CertificateData): Promise<void> => {
  const canvas = document.createElement('canvas');
  canvas.width = CERTIFICATE_WIDTH;
  canvas.height = CERTIFICATE_HEIGHT;

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas is not supported in this browser');
  }

  drawCertificate(ctx, data);

  const jsPDF = await loadJsPdf();
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  // JPEG keeps the file around 200 KB; PNG would be several MB.
  const image = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  pdf.addImage(image, 'JPEG', 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM);
  downloadBlob(pdf.output('blob'), certificateFileName(data.fullName));
};
