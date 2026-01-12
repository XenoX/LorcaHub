import { ReactNode } from 'react';

export type ConfirmDialogVariant = 'warning' | 'danger' | 'info';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string | ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  children?: ReactNode;
  confirmDisabled?: boolean;
}

const variantStyles = {
  warning: {
    border: 'border-yellow-500',
    titleColor: 'text-yellow-400',
    icon: '⚠️',
    confirmButton: 'bg-yellow-600 hover:bg-yellow-700',
  },
  danger: {
    border: 'border-red-500',
    titleColor: 'text-red-400',
    icon: '⚠️',
    confirmButton: 'bg-red-600 hover:bg-red-700',
  },
  info: {
    border: 'border-blue-500',
    titleColor: 'text-blue-400',
    icon: 'ℹ️',
    confirmButton: 'bg-blue-600 hover:bg-blue-700',
  },
};

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'info',
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const styles = variantStyles[variant];

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className={`bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border-2 ${styles.border}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={`text-2xl font-bold ${styles.titleColor} mb-4 flex items-center gap-2`}>
          <span>{styles.icon}</span>
          {title}
        </h2>

        <div className="text-white mb-4">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>

        {children && <div className="mb-4">{children}</div>}

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmDisabled}
            className={`flex-1 px-4 py-2 text-white rounded-lg transition ${styles.confirmButton} ${confirmDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
