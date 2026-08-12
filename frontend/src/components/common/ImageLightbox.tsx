import { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ImageLightboxProps {
  imageUrl: string;
  alt: string;
  onClose: () => void;
}

/**
 * Full-screen dark-backdrop overlay showing an enlarged image. Dismissed by
 * clicking the backdrop or pressing Escape.
 */
export function ImageLightbox({ imageUrl, alt, onClose }: ImageLightboxProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000] cursor-zoom-out"
      onClick={onClose}
    >
      <img
        src={imageUrl}
        alt={alt}
        className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl shadow-2xl cursor-default"
        onClick={(e) => e.stopPropagation()}
      />
    </div>,
    document.body
  );
}
