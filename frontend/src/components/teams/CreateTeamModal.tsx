import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { teamService } from '../../services/teamService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { LocationAutocomplete, LocationData } from '../common/LocationAutocomplete';
import { RichTextEditor } from '../common/RichTextEditor';
import { TeamLogoUpload } from './TeamLogoUpload';
import { sanitizeHtml } from '../../utils/sanitizeHtml';
import { mapTeamError } from '../../utils/teamErrorMapper';
import { getTeamUrl } from '../../utils/slugUtils';

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateTeamModal({ isOpen, onClose }: CreateTeamModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    tag: '',
    shortDescription: '',
    description: '',
    location: '',
    locationLat: undefined as number | undefined,
    locationLng: undefined as number | undefined,
    countryCode: undefined as string | undefined,
    isRecruiting: true,
    isPrivate: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [logoBlob, setLogoBlob] = useState<Blob | null>(null);

  const createMutation = useMutation({
    mutationFn: () => {
      // Sanitize HTML before sending
      const sanitizedData = {
        ...formData,
        description: sanitizeHtml(formData.description),
      };
      return teamService.createTeam(sanitizedData);
    },
    onSuccess: async (data) => {
      // Upload logo if provided
      if (logoBlob) {
        try {
          await teamService.uploadTeamLogo(data.id, logoBlob);
        } catch (error) {
          console.error('Failed to upload logo:', error);
          // Don't block team creation if logo upload fails
        }
      }

      showToast(t.teams.teamCreated, 'success');
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['userTeams'] });
      onClose();
      navigate(getTeamUrl(data.id, data.name));
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Team name is required';
    }

    if (!formData.tag.trim()) {
      newErrors.tag = 'Team tag is required';
    } else if (formData.tag.length > 4) {
      newErrors.tag = 'Tag must be 4 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      createMutation.mutate();
    }
  };

  const handleChange = (field: string, value: string | boolean) => {
    setFormData({ ...formData, [field]: value });
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  const handleLogoChange = (blob: Blob | null) => {
    setLogoBlob(blob);
  };

  const handleLocationChange = (locationData: LocationData) => {
    setFormData({
      ...formData,
      location: locationData.text,
      locationLat: locationData.lat,
      locationLng: locationData.lng,
      countryCode: locationData.countryCode,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-gray-700 shadow-2xl">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-6">
          {t.teams.createTeamTitle}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Team Tag and Name */}
          <div className="flex gap-4">
            {/* Team Tag */}
            <div className="w-[30%]">
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                {t.teams.teamTag} *
              </label>
              <input
                type="text"
                value={formData.tag}
                onChange={(e) => handleChange('tag', e.target.value.toUpperCase())}
                placeholder={t.teams.teamTagPlaceholder}
                className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border ${
                  errors.tag ? 'border-red-500' : 'border-gray-600'
                } focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono`}
                maxLength={4}
              />
              <p className="text-gray-400 text-xs mt-1">{t.teams.teamTagHelp}</p>
              {errors.tag && <p className="text-red-500 text-sm mt-1">{errors.tag}</p>}
            </div>

            {/* Team Name */}
            <div className="w-[70%]">
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                {t.teams.teamName} *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder={t.teams.teamNamePlaceholder}
                className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border ${
                  errors.name ? 'border-red-500' : 'border-gray-600'
                } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                maxLength={50}
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
            </div>
          </div>

          {/* Team Logo */}
          <TeamLogoUpload
            onLogoChange={handleLogoChange}
          />

          {/* Short Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              {t.teams.teamShortDescription}
            </label>
            <input
              type="text"
              value={formData.shortDescription}
              onChange={(e) => handleChange('shortDescription', e.target.value)}
              placeholder={t.teams.teamShortDescriptionPlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
              maxLength={100}
            />
            <p className="text-gray-400 text-xs mt-1">{t.teams.teamShortDescriptionHelp}</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              {t.teams.teamDescription}
            </label>
            <RichTextEditor
              content={formData.description}
              onChange={(html) => handleChange('description', html)}
              placeholder={t.teams.teamDescriptionPlaceholder}
              maxLength={1000}
            />
          </div>

          {/* Location */}
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {t.teams.teamLocation}
            </label>
            <LocationAutocomplete
              value={formData.location}
              onChange={(value) => handleChange('location', value)}
              onLocationChange={handleLocationChange}
              placeholder={t.teams.teamLocationPlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
              maxLength={200}
            />
          </div>

          {/* Is Recruiting */}
          <div>
            <label className="flex items-center gap-2 text-white cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isRecruiting}
                onChange={(e) => handleChange('isRecruiting', e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm font-semibold">{t.teams.isRecruiting}</span>
            </label>
          </div>

          {/* Is Private */}
          <div>
            <label className="flex items-center gap-2 text-white cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isPrivate}
                onChange={(e) => handleChange('isPrivate', e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm font-semibold">{t.teams.isPrivate}</span>
            </label>
            <p className="text-gray-400 text-xs mt-1 ml-6">{t.teams.isPrivateHelp}</p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
            >
              {t.teams.cancel}
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {createMutation.isPending ? '...' : t.teams.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
