import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Upload, Trash2 } from 'lucide-react';
import { creatorService } from '../../services/creatorService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { CreatorProfile, CreateCreatorData, UpdateCreatorData } from '../../types/creator.types';

interface CreatorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProfile?: CreatorProfile | null;
}

const AVAILABLE_LANGUAGES = ['fr', 'en', 'de', 'it', 'es', 'pt', 'ja', 'ko', 'zh', 'ru', 'pl', 'nl', 'sv', 'ar'];

const LANGUAGE_FLAGS: Record<string, string> = {
  fr: '🇫🇷', en: '🇬🇧', de: '🇩🇪', it: '🇮🇹', es: '🇪🇸', pt: '🇵🇹',
  ja: '🇯🇵', ko: '🇰🇷', zh: '🇨🇳', ru: '🇷🇺', pl: '🇵🇱', nl: '🇳🇱',
  sv: '🇸🇪', ar: '🇸🇦',
};

export function CreatorFormModal({ isOpen, onClose, existingProfile }: CreatorFormModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const isEditing = !!existingProfile;

  const [formData, setFormData] = useState({
    creatorName: '',
    description: '',
    youtubeUrl: '',
    twitchUrl: '',
    instagramUrl: '',
    languages: [] as string[],
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingProfile) {
      setFormData({
        creatorName: existingProfile.creatorName,
        description: existingProfile.description || '',
        youtubeUrl: existingProfile.youtubeUrl || '',
        twitchUrl: existingProfile.twitchUrl || '',
        instagramUrl: existingProfile.instagramUrl || '',
        languages: existingProfile.languages,
      });
      if (existingProfile.logoUrl) {
        setLogoPreview(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${existingProfile.logoUrl}`);
      }
    }
  }, [existingProfile]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const data: CreateCreatorData = {
        creatorName: formData.creatorName,
        description: formData.description || undefined,
        youtubeUrl: formData.youtubeUrl || undefined,
        twitchUrl: formData.twitchUrl || undefined,
        instagramUrl: formData.instagramUrl || undefined,
        languages: formData.languages,
      };
      const profile = await creatorService.createCreatorProfile(data);

      if (logoFile) {
        try {
          const blob = new Blob([await logoFile.arrayBuffer()], { type: logoFile.type });
          await creatorService.uploadLogo(blob);
        } catch {
          // Don't block creation if logo upload fails
        }
      }

      return profile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creators'] });
      queryClient.invalidateQueries({ queryKey: ['creator'] });
      queryClient.invalidateQueries({ queryKey: ['myCreatorProfile'] });
      showToast(t.creators.profileCreated, 'success');
      onClose();
    },
    onError: () => {
      showToast('Error creating profile', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const data: UpdateCreatorData = {
        creatorName: formData.creatorName,
        description: formData.description || null,
        youtubeUrl: formData.youtubeUrl || null,
        twitchUrl: formData.twitchUrl || null,
        instagramUrl: formData.instagramUrl || null,
        languages: formData.languages,
      };
      const profile = await creatorService.updateCreatorProfile(data);

      if (logoFile) {
        try {
          const blob = new Blob([await logoFile.arrayBuffer()], { type: logoFile.type });
          await creatorService.uploadLogo(blob);
        } catch {
          // Don't block update if logo upload fails
        }
      }

      return profile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creators'] });
      queryClient.invalidateQueries({ queryKey: ['creator'] });
      queryClient.invalidateQueries({ queryKey: ['myCreatorProfile'] });
      showToast(t.creators.profileUpdated, 'success');
      onClose();
    },
    onError: () => {
      showToast('Error updating profile', 'error');
    },
  });

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.creatorName.trim()) newErrors.creatorName = t.creators.creatorNameRequired;
    if (formData.creatorName.length > 50) newErrors.creatorName = t.creators.creatorNameMaxLength;
    if (formData.description.length > 2000) newErrors.description = t.creators.descriptionMaxLength;
    if (formData.languages.length === 0) newErrors.languages = t.creators.languagesRequired;
    if (formData.youtubeUrl) {
      if (!isValidUrl(formData.youtubeUrl)) newErrors.youtubeUrl = t.creators.invalidUrl;
      else if (!isYoutubeUrl(formData.youtubeUrl)) newErrors.youtubeUrl = t.creators.invalidYoutubeUrl;
    }
    if (formData.twitchUrl) {
      if (!isValidUrl(formData.twitchUrl)) newErrors.twitchUrl = t.creators.invalidUrl;
      else if (!isTwitchUrl(formData.twitchUrl)) newErrors.twitchUrl = t.creators.invalidTwitchUrl;
    }
    if (formData.instagramUrl) {
      if (!isValidUrl(formData.instagramUrl)) newErrors.instagramUrl = t.creators.invalidUrl;
      else if (!isInstagramUrl(formData.instagramUrl)) newErrors.instagramUrl = t.creators.invalidInstagramUrl;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const isYoutubeUrl = (url: string): boolean => {
    try {
      const hostname = new URL(url).hostname;
      return ['youtube.com', 'www.youtube.com', 'youtu.be'].includes(hostname);
    } catch { return false; }
  };

  const isTwitchUrl = (url: string): boolean => {
    try {
      const hostname = new URL(url).hostname;
      return ['twitch.tv', 'www.twitch.tv'].includes(hostname);
    } catch { return false; }
  };

  const isInstagramUrl = (url: string): boolean => {
    try {
      const hostname = new URL(url).hostname;
      return ['instagram.com', 'www.instagram.com'].includes(hostname);
    } catch { return false; }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (isEditing) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const toggleLanguage = (lang: string) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang],
    }));
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">
            {isEditing ? t.creators.editProfile : t.creators.becomeCreator}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Creator Name */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.creatorName} *
            </label>
            <input
              type="text"
              value={formData.creatorName}
              onChange={(e) => setFormData(prev => ({ ...prev, creatorName: e.target.value }))}
              placeholder={t.creators.creatorNamePlaceholder}
              maxLength={50}
              className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
            {errors.creatorName && <p className="text-red-400 text-xs mt-1">{errors.creatorName}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.description}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder={t.creators.descriptionPlaceholder}
              maxLength={2000}
              rows={3}
              className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition resize-none"
            />
            <p className="text-gray-500 text-xs mt-1">{formData.description.length}/2000</p>
            {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
          </div>

          {/* Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.logo}
            </label>
            <p className="text-gray-500 text-xs mb-2">{t.creators.logoHint}</p>
            <div className="flex items-center gap-4">
              {logoPreview && (
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-gray-600">
                  <img src={logoPreview} alt="Logo preview" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex gap-2">
                <label className="flex items-center gap-2 px-3 py-2 bg-gray-700 text-gray-300 rounded-lg cursor-pointer hover:bg-gray-600 transition text-sm">
                  <Upload className="w-4 h-4" />
                  {t.creators.uploadLogo}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>
                {logoPreview && (
                  <button
                    type="button"
                    onClick={() => { setLogoFile(null); setLogoPreview(null); }}
                    className="flex items-center gap-2 px-3 py-2 bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 transition text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* YouTube */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.youtubeChannel}
            </label>
            <input
              type="text"
              value={formData.youtubeUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, youtubeUrl: e.target.value }))}
              placeholder={t.creators.youtubeChannelPlaceholder}
              className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
            {errors.youtubeUrl && <p className="text-red-400 text-xs mt-1">{errors.youtubeUrl}</p>}
          </div>

          {/* Twitch */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.twitchChannel}
            </label>
            <input
              type="text"
              value={formData.twitchUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, twitchUrl: e.target.value }))}
              placeholder={t.creators.twitchChannelPlaceholder}
              className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
            {errors.twitchUrl && <p className="text-red-400 text-xs mt-1">{errors.twitchUrl}</p>}
          </div>

          {/* Instagram */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.instagramAccount}
            </label>
            <input
              type="text"
              value={formData.instagramUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, instagramUrl: e.target.value }))}
              placeholder={t.creators.instagramAccountPlaceholder}
              className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
            {errors.instagramUrl && <p className="text-red-400 text-xs mt-1">{errors.instagramUrl}</p>}
          </div>

          {/* Languages */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              {t.creators.languages} *
            </label>
            <p className="text-gray-500 text-xs mb-2">{t.creators.selectLanguages}</p>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_LANGUAGES.map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleLanguage(lang)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition ${
                    formData.languages.includes(lang)
                      ? 'bg-purple-600/30 border border-purple-500/50 text-purple-300'
                      : 'bg-gray-700 border border-gray-600 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <span>{LANGUAGE_FLAGS[lang]}</span>
                  <span>{t.creators.languageLabels[lang as keyof typeof t.creators.languageLabels] || lang}</span>
                </button>
              ))}
            </div>
            {errors.languages && <p className="text-red-400 text-xs mt-1">{errors.languages}</p>}
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition text-sm font-medium"
            >
              {t.common?.cancel || 'Annuler'}
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg text-sm font-medium transition-all disabled:opacity-50"
            >
              {isPending ? '...' : isEditing ? t.creators.editProfile : t.creators.becomeCreator}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
