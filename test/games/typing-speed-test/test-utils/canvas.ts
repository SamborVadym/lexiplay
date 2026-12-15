/** A fake 2D context that records the text it draws; text is 10px wide per character. */
export const createFakeContext = () => {
  const texts: string[] = [];
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: jest.fn(),
    strokeRect: jest.fn(),
    fillText: jest.fn((text: string) => {
      texts.push(text);
    }),
    measureText: jest.fn((text: string) => ({ width: text.length * 10 })),
  };

  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts, raw: ctx };
};
