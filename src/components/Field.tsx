import type { ComponentProps } from 'react';
import type { FieldStyle } from '../types/field';
import { fieldClass } from '../utils/fieldClass';

type InputProps = FieldStyle & Omit<ComponentProps<'input'>, 'className'>;
type SelectProps = FieldStyle & Omit<ComponentProps<'select'>, 'className'>;

/** The one text input of the platform. */
export const TextInput = ({ tone, className, ...rest }: InputProps) => (
  <input className={fieldClass({ tone, className })} {...rest} />
);

/** The one select of the platform, looking like `TextInput`. */
export const Select = ({ tone, className, ...rest }: SelectProps) => (
  <select className={fieldClass({ tone, className }, true)} {...rest} />
);
