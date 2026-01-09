import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { teamService } from '../../services/teamService';
import { mapTeamError } from '../../utils/teamErrorMapper';
import type { TeamApplicationQuestion } from '../../types/team.types';
import { Eye } from 'lucide-react';

interface ApplicationQuestionsManagerProps {
  isOpen: boolean;
  onClose: () => void;
  teamId: string;
}

export function ApplicationQuestionsManager({
  isOpen,
  onClose,
  teamId,
}: ApplicationQuestionsManagerProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionRequired, setNewQuestionRequired] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<TeamApplicationQuestion | null>(null);
  const [editText, setEditText] = useState('');
  const [editRequired, setEditRequired] = useState(false);

  // Fetch questions
  const { data: questions = [], isLoading } = useQuery({
    queryKey: ['teamQuestions', teamId],
    queryFn: () => teamService.getTeamQuestions(teamId),
    enabled: isOpen,
  });

  // Create question mutation
  const createMutation = useMutation({
    mutationFn: (data: { text: string; isRequired: boolean }) =>
      teamService.createQuestion(teamId, data),
    onSuccess: () => {
      showToast(t.teams?.questionCreated || 'Question added', 'success');
      queryClient.invalidateQueries({ queryKey: ['teamQuestions', teamId] });
      setNewQuestionText('');
      setNewQuestionRequired(false);
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  // Update question mutation
  const updateMutation = useMutation({
    mutationFn: ({ questionId, data }: { questionId: string; data: { text?: string; isRequired?: boolean } }) =>
      teamService.updateQuestion(teamId, questionId, data),
    onSuccess: () => {
      showToast(t.teams?.questionUpdated || 'Question updated', 'success');
      queryClient.invalidateQueries({ queryKey: ['teamQuestions', teamId] });
      setEditingQuestion(null);
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  // Delete question mutation
  const deleteMutation = useMutation({
    mutationFn: (questionId: string) =>
      teamService.deleteQuestion(teamId, questionId),
    onSuccess: () => {
      showToast(t.teams?.questionDeleted || 'Question deleted', 'success');
      queryClient.invalidateQueries({ queryKey: ['teamQuestions', teamId] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  // Reorder questions mutation
  const reorderMutation = useMutation({
    mutationFn: (questionOrders: Array<{ id: string; order: number }>) =>
      teamService.reorderQuestions(teamId, { questions: questionOrders }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teamQuestions', teamId] });
    },
    onError: (error: any) => {
      const errorCode = error.response?.data?.error;
      const errorMessage = mapTeamError(errorCode, t);
      showToast(errorMessage, 'error');
    },
  });

  const handleCreateQuestion = () => {
    if (!newQuestionText.trim()) return;
    createMutation.mutate({ text: newQuestionText.trim(), isRequired: newQuestionRequired });
  };

  const handleStartEdit = (question: TeamApplicationQuestion) => {
    setEditingQuestion(question);
    setEditText(question.text);
    setEditRequired(question.isRequired);
  };

  const handleSaveEdit = () => {
    if (!editingQuestion || !editText.trim()) return;
    updateMutation.mutate({
      questionId: editingQuestion.id,
      data: { text: editText.trim(), isRequired: editRequired },
    });
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newQuestions = [...questions];
    [newQuestions[index - 1], newQuestions[index]] = [newQuestions[index], newQuestions[index - 1]];
    const orders = newQuestions.map((q, i) => ({ id: q.id, order: i }));
    reorderMutation.mutate(orders);
  };

  const handleMoveDown = (index: number) => {
    if (index === questions.length - 1) return;
    const newQuestions = [...questions];
    [newQuestions[index], newQuestions[index + 1]] = [newQuestions[index + 1], newQuestions[index]];
    const orders = newQuestions.map((q, i) => ({ id: q.id, order: i }));
    reorderMutation.mutate(orders);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl p-6 max-w-5xl w-full border border-blue-600 shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600 mb-2 pr-8">
          {t.teams?.manageQuestions || 'Application Questions'}
        </h2>
        <p className="text-gray-400 text-sm mb-6">
          {t.teams?.manageQuestionsDescription || 'Configure custom questions for team applications.'}
        </p>

        {/* Two columns layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column: Editor */}
          <div>
            {/* Add new question */}
            <div className="mb-6 p-4 bg-gray-700 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">
                {t.teams?.addQuestion || 'Add a question'}
              </h3>
              <div className="space-y-3">
                <input
                  type="text"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder={t.teams?.questionPlaceholder || 'Enter your question...'}
                  className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg border border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={500}
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newQuestionRequired}
                      onChange={(e) => setNewQuestionRequired(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800"
                    />
                    {t.teams?.requiredQuestion || 'Required'}
                  </label>
                  <button
                    onClick={handleCreateQuestion}
                    disabled={!newQuestionText.trim() || createMutation.isPending}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {createMutation.isPending ? '...' : t.teams?.add || 'Add'}
                  </button>
                </div>
              </div>
            </div>

            {/* Questions list */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-300">
                {t.teams?.currentQuestions || 'Current questions'} ({questions.length})
              </h3>

              {isLoading ? (
                <div className="text-center py-8 text-gray-400">
                  {t.auth?.loading || 'Loading...'}
                </div>
              ) : questions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {t.teams?.noQuestions || 'No questions configured yet.'}
                </div>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                  {questions.map((question, index) => (
                    <div
                      key={question.id}
                      className="p-4 bg-gray-700 rounded-lg hover:bg-gray-650 transition-colors"
                    >
                      {editingQuestion?.id === question.id ? (
                        // Edit mode
                        <div className="space-y-3">
                          <input
                            type="text"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg border border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            maxLength={500}
                          />
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editRequired}
                                onChange={(e) => setEditRequired(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-500 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800"
                              />
                              {t.teams?.requiredQuestion || 'Required'}
                            </label>
                            <div className="flex gap-2">
                              <button
                                onClick={() => setEditingQuestion(null)}
                                className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white rounded transition-colors text-sm"
                              >
                                {t.teams?.cancel || 'Cancel'}
                              </button>
                              <button
                                onClick={handleSaveEdit}
                                disabled={!editText.trim() || updateMutation.isPending}
                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors text-sm disabled:opacity-50"
                              >
                                {updateMutation.isPending ? '...' : t.teams?.save || 'Save'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <div className="flex items-center justify-between gap-4">
                          <p className="flex-1 text-white">
                            {question.text}
                            {question.isRequired && <span className="text-red-400 ml-1">*</span>}
                          </p>
                          <div className="flex items-center gap-1">
                            {/* Move up/down buttons */}
                            <button
                              onClick={() => handleMoveUp(index)}
                              disabled={index === 0 || reorderMutation.isPending}
                              className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title={t.teams?.moveUp || 'Move up'}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleMoveDown(index)}
                              disabled={index === questions.length - 1 || reorderMutation.isPending}
                              className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title={t.teams?.moveDown || 'Move down'}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            {/* Edit button */}
                            <button
                              onClick={() => handleStartEdit(question)}
                              className="p-1 text-blue-400 hover:text-blue-300 transition-colors"
                              title={t.teams?.edit || 'Edit'}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            {/* Delete button */}
                            <button
                              onClick={() => deleteMutation.mutate(question.id)}
                              disabled={deleteMutation.isPending}
                              className="p-1 text-red-400 hover:text-red-300 transition-colors disabled:opacity-50"
                              title={t.teams?.delete || 'Delete'}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: Preview */}
          <div className="lg:border-l lg:border-gray-700 lg:pl-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye size={18} className="text-purple-400" />
              <h3 className="text-sm font-semibold text-gray-300">
                {t.teams?.formPreview || 'Form Preview'}
              </h3>
            </div>

            {/* Preview card */}
            <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
              <h4 className="text-lg font-semibold text-white mb-4">
                {t.teams?.applyToTeam || 'Apply to Team'}
              </h4>

              {/* Custom questions preview */}
              {questions.length > 0 ? (
                <div className="space-y-4 mb-4">
                  {questions.map((question) => (
                    <div key={question.id}>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        {question.text}
                        {question.isRequired ? (
                          <span className="text-red-400 ml-1">*</span>
                        ) : (
                          <span className="text-gray-500 ml-1">({t.common?.optional || 'Optional'})</span>
                        )}
                      </label>
                      <textarea
                        disabled
                        placeholder={t.teams?.answerPlaceholder || 'Your answer...'}
                        className="w-full px-4 py-2 bg-gray-700 text-gray-400 rounded-lg border border-gray-600 cursor-not-allowed"
                        rows={2}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500 text-sm">
                  {t.teams?.noQuestionsPreview || 'Add questions to see the preview'}
                </div>
              )}

              {/* Message field - only shown when no custom questions */}
              {questions.length === 0 && (
                <div className="pt-4 border-t border-gray-700">
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    {t.teams?.applicationMessage || 'Message'}
                    <span className="text-gray-500 ml-1">({t.common?.optional || 'Optional'})</span>
                  </label>
                  <textarea
                    disabled
                    placeholder={t.teams?.applicationMessagePlaceholder || 'Why do you want to join this team?'}
                    className="w-full px-4 py-2 bg-gray-700 text-gray-400 rounded-lg border border-gray-600 cursor-not-allowed"
                    rows={3}
                  />
                </div>
              )}

              {/* Preview buttons */}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  disabled
                  className="px-4 py-2 bg-gray-700 text-gray-400 rounded-lg cursor-not-allowed"
                >
                  {t.teams?.cancel || 'Cancel'}
                </button>
                <button
                  disabled
                  className="px-4 py-2 bg-gradient-to-r from-purple-600/50 to-pink-600/50 text-gray-300 rounded-lg cursor-not-allowed"
                >
                  {t.teams?.sendApplication || 'Send Application'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Close button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
          >
            {t.teams?.close || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
