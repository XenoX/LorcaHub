import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { ReportModal } from './ReportModal';
import type { ReportableType } from '../../services/reportService';

interface ReportButtonProps {
  resourceType: ReportableType;
  resourceId: string;
  resourceName: string;
  className?: string;
}

export function ReportButton({
  resourceType,
  resourceId,
  resourceName,
  className = '',
}: ReportButtonProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Don't show report button if user is not authenticated
  if (!user) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`text-sm text-gray-400 hover:text-red-400 transition-colors ${className}`}
        title={t.reports.reportButton}
      >
        {t.reports.reportLink}
      </button>

      <ReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        resourceType={resourceType}
        resourceId={resourceId}
        resourceName={resourceName}
      />
    </>
  );
}
