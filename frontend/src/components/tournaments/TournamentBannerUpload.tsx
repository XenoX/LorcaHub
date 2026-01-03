import { useState, useRef } from 'react';
import { ImageCropModal } from '../common/ImageCropModal';
import { useTranslation } from '../../i18n/LanguageContext';

interface TournamentBannerUploadProps {
  currentBannerUrl?: string | null;
  onBannerChange: (blob: Blob | null) => void;
  onDelete?: () => void;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MIN_WIDTH = 600;
const MIN_HEIGHT = 200;

export function TournamentBannerUpload({ currentBannerUrl, onBannerChange, onDelete }: TournamentBannerUploadProps) {
  const t = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentBannerUrl || null);
  const [error, setError] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return t.tournaments.form.banner.errorSize;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return t.tournaments.form.banner.errorType;
    }
    return null;
  };

  const checkImageDimensions = (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        resolve(img.width >= MIN_WIDTH && img.height >= MIN_HEIGHT);
      };
      img.onerror = () => {
        URL.revokeObjectURL(img.src);
        resolve(false);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const dimensionsValid = await checkImageDimensions(file);
    if (!dimensionsValid) {
      setError(t.tournaments.form.banner.errorDimensions);
      return;
    }

    setSelectedFile(file);
    setIsCropModalOpen(true);
  };

  const handleCrop = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    onBannerChange(blob);
    setIsCropModalOpen(false);
    setSelectedFile(null);
  };

  const handleCancelCrop = () => {
    setIsCropModalOpen(false);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = () => {
    setPreviewUrl(null);
    onBannerChange(null);
    if (onDelete) {
      onDelete();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // Determine the image URL for display
  const displayUrl = previewUrl?.startsWith('blob:')
    ? previewUrl
    : previewUrl?.startsWith('/uploads/')
      ? `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${previewUrl}`
      : previewUrl; // External URL

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-300">
        {t.tournaments.form.banner.label}
      </label>

      {/* Preview */}
      <div className="w-full aspect-[3/1] max-w-md rounded-lg bg-gray-700 flex items-center justify-center overflow-hidden border-2 border-gray-600">
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={t.tournaments.form.banner.label}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center text-gray-400 p-4">
            <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm">{t.tournaments.form.banner.noBanner}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleClick}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition text-sm"
          >
            {displayUrl ? t.tournaments.form.banner.change : t.tournaments.form.banner.upload}
          </button>

          {displayUrl && (
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition text-sm"
            >
              {t.tournaments.form.banner.delete}
            </button>
          )}
        </div>

        <p className="text-xs text-gray-400">
          {t.tournaments.form.banner.help}
        </p>
      </div>

      {/* Error message */}
      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      {/* Crop Modal */}
      <ImageCropModal
        isOpen={isCropModalOpen}
        imageFile={selectedFile}
        onCrop={handleCrop}
        onCancel={handleCancelCrop}
        mode="banner"
      />
    </div>
  );
}
