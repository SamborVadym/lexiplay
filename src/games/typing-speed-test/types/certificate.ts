import type { SpeedScore } from './results';

export interface CertificateData extends SpeedScore {
  fullName: string;
  mode: string;
  date: string;
}

export interface CertificateNames {
  firstName: string;
  lastName: string;
}

/** "load-error": the PDF library could not be loaded, so reloading the page helps. */
export type CertificateStatus = 'idle' | 'generating' | 'error' | 'load-error';
