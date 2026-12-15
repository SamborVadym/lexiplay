import { isRestartShortcut } from '../../../../src/games/typing-speed-test/utils/shortcuts';

describe('isRestartShortcut', () => {
  it('restarts on Esc outside a dialog', () => {
    expect(isRestartShortcut('Escape', document.body)).toBe(true);
    expect(isRestartShortcut('Escape', null)).toBe(true);
    expect(isRestartShortcut('Escape', window)).toBe(true);
  });

  it('leaves Esc to a dialog and ignores other keys', () => {
    const dialog = document.createElement('dialog');
    const input = document.createElement('input');
    dialog.append(input);
    document.body.append(dialog);

    expect(isRestartShortcut('Escape', input)).toBe(false);
    expect(isRestartShortcut('a', document.body)).toBe(false);
    dialog.remove();
  });
});
