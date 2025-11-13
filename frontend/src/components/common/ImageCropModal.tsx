import { useState, useRef, useCallback } from 'react';
import AvatarEditor from 'react-avatar-editor';
import { useLanguage } from '../../i18n/LanguageContext';

interface ImageCropModalProps {
  isOpen: boolean;
  imageFile: File | null;
  onCrop: (blob: Blob) => void;
  onCancel: () => void;
}

export function ImageCropModal({ isOpen, imageFile, onCrop, onCancel }: ImageCropModalProps) {
  const { t } = useLanguage();
  const editorRef = useRef<AvatarEditor>(null);
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);

  const handleCrop = useCallback(async () => {
    if (editorRef.current) {
      const canvas = editorRef.current.getImage();
      canvas.toBlob((blob) => {
        if (blob) {
          onCrop(blob);
        }
      }, 'image/webp', 0.9);
    }
  }, [onCrop]);

  if (!isOpen || !imageFile) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl max-w-2xl w-full p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-white">{t.common.cropImage || 'Crop Image'}</h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-white transition"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Editor */}
        <div className="flex justify-center bg-gray-900 rounded-lg p-4">
          <AvatarEditor
            ref={editorRef}
            image={imageFile}
            width={300}
            height={300}
            border={50}
            borderRadius={150} // Circular crop
            color={[0, 0, 0, 0.6]} // Semi-transparent black overlay
            scale={scale}
            rotate={rotate}
          />
        </div>

        {/* Controls */}
        <div className="space-y-4">
          {/* Zoom */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.common.zoom || 'Zoom'}
            </label>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={scale}
              onChange={(e) => setScale(parseFloat(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
          </div>

          {/* Rotation */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.common.rotation || 'Rotation'}
            </label>
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              value={rotate}
              onChange={(e) => setRotate(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleCrop}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition"
          >
            {t.common.confirm || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
