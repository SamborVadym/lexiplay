import { render, screen } from '@testing-library/react';
import { ShareDialog } from '../../../../src/games/word-builder/components/ShareDialog';
import type { ShareStatus } from '../../../../src/games/word-builder/types/share';

describe('ShareDialog messages', () => {
  const show = (copyStatus: ShareStatus, imageStatus: ShareStatus, linkStatus: ShareStatus = 'idle', saveStatus: ShareStatus = 'idle', phone = false) =>
    render(
      <ShareDialog
        links={[]}
        copyStatus={copyStatus}
        linkStatus={linkStatus}
        imageStatus={imageStatus}
        saveStatus={saveStatus}
        phone={phone}
        onFollow={jest.fn()}
        onCopy={jest.fn()}
        onShareImage={jest.fn()}
        onSaveImage={jest.fn()}
        onClose={jest.fn()}
      />,
    );

  it('says what happened', () => {
    show('idle', 'downloaded');
    expect(screen.getByText('Image saved as word-builder.png.')).toBeInTheDocument();
  });

  it('tells the player to paste once the text was copied and the network opened', () => {
    show('idle', 'idle', 'copied');
    expect(screen.getByText('Result copied. Paste it into your post with Cmd+V (Ctrl+V on Windows).')).toBeInTheDocument();
  });

  it('says nothing was opened when the copy failed, and points to Copy text', () => {
    show('idle', 'idle', 'failed');
    expect(screen.getByText(/Couldn't copy the result, so nothing was opened. Use "Copy text"/)).toBeInTheDocument();
  });

  it('says when the browser blocked the new tab', () => {
    show('idle', 'idle', 'blocked');
    expect(screen.getByText(/blocked the new tab/)).toBeInTheDocument();
  });

  it('says a saved picture was saved, and a failed save failed', () => {
    const { unmount } = show('idle', 'idle', 'idle', 'downloaded');
    expect(screen.getByText('Image saved as word-builder.png.')).toBeInTheDocument();
    unmount();
    show('idle', 'idle', 'idle', 'failed');
    expect(screen.getByText("Couldn't do that on this device.")).toBeInTheDocument();
  });

  it('offers only "Download image" on a computer, and "Share image" and "Save image" on a phone', () => {
    const { unmount } = show('idle', 'idle');
    expect(screen.getByRole('button', { name: 'Download image' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share image' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Instagram Stories/)).not.toBeInTheDocument();
    unmount();
    show('idle', 'idle', 'idle', 'idle', true);
    expect(screen.getByRole('button', { name: 'Share image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download image' })).not.toBeInTheDocument();
    expect(screen.getByText(/Instagram Stories/)).toBeInTheDocument();
  });

  it('says nothing before anything happened', () => {
    show('idle', 'idle');
    expect(screen.getByRole('dialog').querySelector('output')).toBeEmptyDOMElement();
  });
});
