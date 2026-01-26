import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  getRefDataSets,
  getRefDataAbilities,
  getRefDataSubtypes,
  type AdminSet,
  type AdminAbility,
  type AdminSubtype,
} from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';

type TabType = 'sets' | 'abilities' | 'subtypes';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
const LANGUAGE_LABELS: Record<string, string> = {
  en: 'EN',
  fr: 'FR',
  de: 'DE',
  it: 'IT',
};

export function AdminDataPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('sets');
  const [sets, setSets] = useState<AdminSet[]>([]);
  const [abilities, setAbilities] = useState<AdminAbility[]>([]);
  const [subtypes, setSubtypes] = useState<AdminSubtype[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [setsData, abilitiesData, subtypesData] = await Promise.all([
        getRefDataSets(),
        getRefDataAbilities(),
        getRefDataSubtypes(),
      ]);

      setSets(setsData);
      setAbilities(abilitiesData);
      setSubtypes(subtypesData);
    } catch (err: any) {
      console.error('Error loading reference data:', err);
      setError(err.response?.data?.error || t.admin.data.loadError);
    } finally {
      setLoading(false);
    }
  };

  const filteredSets = useMemo(() => {
    if (!searchQuery) return sets;
    const query = searchQuery.toLowerCase();
    return sets.filter((set) => {
      if (set.setCode.toLowerCase().includes(query)) return true;
      if (set.type.toLowerCase().includes(query)) return true;
      for (const trans of Object.values(set.translations)) {
        if (trans.name.toLowerCase().includes(query)) return true;
      }
      return false;
    });
  }, [sets, searchQuery]);

  const filteredAbilities = useMemo(() => {
    if (!searchQuery) return abilities;
    const query = searchQuery.toLowerCase();
    return abilities.filter((ability) => {
      if (ability.keyEn.toLowerCase().includes(query)) return true;
      for (const name of Object.values(ability.translations)) {
        if (name.toLowerCase().includes(query)) return true;
      }
      return false;
    });
  }, [abilities, searchQuery]);

  const filteredSubtypes = useMemo(() => {
    if (!searchQuery) return subtypes;
    const query = searchQuery.toLowerCase();
    return subtypes.filter((subtype) => {
      if (subtype.keyEn.toLowerCase().includes(query)) return true;
      for (const name of Object.values(subtype.translations)) {
        if (name.toLowerCase().includes(query)) return true;
      }
      return false;
    });
  }, [subtypes, searchQuery]);

  const tabs = [
    { key: 'sets' as TabType, label: t.admin.data.tabSets, count: sets.length },
    { key: 'abilities' as TabType, label: t.admin.data.tabAbilities, count: abilities.length },
    { key: 'subtypes' as TabType, label: t.admin.data.tabSubtypes, count: subtypes.length },
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto">
              <svg
                className="animate-spin text-purple-500"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
            <h2 className="mt-4 text-xl text-gray-400">{t.admin.data.loading}</h2>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
          >
            {t.admin.common.retry}
          </button>
        </div>
      );
    }

    switch (activeTab) {
      case 'sets':
        return renderSetsTable();
      case 'abilities':
        return renderAbilitiesTable();
      case 'subtypes':
        return renderSubtypesTable();
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const renderSetsTable = () => {
    if (filteredSets.length === 0) {
      return (
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
          <p className="text-gray-400">{t.admin.data.noDataFound}</p>
        </div>
      );
    }

    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-750">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.setCode}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.type}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.releaseDate}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.prereleaseDate}
                </th>
                {LANGUAGES.map((lang) => (
                  <th
                    key={lang}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                  >
                    {LANGUAGE_LABELS[lang]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredSets.map((set) => (
                <tr key={set.id} className="hover:bg-gray-750 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-purple-400">
                    {set.setCode}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-300">
                    {set.type}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-300">
                    {formatDate(set.releaseDate) || (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-300">
                    {formatDate(set.prereleaseDate) || (
                      <span className="text-gray-500">-</span>
                    )}
                  </td>
                  {LANGUAGES.map((lang) => (
                    <td key={lang} className="px-4 py-3 text-sm text-gray-300">
                      {set.translations[lang]?.name || (
                        <span className="text-gray-500 italic">{t.admin.data.missing}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderAbilitiesTable = () => {
    if (filteredAbilities.length === 0) {
      return (
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
          <p className="text-gray-400">{t.admin.data.noDataFound}</p>
        </div>
      );
    }

    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-750">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.key}
                </th>
                {LANGUAGES.map((lang) => (
                  <th
                    key={lang}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                  >
                    {LANGUAGE_LABELS[lang]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredAbilities.map((ability) => (
                <tr key={ability.id} className="hover:bg-gray-750 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-purple-400">
                    {ability.keyEn}
                  </td>
                  {LANGUAGES.map((lang) => (
                    <td key={lang} className="px-4 py-3 text-sm text-gray-300">
                      {ability.translations[lang] || (
                        <span className="text-gray-500 italic">{t.admin.data.missing}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSubtypesTable = () => {
    if (filteredSubtypes.length === 0) {
      return (
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
          <p className="text-gray-400">{t.admin.data.noDataFound}</p>
        </div>
      );
    }

    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-750">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {t.admin.data.key}
                </th>
                {LANGUAGES.map((lang) => (
                  <th
                    key={lang}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                  >
                    {LANGUAGE_LABELS[lang]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredSubtypes.map((subtype) => (
                <tr key={subtype.id} className="hover:bg-gray-750 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-purple-400">
                    {subtype.keyEn}
                  </td>
                  {LANGUAGES.map((lang) => (
                    <td key={lang} className="px-4 py-3 text-sm text-gray-300">
                      {subtype.translations[lang] || (
                        <span className="text-gray-500 italic">{t.admin.data.missing}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.data.title}</h1>
              <p className="text-gray-400">{t.admin.data.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.data.backToDashboard}
            </Link>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchQuery('');
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-750 hover:text-white'
                }`}
              >
                {tab.label}
                <span className="ml-2 text-xs opacity-75">({tab.count})</span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-400 mb-2">
              {t.admin.data.search}
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.admin.data.searchPlaceholder}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Stats Summary */}
        {!loading && !error && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.data.showingOf
                .replace(
                  '{count}',
                  (activeTab === 'sets'
                    ? filteredSets.length
                    : activeTab === 'abilities'
                      ? filteredAbilities.length
                      : filteredSubtypes.length
                  ).toString()
                )
                .replace(
                  '{total}',
                  (activeTab === 'sets'
                    ? sets.length
                    : activeTab === 'abilities'
                      ? abilities.length
                      : subtypes.length
                  ).toString()
                )}
            </p>
          </div>
        )}

        {/* Content */}
        {renderContent()}
      </main>
      <Footer />
    </div>
  );
}
