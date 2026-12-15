import { useEffect, useId, useRef, useState } from 'react';
import type { DefinitionResult, HintState } from '../types/definitions';
import { fetchDefinition } from '../utils/definitions';

const TOOLTIP_WIDTH = 256;
const GAP = 8;

/** Lazy definition tooltip: opens on hover, focus or tap, loads the definition once, closes on leave, blur, scroll or Esc. */
export const useDefinitionHint = (word: string, fetcher: (word: string) => Promise<DefinitionResult> = fetchDefinition) => {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [state, setState] = useState<HintState>({ status: 'idle' });

  const load = async () => {
    setState({ status: 'loading' });
    setState(await fetcher(word));
  };

  const show = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const half = TOOLTIP_WIDTH / 2;
      const centre = rect.left + rect.width / 2;
      setPosition({
        top: rect.bottom + GAP,
        left: Math.min(Math.max(centre, half + GAP), window.innerWidth - half - GAP),
      });
    }
    setOpen(true);
    if (state.status === 'idle' || state.status === 'unavailable') void load();
  };

  const hide = () => setOpen(false);

  const handleKeyDown = (event: { key: string }) => {
    if (event.key === 'Escape') hide();
  };

  useEffect(() => {
    if (!open) return;
    // The tooltip is fixed to where the button was, so it would float away from a scrolled list.
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, true);
    return () => window.removeEventListener('scroll', close, true);
  }, [open]);

  return { id, buttonRef, open, position, state, show, hide, handleKeyDown };
};
