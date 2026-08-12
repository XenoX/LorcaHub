import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { ErrataForm, type ErrataFormState } from '../../components/admin/ErrataForm';
import { ErrataEntry } from '../../components/cards/ErrataEntry';
import {
  getAdminErrataById,
  updateAdminErrata,
  deleteAdminErrata,
  type AdminErrata,
  type UpsertErrataData,
} from '../../services/adminService';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

function toFormState(errata: AdminErrata): ErrataFormState {
  return {
    language: errata.language,
    textType: errata.textType,
    originalText: errata.originalText,
    correctedText: errata.correctedText,
    isOfficial: errata.isOfficial,
    gameplayImpact: errata.gameplayImpact,
    sourceUrl: errata.sourceUrl || '',
    notes: errata.notes || '',
    cardIds: errata.cards.map((c) => c.id),
  };
}

export function AdminErrataDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isModerator } = useAuth();

  const [errata, setErrata] = useState<AdminErrata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ErrataFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (id) loadErrata(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadErrata = async (errataId: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminErrataById(errataId);
      setErrata(data);
    } catch (err: any) {
      console.error('Error loading errata:', err);
      setError(err.response?.data?.error || t.admin.errata.errataNotFound);
    } finally {
      setLoading(false);
    }
  };

  const enterEditMode = () => {
    if (!errata) return;
    setForm(toFormState(errata));
    setEditError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setForm(null);
    setEditError(null);
  };

  const handleFormChange = (patch: Partial<ErrataFormState>) => {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleSave = async () => {
    if (!id || !form) return;

    if (!form.originalText || !form.correctedText) {
      setEditError(t.admin.errata.fieldOriginalText + ' / ' + t.admin.errata.fieldCorrectedText);
      return;
    }
    if (form.cardIds.length === 0) {
      setEditError(t.admin.errata.atLeastOneCard);
      return;
    }

    setSaving(true);
    setEditError(null);

    try {
      const data: UpsertErrataData = {
        language: form.language,
        textType: form.textType,
        originalText: form.originalText,
        correctedText: form.correctedText,
        isOfficial: form.isOfficial,
        gameplayImpact: form.gameplayImpact,
        sourceUrl: form.sourceUrl || null,
        notes: form.notes || null,
        cardIds: form.cardIds,
      };

      const updated = await updateAdminErrata(id, data);
      setErrata(updated);
      setIsEditing(false);
      setForm(null);
    } catch (err: any) {
      console.error('Error updating errata:', err);
      if (err.response?.data?.missingIds) {
        setEditError(t.admin.errata.invalidCardIds.replace('{ids}', err.response.data.missingIds.join(', ')));
      } else {
        setEditError(err.response?.data?.error || t.admin.errata.loadError);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAdminErrata(id);
      navigate('/admin/errata');
    } catch (err: any) {
      console.error('Error deleting errata:', err);
      setDeleteError(err.response?.data?.error || t.admin.errata.loadError);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <h2 className="text-xl text-gray-400 text-center">{t.admin.errata.loading}</h2>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !errata) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error || t.admin.errata.errataNotFound}</p>
          </div>
          <Link
            to="/admin/errata"
            className="inline-block mt-4 px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.errata.backToList}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">{t.admin.errata.errataDetails}</h1>
          <div className="flex gap-3">
            {!isEditing && (
              <button
                onClick={enterEditMode}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white transition-colors"
              >
                {t.admin.errata.editErrata}
              </button>
            )}
            {!isEditing && isModerator && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
              >
                {t.admin.errata.deleteErrata}
              </button>
            )}
            {isEditing && (
              <>
                <button
                  onClick={cancelEdit}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
                >
                  {t.admin.errata.cancel}
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white disabled:opacity-50 transition-colors"
                >
                  {saving ? t.admin.errata.saving : t.admin.errata.save}
                </button>
              </>
            )}
            <Link
              to="/admin/errata"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.errata.backToList}
            </Link>
          </div>
        </div>

        {editError && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{editError}</p>
          </div>
        )}

        {/* Delete confirmation dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-white mb-2">{t.admin.errata.deleteConfirm}</h3>
              <p className="text-gray-400 mb-4">{t.admin.errata.deleteConfirmMessage}</p>

              {deleteError && (
                <div className="mb-4 bg-red-500/10 border border-red-500/50 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{deleteError}</p>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
                >
                  {t.admin.errata.cancel}
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white disabled:opacity-50 transition-colors"
                >
                  {deleting ? '...' : t.admin.errata.deleteErrata}
                </button>
              </div>
            </div>
          </div>
        )}

        {isEditing && form ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <ErrataForm value={form} onChange={handleFormChange} />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">{t.admin.errata.linkedCards}</h2>
              <div className="flex flex-wrap gap-2">
                {errata.cards.map((c) => (
                  <Link
                    key={c.id}
                    to={`/admin/cards/${c.id}`}
                    className="flex items-center gap-2 bg-gray-900/50 hover:bg-gray-900 rounded-lg pr-3 transition-colors"
                  >
                    <img src={c.imageUrl} alt={c.fullName} className="w-8 h-11 object-cover rounded" loading="lazy" />
                    <span className="text-sm text-gray-200">{c.fullName}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <ErrataEntry errata={errata} />
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
