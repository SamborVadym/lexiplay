import type { ChangeEvent, FormEvent, MouseEvent, SyntheticEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../../store/appStore';
import {
  buildCertificate,
  certificateNamesFromProfile,
  hasInvalidNameCharacters,
  isCertificateNames,
  isValidName,
  profileNamesDraft,
} from '../utils/certificate';
import { downloadCertificatePdf, PdfLoadError } from '../utils/certificatePdf';
import { isTouchScreen } from '../../../utils/touch';
import { useSessionState } from './useSessionState';
import type { CertificateNames, CertificateStatus } from '../types/certificate';
import type { TestResult } from '../types/results';

export const NAMES_KEY = 'typing-speed-test:certificate-names';

const EMPTY_NAMES: CertificateNames = { firstName: '', lastName: '' };

/** The signed-in person's saved name, or null when signed out (or the profile isn't read yet). */
const useProfileName = () =>
  useAppStore((state) =>
    state.auth.status === 'signedIn' && state.profile.loaded && state.profile.identity.firstName
      ? state.profile.identity
      : null,
  );

/**
 * "Get certificate": signed in with a name in the profile, the PDF is made at once from that name (in English letters).
 * Otherwise a modal asks for the name (started from the profile's name, if there is one); the names are kept in
 * sessionStorage so the next one is quicker. Focus moves to the first field on open and back to the button on close.
 */
export const useCertificate = (result: TestResult | null) => {
  const [names, setNames] = useSessionState(NAMES_KEY, isCertificateNames, EMPTY_NAMES);
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<CertificateStatus>('idle');
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (isOpen && dialog) {
      // A real modal: traps focus and makes the page behind it inert.
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }

      // On a phone this would open the keyboard by itself.
      if (!isTouchScreen()) firstInputRef.current?.focus();
    } else if (wasOpenRef.current) {
      openButtonRef.current?.focus();
    }

    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const canSubmit =
    result !== null &&
    status !== 'generating' &&
    isValidName(names.firstName) &&
    isValidName(names.lastName);

  const profileName = useProfileName();

  const download = useCallback(
    async (chosen: CertificateNames, data: TestResult): Promise<boolean> => {
      setStatus('generating');
      try {
        await downloadCertificatePdf(buildCertificate(chosen, data));
        setStatus('idle');
        return true;
      } catch (error) {
        // The user only sees a short message, so the real cause goes to the console.
        // oxlint-disable-next-line no-console
        console.error('Certificate PDF failed:', error);
        setStatus(error instanceof PdfLoadError ? 'load-error' : 'error');
        return false;
      }
    },
    [],
  );

  const open = useCallback(() => {
    const fromProfile = profileName && certificateNamesFromProfile(profileName);
    if (fromProfile && result) {
      void download(fromProfile, result);
      return;
    }
    // The profile's name can't be written in English letters as it is: the form starts from it.
    if (profileName) setNames(profileNamesDraft(profileName));
    setStatus('idle');
    setIsOpen(true);
  }, [profileName, result, download, setNames]);

  const close = useCallback(() => {
    setIsOpen(false);
    setStatus('idle');
  }, []);

  /** Esc fires "cancel" on a modal dialog; close it through state instead. */
  const onDialogCancel = useCallback(
    (event: SyntheticEvent<HTMLDialogElement>) => {
      event.preventDefault();
      close();
    },
    [close],
  );

  /** A click on the dimmed backdrop lands on the dialog element itself, not on its content. */
  const onBackdropClick = useCallback(
    (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) {
        close();
      }
    },
    [close],
  );

  const onFirstNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setNames({ ...names, firstName: event.target.value }),
    [names, setNames],
  );

  const onLastNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setNames({ ...names, lastName: event.target.value }),
    [names, setNames],
  );

  const onSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (!canSubmit) {
        return;
      }

      if (await download(names, result)) setIsOpen(false);
    },
    [canSubmit, names, result, download],
  );

  const showNameHint =
    hasInvalidNameCharacters(names.firstName) || hasInvalidNameCharacters(names.lastName);

  return {
    isOpen,
    showNameHint,
    names,
    status,
    canSubmit,
    openButtonRef,
    firstInputRef,
    dialogRef,
    open,
    close,
    onDialogCancel,
    onBackdropClick,
    onFirstNameChange,
    onLastNameChange,
    onSubmit,
  };
};

/** Everything useCertificate gives the certificate panel. */
export type Certificate = ReturnType<typeof useCertificate>;
