import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders dialog when isOpen is true', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('renders default confirm and cancel labels', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    expect(screen.getByText('Confirm')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('renders custom confirm and cancel labels', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
        confirmLabel="Yes, delete"
        cancelLabel="No, keep"
      />
    );

    expect(screen.getByText('Yes, delete')).toBeInTheDocument();
    expect(screen.getByText('No, keep')).toBeInTheDocument();
  });

  it('calls onClose when cancel button is clicked', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    await user.click(screen.getByText('Cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when confirm button is clicked', async () => {
    const handleConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={handleConfirm}
        title="Test Title"
        message="Test message"
      />
    );

    await user.click(screen.getByText('Confirm'));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when clicking backdrop', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    const backdrop = container.querySelector('.fixed.inset-0');
    if (backdrop) {
      await user.click(backdrop);
      expect(handleClose).toHaveBeenCalledTimes(1);
    }
  });

  it('does not call onClose when clicking dialog content', async () => {
    const handleClose = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        isOpen={true}
        onClose={handleClose}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      />
    );

    await user.click(screen.getByText('Test Title'));
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('applies warning variant styles', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Warning Title"
        message="Warning message"
        variant="warning"
      />
    );

    const dialog = container.querySelector('.border-yellow-500');
    expect(dialog).toBeInTheDocument();

    const title = screen.getByText('Warning Title');
    expect(title).toHaveClass('text-yellow-400');
  });

  it('applies danger variant styles', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Danger Title"
        message="Danger message"
        variant="danger"
      />
    );

    const dialog = container.querySelector('.border-red-500');
    expect(dialog).toBeInTheDocument();

    const title = screen.getByText('Danger Title');
    expect(title).toHaveClass('text-red-400');
  });

  it('applies info variant styles by default', () => {
    const { container } = render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Info Title"
        message="Info message"
      />
    );

    const dialog = container.querySelector('.border-blue-500');
    expect(dialog).toBeInTheDocument();

    const title = screen.getByText('Info Title');
    expect(title).toHaveClass('text-blue-400');
  });

  it('renders ReactNode as message', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message={
          <div>
            <p>First paragraph</p>
            <p>Second paragraph</p>
          </div>
        }
      />
    );

    expect(screen.getByText('First paragraph')).toBeInTheDocument();
    expect(screen.getByText('Second paragraph')).toBeInTheDocument();
  });

  it('renders children when provided', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Test Title"
        message="Test message"
      >
        <div>Custom content</div>
      </ConfirmDialog>
    );

    expect(screen.getByText('Custom content')).toBeInTheDocument();
  });

  it('displays correct icon for warning variant', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Warning"
        message="Test"
        variant="warning"
      />
    );

    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });

  it('displays correct icon for danger variant', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Danger"
        message="Test"
        variant="danger"
      />
    );

    expect(screen.getByText('🗑️')).toBeInTheDocument();
  });

  it('displays correct icon for info variant', () => {
    render(
      <ConfirmDialog
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Info"
        message="Test"
        variant="info"
      />
    );

    expect(screen.getByText('ℹ️')).toBeInTheDocument();
  });
});
