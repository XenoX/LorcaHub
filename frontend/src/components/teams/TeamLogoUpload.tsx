import { useState, useRef } from 'react';
import { ImageCropModal } from '../common/ImageCropModal';
import { useLanguage } from '../../i18n/LanguageContext';

interface TeamLogoUploadProps {
  currentLogoUrl?: string;
  onLogoChange: (blob: Blob | null) => void;
  onDelete?: () => void;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MIN_DIMENSION = 200;

export function TeamLogoUpload({ currentLogoUrl, onLogoChange, onDelete }: TeamLogoUploadProps) {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentLogoUrl || null);
  const [error, setError] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return t.teams.logoTooLarge || `File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`;
    }

    // Check file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return t.teams.invalidFileType || 'Invalid file type. Only JPEG, PNG and WEBP are allowed.';
    }

    return null;
  };

  const checkImageDimensions = (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        resolve(img.width >= MIN_DIMENSION && img.height >= MIN_DIMENSION);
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

    // Validate file
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    // Check dimensions
    const dimensionsValid = await checkImageDimensions(file);
    if (!dimensionsValid) {
      setError(t.teams.imageTooSmall || `Image dimensions must be at least ${MIN_DIMENSION}x${MIN_DIMENSION}px`);
      return;
    }

    // Open crop modal
    setSelectedFile(file);
    setIsCropModalOpen(true);
  };

  const handleCrop = (blob: Blob) => {
    // Create preview URL
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);

    // Pass blob to parent
    onLogoChange(blob);

    // Close modal and reset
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
    onLogoChange(null);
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

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">
        {t.teams.teamLogo || 'Team Logo'}
      </label>

      <div className="flex items-center gap-4">
        {/* Preview */}
        <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center overflow-hidden border-2 border-gray-600">
          {previewUrl ? (
            <img
              src={previewUrl.startsWith('blob:') ? previewUrl : `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${previewUrl}`}
              alt="Team logo preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <svg className="w-12 h-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          )}
        </div>

        {/* Actions */}
        <div className="flex-1 space-y-2">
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
              {previewUrl ? (t.teams.changeLogo || 'Change Logo') : (t.teams.uploadLogo || 'Upload Logo')}
            </button>

            {previewUrl && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition text-sm"
              >
                {t.teams.deleteLogo || 'Delete'}
              </button>
            )}
          </div>

          <p className="text-xs text-gray-400">
            {t.teams.logoRequirements || `Max 2MB • PNG, JPG, WEBP • Min ${MIN_DIMENSION}x${MIN_DIMENSION}px`}
          </p>
        </div>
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
      />
    </div>
  );
}
