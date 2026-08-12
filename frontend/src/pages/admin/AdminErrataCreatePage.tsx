import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { ErrataForm, emptyErrataForm } from '../../components/admin/ErrataForm';
import { createAdminErrata, type UpsertErrataData } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';

export function AdminErrataCreatePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyErrataForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (patch: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = async () => {
    if (!form.originalText || !form.correctedText) {
      setError(t.admin.errata.fieldOriginalText + ' / ' + t.admin.errata.fieldCorrectedText);
      return;
    }
    if (form.cardIds.length === 0) {
      setError(t.admin.errata.atLeastOneCard);
      return;
    }

    setSaving(true);
    setError(null);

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

      const created = await createAdminErrata(data);
      navigate(`/admin/errata/${created.id}`);
    } catch (err: any) {
      console.error('Error creating errata:', err);
      if (err.response?.data?.missingIds) {
        setError(t.admin.errata.invalidCardIds.replace('{ids}', err.response.data.missingIds.join(', ')));
      } else {
        setError(err.response?.data?.error || t.admin.errata.loadError);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">{t.admin.errata.createErrata}</h1>
          <Link
            to="/admin/errata"
            className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.errata.backToList}
          </Link>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
          <ErrataForm value={form} onChange={handleChange} />
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Link
            to="/admin/errata"
            className="px-6 py-3 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.errata.cancel}
          </Link>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-medium disabled:opacity-50 transition-colors"
          >
            {saving ? t.admin.errata.saving : t.admin.errata.createErrata}
          </button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
