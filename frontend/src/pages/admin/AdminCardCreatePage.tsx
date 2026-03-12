import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  createAdminCard,
  uploadAdminCardImage,
  getRefDataAbilities,
  getRefDataSubtypes,
  getRefDataArtists,
  getRefDataStories,
  type CreateCardData,
  type CreateCardTranslation,
  type AdminAbility,
  type AdminSubtype,
} from '../../services/adminService';
import { setService, type Set } from '../../services/setService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcon } from '../../components/cards/ColorIcon';
import { AutocompleteTagInput } from '../../components/common/AutocompleteTagInput';
import { AutocompleteInput } from '../../components/common/AutocompleteInput';

const COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const CARD_TYPES = ['CHARACTER', 'ACTION', 'ITEM', 'LOCATION'] as const;
const RARITIES = ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'ENCHANTED', 'SPECIAL'] as const;
const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
};

interface TranslationForm extends CreateCardTranslation {
  imageFile?: File | null;
}

function emptyTranslation(): TranslationForm {
  return {
    name: '',
    version: '',
    text: '',
    flavorText: '',
    story: '',
    subtypes: [],
    keywordAbilities: [],
    abilities: [],
    imageFile: null,
  };
}

export function AdminCardCreatePage() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const [sets, setSets] = useState<Set[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState('en');

  // Refdata for autocomplete
  const [allAbilities, setAllAbilities] = useState<AdminAbility[]>([]);
  const [allSubtypes, setAllSubtypes] = useState<AdminSubtype[]>([]);
  const [allArtists, setAllArtists] = useState<string[]>([]);
  const [allStories, setAllStories] = useState<Record<string, string[]>>({});

  // Card fields
  const [setCode, setSetCode] = useState('');
  const [number, setNumber] = useState(1);
  const [variant, setVariant] = useState('');
  const [cardType, setCardType] = useState<string>('CHARACTER');
  const [cost, setCost] = useState(0);
  const [inkwell, setInkwell] = useState(false);
  const [coreAllowed, setCoreAllowed] = useState(true);
  const [hasNonFoil, setHasNonFoil] = useState(true);
  const [hasFoil, setHasFoil] = useState(false);
  const [cardMarketUrl, setCardMarketUrl] = useState('');
  const [cardMarketProductId, setCardMarketProductId] = useState('');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [rarity, setRarity] = useState<string>('COMMON');
  const [strength, setStrength] = useState('');
  const [willpower, setWillpower] = useState('');
  const [lore, setLore] = useState('');
  const [moveCost, setMoveCost] = useState('');
  const [artists, setArtists] = useState<string[]>([]);

  // Translations per language
  const [translations, setTranslations] = useState<Record<string, TranslationForm>>({
    en: emptyTranslation(),
  });

  useEffect(() => {
    loadSets();
    loadRefData();
  }, [language]);

  const loadSets = async () => {
    try {
      const data = await setService.getAllSets(language);
      data.sort((a, b) => b.number - a.number);
      setSets(data);
    } catch (err) {
      console.error('Error loading sets:', err);
    }
  };

  const loadRefData = async () => {
    try {
      const [abilities, subtypes, artistsList] = await Promise.all([
        getRefDataAbilities(),
        getRefDataSubtypes(),
        getRefDataArtists(),
      ]);
      setAllAbilities(abilities);
      setAllSubtypes(subtypes);
      setAllArtists(artistsList);

      // Load stories for all languages
      const storiesMap: Record<string, string[]> = {};
      for (const lang of LANGUAGES) {
        storiesMap[lang] = await getRefDataStories(lang);
      }
      setAllStories(storiesMap);
    } catch (err) {
      console.error('Error loading refdata:', err);
    }
  };

  const getAbilitySuggestions = (lang: string): string[] => {
    return allAbilities
      .map((a) => a.translations[lang] || a.translations['en'])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  };

  const getSubtypeSuggestions = (lang: string): string[] => {
    return allSubtypes
      .map((s) => s.translations[lang] || s.translations['en'])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  };

  const handleColorToggle = (color: string) => {
    setSelectedColors(prev =>
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    );
  };

  const updateTranslation = (lang: string, field: keyof TranslationForm, value: any) => {
    setTranslations(prev => ({
      ...prev,
      [lang]: { ...(prev[lang] || emptyTranslation()), [field]: value },
    }));
  };

  const enableLanguage = (lang: string) => {
    if (!translations[lang]) {
      setTranslations(prev => ({ ...prev, [lang]: emptyTranslation() }));
    }
  };

  const disableLanguage = (lang: string) => {
    if (lang === 'en') return;
    setTranslations(prev => {
      const next = { ...prev };
      delete next[lang];
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!setCode) {
      setError(t.admin.cards.formSetCode + ' is required');
      return;
    }
    if (selectedColors.length === 0) {
      setError(t.admin.cards.formColors + ' is required');
      return;
    }
    if (!translations.en?.name) {
      setError(t.admin.cards.atLeastEnglish);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const cardTranslations: Record<string, CreateCardTranslation> = {};
      for (const [lang, trans] of Object.entries(translations)) {
        if (!trans.name && lang !== 'en') continue;
        cardTranslations[lang] = {
          name: trans.name,
          version: trans.version || null,
          text: trans.text || '',
          flavorText: trans.flavorText || null,
          story: trans.story || null,
          subtypes: trans.subtypes || [],
          keywordAbilities: trans.keywordAbilities || [],
          abilities: trans.abilities || [],
        };
      }

      const data: CreateCardData = {
        setCode,
        number,
        variant: variant || null,
        type: cardType,
        cost,
        inkwell,
        coreAllowed,
        hasNonFoil,
        hasFoil,
        cardMarketUrl: cardMarketUrl || null,
        cardMarketProductId: cardMarketProductId ? parseInt(cardMarketProductId) : null,
        colors: selectedColors,
        rarity,
        strength: strength ? parseInt(strength) : null,
        willpower: willpower ? parseInt(willpower) : null,
        lore: lore ? parseInt(lore) : null,
        moveCost: moveCost ? parseInt(moveCost) : null,
        artists,
        translations: cardTranslations,
      };

      const created = await createAdminCard(data);

      for (const [lang, trans] of Object.entries(translations)) {
        if (trans.imageFile) {
          await uploadAdminCardImage(created.id, lang, trans.imageFile);
        }
      }

      navigate(`/admin/cards/${created.id}`);
    } catch (err: any) {
      console.error('Error creating card:', err);
      setError(err.response?.data?.error || 'Failed to create card');
    } finally {
      setSaving(false);
    }
  };

  const showStats = cardType === 'CHARACTER' || cardType === 'LOCATION';

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">{t.admin.cards.createCard}</h1>
          <Link
            to="/admin/cards"
            className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.cards.backToCards}
          </Link>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        <div className="space-y-6">
          {/* Card Info */}
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-white mb-4">{t.admin.cards.basicInfo}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formSetCode} *</label>
                <select
                  value={setCode}
                  onChange={(e) => setSetCode(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">{t.admin.cards.allSets}</option>
                  {sets.map((s) => (
                    <option key={s.setCode} value={s.setCode}>
                      [{s.setCode}] {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formNumber} *</label>
                <input type="number" min={1} value={number} onChange={(e) => setNumber(parseInt(e.target.value) || 1)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formVariant} ({t.admin.cards.optional})</label>
                <input type="text" value={variant} onChange={(e) => setVariant(e.target.value)} placeholder="p1, c1..." className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldType} *</label>
                <select value={cardType} onChange={(e) => setCardType(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500">
                  {CARD_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCost} *</label>
                <input type="number" min={0} value={cost} onChange={(e) => setCost(parseInt(e.target.value) || 0)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldRarity} *</label>
                <select value={rarity} onChange={(e) => setRarity(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500">
                  {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            {/* Colors */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.formColors} *</label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => {
                  const isSelected = selectedColors.includes(color);
                  return (
                    <button key={color} type="button" onClick={() => handleColorToggle(color)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${isSelected ? 'ring-2 ring-purple-500 bg-gray-700 border-purple-500/50' : 'bg-gray-700 border-gray-600 opacity-50 hover:opacity-100'}`}>
                      <ColorIcon color={color} size="sm" />
                      <span className="text-sm text-white">{color}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Checkboxes */}
            <div className="mt-4 flex flex-wrap gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={inkwell} onChange={(e) => setInkwell(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                <span className="text-sm font-medium text-gray-400">{t.admin.cards.formInkwell}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={coreAllowed} onChange={(e) => setCoreAllowed(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                <span className="text-sm font-medium text-gray-400">{t.admin.cards.formCoreAllowed}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={hasNonFoil} onChange={(e) => setHasNonFoil(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                <span className="text-sm font-medium text-gray-400">{t.admin.cards.nonFoil}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={hasFoil} onChange={(e) => setHasFoil(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                <span className="text-sm font-medium text-gray-400">{t.admin.cards.foil}</span>
              </label>
            </div>

            {/* Stats (conditional) */}
            {showStats && (
              <div className="mt-4 pt-4 border-t border-gray-700">
                <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.stats}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {cardType === 'CHARACTER' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldStrength}</label>
                        <input type="number" min={0} value={strength} onChange={(e) => setStrength(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldWillpower}</label>
                        <input type="number" min={0} value={willpower} onChange={(e) => setWillpower(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldLore}</label>
                        <input type="number" min={0} value={lore} onChange={(e) => setLore(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                    </>
                  )}
                  {cardType === 'LOCATION' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldWillpower}</label>
                        <input type="number" min={0} value={willpower} onChange={(e) => setWillpower(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldLore}</label>
                        <input type="number" min={0} value={lore} onChange={(e) => setLore(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldMoveCost}</label>
                        <input type="number" min={0} value={moveCost} onChange={(e) => setMoveCost(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Artists */}
            <div className="mt-4 pt-4 border-t border-gray-700">
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.fieldArtists}</label>
              <AutocompleteTagInput
                values={artists}
                onChange={setArtists}
                suggestions={allArtists}
                placeholder={t.admin.cards.addArtist}
              />
            </div>

            {/* CardMarket */}
            <div className="mt-4 pt-4 border-t border-gray-700">
              <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.cardMarket}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketId}</label>
                  <input type="number" value={cardMarketProductId} onChange={(e) => setCardMarketProductId(e.target.value)} placeholder="-" className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white font-mono text-sm focus:outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketUrl}</label>
                  <input type="url" value={cardMarketUrl} onChange={(e) => setCardMarketUrl(e.target.value)} placeholder="https://www.cardmarket.com/..." className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Translations */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-semibold text-white">{t.admin.cards.translations}</h2>
              <p className="text-sm text-gray-400 mt-1">{t.admin.cards.atLeastEnglish}</p>
            </div>

            {/* Language Tabs */}
            <div className="flex border-b border-gray-700">
              {LANGUAGES.map((lang) => {
                const isEnabled = !!translations[lang];
                const isRequired = lang === 'en';
                return (
                  <button key={lang} onClick={() => { if (!isEnabled) enableLanguage(lang); setSelectedLang(lang); }}
                    className={`px-6 py-3 text-sm font-medium transition-colors ${selectedLang === lang ? 'text-purple-400 border-b-2 border-purple-400 bg-gray-750' : isEnabled ? 'text-gray-300 hover:text-white hover:bg-gray-750' : 'text-gray-500 hover:text-gray-400'}`}>
                    {LANGUAGE_NAMES[lang]}
                    {isRequired && ' *'}
                    {!isEnabled && !isRequired && ' (+)'}
                  </button>
                );
              })}
            </div>

            {/* Translation Form */}
            <div className="p-6">
              {!translations[selectedLang] ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 mb-4">{t.admin.cards.optional}</p>
                  <button type="button" onClick={() => enableLanguage(selectedLang)} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors">
                    + {LANGUAGE_NAMES[selectedLang]}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedLang !== 'en' && (
                    <div className="flex justify-end">
                      <button type="button" onClick={() => { disableLanguage(selectedLang); setSelectedLang('en'); }} className="text-sm text-red-400 hover:text-red-300">
                        {t.admin.cards.deleteCard} {LANGUAGE_NAMES[selectedLang]}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldName} *</label>
                      <input type="text" value={translations[selectedLang]?.name || ''} onChange={(e) => updateTranslation(selectedLang, 'name', e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldVersion}</label>
                      <input type="text" value={translations[selectedLang]?.version || ''} onChange={(e) => updateTranslation(selectedLang, 'version', e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                    </div>
                  </div>

                  {/* Auto-computed fullName preview */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFullName}</label>
                      <p className="text-gray-300 px-3 py-2 bg-gray-750 rounded-lg border border-gray-600 text-sm">
                        {translations[selectedLang]?.version
                          ? `${translations[selectedLang]?.name || ''} - ${translations[selectedLang]?.version}`
                          : translations[selectedLang]?.name || '-'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">Card Identifier</label>
                      <p className="text-gray-300 px-3 py-2 bg-gray-750 rounded-lg border border-gray-600 text-sm font-mono">
                        {number && setCode
                          ? variant
                            ? `${number}/${variant.toUpperCase()} ${selectedLang.toUpperCase()} ${setCode}`
                            : `${number} ${selectedLang.toUpperCase()} ${setCode}`
                          : '-'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldText}</label>
                    <textarea value={translations[selectedLang]?.text || ''} onChange={(e) => updateTranslation(selectedLang, 'text', e.target.value)} rows={3} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFlavorText}</label>
                    <textarea value={translations[selectedLang]?.flavorText || ''} onChange={(e) => updateTranslation(selectedLang, 'flavorText', e.target.value)} rows={2} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldStory}</label>
                    <AutocompleteInput
                      value={translations[selectedLang]?.story || ''}
                      onChange={(v) => updateTranslation(selectedLang, 'story', v)}
                      suggestions={allStories[selectedLang] || allStories['en'] || []}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSubtypes}</label>
                      <AutocompleteTagInput
                        values={translations[selectedLang]?.subtypes || []}
                        onChange={(v) => updateTranslation(selectedLang, 'subtypes', v)}
                        suggestions={getSubtypeSuggestions(selectedLang)}
                        placeholder="Hero, Princess..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldKeywordAbilities}</label>
                      <AutocompleteTagInput
                        values={translations[selectedLang]?.keywordAbilities || []}
                        onChange={(v) => updateTranslation(selectedLang, 'keywordAbilities', v)}
                        suggestions={getAbilitySuggestions(selectedLang)}
                        placeholder="Rush, Challenger..."
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldAbilities}</label>
                    <textarea
                      value={(translations[selectedLang]?.abilities || []).join('\n')}
                      onChange={(e) => updateTranslation(selectedLang, 'abilities', e.target.value.split('\n').filter(Boolean))}
                      rows={3}
                      placeholder="One ability per line"
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-y"
                    />
                  </div>

                  {/* Image Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.uploadImage}</label>
                    <input type="file" accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => { const file = e.target.files?.[0] || null; updateTranslation(selectedLang, 'imageFile', file); }}
                      className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700"
                    />
                    {translations[selectedLang]?.imageFile && (
                      <p className="mt-1 text-sm text-green-400">{translations[selectedLang].imageFile!.name}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <Link to="/admin/cards" className="px-6 py-3 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors">
              {t.admin.cards.cancel}
            </Link>
            <button onClick={handleSubmit} disabled={saving} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-medium disabled:opacity-50 transition-colors">
              {saving ? t.admin.cards.saving : t.admin.cards.createCard}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
