export type TextSize = 'small' | 'medium' | 'large';

/** The theme is Sokeeable's; only the text size is the game's own. */
export interface Appearance {
  textSize: TextSize;
}

export interface TextSizeStyle {
  /** Classes of the text box: font size, line height and a height of 6 lines. */
  box: string;
  /** Classes of an empty line between paragraphs. */
  paragraphBreak: string;
  caret: string;
  /** One line in pixels, for scrolling the caret's line into view. */
  lineHeightPx: number;
}
