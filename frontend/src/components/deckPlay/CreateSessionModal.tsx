import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import type { SessionWithMatches } from '../../types/deckPlay.types';

interface CreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  deckId: string;
  session?: SessionWithMatches | null;
  onSessionCreated?: (session: SessionWithMatches) => void;
}

export function CreateSessionModal({ isOpen, onClose, deckId, session, onSessionCreated }: CreateSessionModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Initialize form with session data when editing
  useEffect(() => {
    if (session) {
      setName(session.name);
      setDescription(session.description || '');
    } else {
      setName('');
      setDescription('');
    }
  }, [session, isOpen]);

  // Create session mutation
  const createMutation = useMutation({
    mutationFn: () => deckPlayService.createSession(deckId, { name, description }),
    onSuccess: (newSession) => {
      queryClient.invalidateQueries({ queryKey: ['deckSessions', deckId] });
      showToast(t.deckPlay.createSession + ' - ' + t.common.success, 'success');
      onClose();
      if (onSessionCreated) {
        onSessionCreated(newSession);
      }
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  // Update session mutation
  const updateMutation = useMutation({
    mutationFn: () => deckPlayService.updateSession(session!.id, { name, description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSessions', deckId] });
      queryClient.invalidateQueries({ queryKey: ['deckSession', session!.id] });
      showToast(t.deckPlay.editSession + ' - ' + t.common.success, 'success');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (session) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  if (!isOpen) return null;

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">
            {session ? t.deckPlay.editSession : t.deckPlay.createSession}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Session Name */}
          <div>
            <label htmlFor="sessionName" className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.sessionName}
            </label>
            <input
              type="text"
              id="sessionName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.deckPlay.sessionNamePlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              maxLength={100}
              required
            />
            <div className="text-xs text-gray-400 mt-1 text-right">
              {name.length}/100
            </div>
          </div>

          {/* Session Description */}
          <div>
            <label htmlFor="sessionDescription" className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.sessionDescription}
            </label>
            <textarea
              id="sessionDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.deckPlay.sessionDescriptionPlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
              rows={4}
              maxLength={500}
            />
            <div className="text-xs text-gray-400 mt-1 text-right">
              {description.length}/500
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              disabled={isLoading}
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isLoading}
              className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '...' : t.common.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
