import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { reportService, type ReportableType } from '../../services/reportService';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: ReportableType;
  resourceId: string;
  resourceName: string;
}

export function ReportModal({
  isOpen,
  onClose,
  resourceType,
  resourceId,
  resourceName,
}: ReportModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const data = { reason: reason.trim() || undefined };

      switch (resourceType) {
        case 'DECK':
          await reportService.reportDeck(resourceId, data);
          break;
        case 'TEAM':
          await reportService.reportTeam(resourceId, data);
          break;
        case 'TOURNAMENT':
          await reportService.reportTournament(resourceId, data);
          break;
        case 'CREATOR':
          await reportService.reportCreator(resourceId, data);
          break;
      }

      showToast(t.reports.reportCreated, 'success');
      setReason('');
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || t.reports.reportError;
      showToast(errorMessage, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={handleClose}
    >
      <div
        className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="mb-4 pr-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            {t.reports.reportTitle}
          </h2>
          <p className="text-gray-400 text-sm">
            {t.reports.reportSubtitle.replace('{resourceType}', t.reports[resourceType.toLowerCase() as keyof typeof t.reports] as string).replace('{resourceName}', resourceName)}
          </p>
        </div>

        {/* Reason textarea */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-300 mb-2">
            {t.reports.reasonLabel}
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t.reports.reasonPlaceholder}
            maxLength={500}
            rows={4}
            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <p className="text-xs text-gray-400 mt-1">
            {t.reports.reasonOptional} ({reason.length}/500)
          </p>
        </div>

        {/* Info message */}
        <div className="mb-6 p-3 bg-blue-900/20 border border-blue-700/30 rounded-lg">
          <p className="text-blue-300 text-sm">
            {t.reports.reportInfo}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t.reports.cancel}
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isSubmitting ? t.reports.submitting : t.reports.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
