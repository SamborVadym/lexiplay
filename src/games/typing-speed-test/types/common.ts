/** One choice in a group of option buttons. */
export interface ChoiceOption<T extends string | number> {
  id: T;
  label: string;
}
