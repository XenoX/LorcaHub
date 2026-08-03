import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  getAdminCardById,
  updateAdminCardMarket,
  updateAdminCard,
  uploadAdminCardImage,
  deleteAdminCard,
  getRefDataAbilities,
  getRefDataSubtypes,
  getRefDataArtists,
  getRefDataStories,
  type AdminCardDetail,
  type AdminCardTranslation,
  type CreateCardData,
  type CreateCardTranslation,
  type AdminAbility,
  type AdminSubtype,
} from '../../services/adminService';
import { setService, type Set } from '../../services/setService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons, ColorIcon } from '../../components/cards/ColorIcon';
import { useAuth } from '../../contexts/AuthContext';
import { AutocompleteTagInput } from '../../components/common/AutocompleteTagInput';
import { AutocompleteInput } from '../../components/common/AutocompleteInput';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
};
const COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const CARD_TYPES = ['CHARACTER', 'ACTION', 'ITEM', 'LOCATION'] as const;
const RARITIES = ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'ENCHANTED', 'SPECIAL'] as const;

// Mirror of buildCardIdentifier in backend/src/services/admin/AdminCardService.ts.
// Used to detect whether the stored identifier was auto-derived (so we can resync
// it when number/variant/setCode change) or admin-customized (leave alone).
function buildCardIdentifier(number: number, setCode: string, language: string, variant?: string | null): string {
  const lang = language.toUpperCase();
  if (variant) {
    return `${number}/${variant.toUpperCase()} ${lang} ${setCode}`;
  }
  return `${number} ${lang} ${setCode}`;
}

export function AdminCardDetailPage() {
  const { t, language: uiLang } = useLanguage();
  const { isModerator } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [card, setCard] = useState<AdminCardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');
  const [viewCardMarketUrl, setViewCardMarketUrl] = useState('');
  const [viewCardMarketProductId, setViewCardMarketProductId] = useState('');
  const [isSavingCardMarket, setIsSavingCardMarket] = useState(false);
  const [cardMarketSaveMessage, setCardMarketSaveMessage] = useState<string | null>(null);

  // Edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [sets, setSets] = useState<Set[]>([]);

  // Edit form fields
  const [editSetCode, setEditSetCode] = useState('');
  const [editNumber, setEditNumber] = useState(1);
  const [editVariant, setEditVariant] = useState('');
  const [editType, setEditType] = useState('CHARACTER');
  const [editCost, setEditCost] = useState(0);
  const [editInkwell, setEditInkwell] = useState(false);
  const [editCoreAllowed, setEditCoreAllowed] = useState(true);
  const [editHasNonFoil, setEditHasNonFoil] = useState(true);
  const [editHasFoil, setEditHasFoil] = useState(false);
  const [editCardMarketUrl, setEditCardMarketUrlField] = useState('');
  const [editCardMarketProductId, setEditCardMarketProductIdField] = useState('');
  const [editColors, setEditColors] = useState<string[]>([]);
  const [editRarity, setEditRarity] = useState('COMMON');
  const [editStrength, setEditStrength] = useState('');
  const [editWillpower, setEditWillpower] = useState('');
  const [editLore, setEditLore] = useState('');
  const [editMoveCost, setEditMoveCost] = useState('');
  const [editArtists, setEditArtists] = useState<string[]>([]);
  const [editTranslations, setEditTranslations] = useState<Record<string, CreateCardTranslation & { imageFile?: File | null }>>({});
  // Per-language flag: true when the cardIdentifier was auto-derived from
  // number/variant/setCode (so it should follow edits to those fields).
  // Flipped to false as soon as the admin types in the input manually.
  const [autoCardIdentifier, setAutoCardIdentifier] = useState<Record<string, boolean>>({});

  // Refdata for autocomplete
  const [allAbilities, setAllAbilities] = useState<AdminAbility[]>([]);
  const [allSubtypes, setAllSubtypes] = useState<AdminSubtype[]>([]);
  const [allArtists, setAllArtists] = useState<string[]>([]);
  const [allStories, setAllStories] = useState<Record<string, string[]>>({});

  // Delete dialog
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [replacementCardId, setReplacementCardId] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Image upload
  const [uploadingLang, setUploadingLang] = useState<string | null>(null);

  useEffect(() => {
    if (id) loadCardDetails(id);
  }, [id]);

  useEffect(() => {
    if (isEditing) {
      loadSets();
      loadRefData();
    }
  }, [isEditing, uiLang]);

  // Resync auto-derived cardIdentifiers when number/variant/setCode change in edit mode.
  // A translation flagged as auto in autoCardIdentifier follows the new values;
  // one the admin has typed manually (flagged false) is left as-is.
  useEffect(() => {
    if (!isEditing || !card?.isCustom) return;
    setEditTranslations(prev => {
      let changed = false;
      const next: typeof prev = { ...prev };
      for (const lang of Object.keys(prev)) {
        if (!autoCardIdentifier[lang]) continue;
        const newIdentifier = buildCardIdentifier(editNumber, editSetCode, lang, editVariant || null);
        if (prev[lang].cardIdentifier !== newIdentifier) {
          next[lang] = { ...prev[lang], cardIdentifier: newIdentifier };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [editNumber, editVariant, editSetCode, isEditing, card?.isCustom, autoCardIdentifier]);

  const loadSets = async () => {
    try {
      const data = await setService.getAllSets(uiLang);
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

  const loadCardDetails = async (cardId: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminCardById(cardId);
      setCard(data);
      setViewCardMarketUrl(data.cardMarketUrl || '');
      setViewCardMarketProductId(data.cardMarketProductId?.toString() || '');
    } catch (err: any) {
      console.error('Error loading card details:', err);
      setError(err.response?.data?.error || t.admin.cards.loadError);
    } finally {
      setLoading(false);
    }
  };

  const enterEditMode = () => {
    if (!card) return;
    setEditSetCode(card.setCode);
    setEditNumber(card.number);
    setEditVariant(card.variant || '');
    setEditType(card.type);
    setEditCost(card.cost);
    setEditInkwell(card.inkwell);
    setEditCoreAllowed(card.coreAllowed);
    setEditHasNonFoil(card.hasNonFoil);
    setEditHasFoil(card.hasFoil);
    setEditCardMarketUrlField(card.cardMarketUrl || '');
    setEditCardMarketProductIdField(card.cardMarketProductId?.toString() || '');
    setEditColors([...card.colors]);
    setEditRarity(card.rarity);
    setEditStrength(card.strength?.toString() || '');
    setEditWillpower(card.willpower?.toString() || '');
    setEditLore(card.lore?.toString() || '');
    setEditMoveCost(card.moveCost?.toString() || '');
    setEditArtists([...card.artists]);

    const trans: Record<string, CreateCardTranslation & { imageFile?: File | null }> = {};
    const autoMap: Record<string, boolean> = {};
    for (const [lang, t] of Object.entries(card.translations)) {
      trans[lang] = {
        name: t.name,
        version: t.version,
        text: t.text,
        flavorText: t.flavorText,
        story: t.story,
        cardIdentifier: t.cardIdentifier,
        subtypes: [...t.subtypes],
        keywordAbilities: [...t.keywordAbilities],
        abilities: [...t.abilities],
        imageFile: null,
      };
      // Mark as auto-derived when the saved identifier matches what
      // buildCardIdentifier would produce from the saved number/variant/setCode.
      const derived = buildCardIdentifier(card.number, card.setCode, lang, card.variant);
      autoMap[lang] = t.cardIdentifier === derived;
    }
    if (!trans.en) {
      trans.en = { name: '', version: '', text: '', flavorText: '', story: '', subtypes: [], keywordAbilities: [], abilities: [], imageFile: null };
      autoMap.en = true;
    }
    setEditTranslations(trans);
    setAutoCardIdentifier(autoMap);
    setIsEditing(true);
    setEditError(null);
    setEditSuccess(null);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditError(null);
    setEditSuccess(null);
  };

  const handleSave = async () => {
    if (!id || !card) return;
    setSaving(true);
    setEditError(null);
    setEditSuccess(null);

    try {
      const translations: Record<string, CreateCardTranslation> = {};
      for (const [lang, trans] of Object.entries(editTranslations)) {
        if (!trans.name && lang !== 'en') continue;
        translations[lang] = {
          name: trans.name,
          version: trans.version || null,
          text: trans.text || '',
          flavorText: trans.flavorText || null,
          story: trans.story || null,
          cardIdentifier: trans.cardIdentifier || (editNumber && editSetCode
            ? editVariant
              ? `${editNumber}/${editVariant.toUpperCase()} ${lang.toUpperCase()} ${editSetCode}`
              : `${editNumber} ${lang.toUpperCase()} ${editSetCode}`
            : null),
          subtypes: trans.subtypes || [],
          keywordAbilities: trans.keywordAbilities || [],
          abilities: trans.abilities || [],
        };
      }

      const data: CreateCardData = {
        setCode: editSetCode,
        number: editNumber,
        variant: editVariant || null,
        type: editType,
        cost: editCost,
        inkwell: editInkwell,
        coreAllowed: editCoreAllowed,
        hasNonFoil: editHasNonFoil,
        hasFoil: editHasFoil,
        cardMarketUrl: editCardMarketUrl || null,
        cardMarketProductId: editCardMarketProductId ? parseInt(editCardMarketProductId) : null,
        colors: editColors,
        rarity: editRarity,
        strength: editStrength ? parseInt(editStrength) : null,
        willpower: editWillpower ? parseInt(editWillpower) : null,
        lore: editLore ? parseInt(editLore) : null,
        moveCost: editMoveCost ? parseInt(editMoveCost) : null,
        artists: editArtists,
        translations,
      };

      await updateAdminCard(id, data);

      // Upload changed images
      for (const [lang, trans] of Object.entries(editTranslations)) {
        if (trans.imageFile) {
          await uploadAdminCardImage(id, lang, trans.imageFile);
        }
      }

      setEditSuccess(t.admin.cards.updateSuccess);
      setIsEditing(false);
      await loadCardDetails(id);
    } catch (err: any) {
      setEditError(err.response?.data?.error || 'Failed to update card');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAdminCard(id, replacementCardId.trim() || undefined);
      navigate('/admin/cards');
    } catch (err: any) {
      if (err.response?.data?.code === 'CARD_STILL_REFERENCED') {
        const { collections, decks, tournamentDecks } = err.response.data.references;
        setDeleteError(
          t.admin.cards.deleteBlockedReferenced
            .replace('{collections}', String(collections))
            .replace('{decks}', String(decks))
            .replace('{tournamentDecks}', String(tournamentDecks))
        );
      } else {
        setEditError(err.response?.data?.error || 'Failed to delete card');
        setShowDeleteConfirm(false);
      }
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteConfirm = () => {
    setShowDeleteConfirm(false);
    setReplacementCardId('');
    setDeleteError(null);
  };

  const handleImageUpload = async (lang: string, file: File) => {
    if (!id) return;
    setUploadingLang(lang);
    try {
      await uploadAdminCardImage(id, lang, file);
      await loadCardDetails(id);
    } catch (err: any) {
      setEditError(err.response?.data?.error || 'Failed to upload image');
    } finally {
      setUploadingLang(null);
    }
  };

  const updateEditTranslation = (lang: string, field: string, value: any) => {
    setEditTranslations(prev => ({
      ...prev,
      [lang]: { ...(prev[lang] || { name: '', text: '' }), [field]: value },
    }));
  };

  const getRarityBadge = (rarity: string) => {
    const rarityMap: Record<string, string> = {
      'Common': 'bg-gray-500/20 text-gray-400 border-gray-500/50',
      'Uncommon': 'bg-zinc-500/20 text-zinc-400 border-zinc-500/50',
      'Rare': 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      'Super Rare': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      'Legendary': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
      'Enchanted': 'bg-pink-500/20 text-pink-400 border-pink-500/50',
      'Special': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
    };

    return (
      <span
        className={`px-3 py-1 text-sm font-medium rounded border ${
          rarityMap[rarity] || 'bg-gray-500/20 text-gray-400 border-gray-500/50'
        }`}
      >
        {rarity}
      </span>
    );
  };

  const renderTranslationContent = (translation: AdminCardTranslation | undefined) => {
    if (!translation) {
      return (
        <div className="text-gray-400 text-center py-8">
          {t.admin.cards.noTranslation}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldName}</label>
            <p className="text-white">{translation.name || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldVersion}</label>
            <p className="text-white">{translation.version || '-'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFullName}</label>
            <p className="text-white">{translation.fullName || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Card Identifier</label>
            <p className="text-white font-mono">{translation.cardIdentifier || '-'}</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldText}</label>
          <p className="text-white whitespace-pre-wrap">{translation.text || '-'}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFlavorText}</label>
          <p className="text-gray-300 italic">{translation.flavorText || '-'}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldStory}</label>
          <p className="text-white">{translation.story || '-'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSubtypes}</label>
            <div className="flex flex-wrap gap-1">
              {translation.subtypes && translation.subtypes.length > 0 ? (
                translation.subtypes.map((subtype, index) => (
                  <span key={index} className="px-2 py-0.5 text-xs font-medium rounded bg-gray-700 text-gray-300">{subtype}</span>
                ))
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldKeywordAbilities}</label>
            <div className="flex flex-wrap gap-1">
              {translation.keywordAbilities && translation.keywordAbilities.length > 0 ? (
                translation.keywordAbilities.map((ability, index) => (
                  <span key={index} className="px-2 py-0.5 text-xs font-medium rounded bg-purple-500/20 text-purple-400">{ability}</span>
                ))
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldAbilities}</label>
          {translation.abilities && translation.abilities.length > 0 ? (
            <ul className="list-disc list-inside space-y-1 text-white">
              {translation.abilities.map((ability, index) => (
                <li key={index}>{ability}</li>
              ))}
            </ul>
          ) : (
            <span className="text-gray-400">-</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldImageUrl}</label>
          <p className="text-blue-400 text-sm break-all">
            <a href={translation.imageUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {translation.imageUrl}
            </a>
          </p>
        </div>

        {/* Image upload for custom cards (in view mode) */}
        {card?.isCustom && (
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.uploadImage}</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(selectedLanguage, file);
              }}
              disabled={uploadingLang === selectedLanguage}
              className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 disabled:opacity-50"
            />
            {uploadingLang === selectedLanguage && (
              <p className="mt-1 text-sm text-yellow-400">{t.admin.cards.uploading}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderEditTranslation = () => {
    const trans = editTranslations[selectedLanguage];
    if (!trans) {
      return (
        <div className="text-center py-8">
          <p className="text-gray-400 mb-4">{t.admin.cards.optional}</p>
          <button
            type="button"
            onClick={() => {
              setEditTranslations(prev => ({
                ...prev,
                [selectedLanguage]: { name: '', version: '', text: '', flavorText: '', story: '', subtypes: [], keywordAbilities: [], abilities: [], imageFile: null },
              }));
            }}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            + {LANGUAGE_NAMES[selectedLanguage]}
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {selectedLanguage !== 'en' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditTranslations(prev => {
                  const next = { ...prev };
                  delete next[selectedLanguage];
                  return next;
                });
                setSelectedLanguage('en');
              }}
              className="text-sm text-red-400 hover:text-red-300"
            >
              {t.admin.cards.deleteCard} {LANGUAGE_NAMES[selectedLanguage]}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldName} *</label>
            <input
              type="text"
              value={trans.name || ''}
              onChange={(e) => updateEditTranslation(selectedLanguage, 'name', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldVersion}</label>
            <input
              type="text"
              value={trans.version || ''}
              onChange={(e) => updateEditTranslation(selectedLanguage, 'version', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Auto-computed fullName and cardIdentifier preview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFullName}</label>
            <p className="text-gray-300 px-3 py-2 bg-gray-750 rounded-lg border border-gray-600 text-sm">
              {trans.version
                ? `${trans.name || ''} - ${trans.version}`
                : trans.name || '-'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Card Identifier</label>
            {card?.isCustom ? (
              <input
                type="text"
                value={trans.cardIdentifier || ''}
                onChange={(e) => {
                  updateEditTranslation(selectedLanguage, 'cardIdentifier', e.target.value);
                  // Admin typed manually: stop auto-resyncing this language's identifier.
                  setAutoCardIdentifier(prev => ({ ...prev, [selectedLanguage]: false }));
                }}
                placeholder={editNumber && editSetCode
                  ? editVariant
                    ? `${editNumber}/${editVariant.toUpperCase()} ${selectedLanguage.toUpperCase()} ${editSetCode}`
                    : `${editNumber} ${selectedLanguage.toUpperCase()} ${editSetCode}`
                  : ''}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white font-mono focus:outline-none focus:border-purple-500"
              />
            ) : (
              <p className="text-gray-300 px-3 py-2 bg-gray-750 rounded-lg border border-gray-600 text-sm font-mono">
                {editNumber && editSetCode
                  ? editVariant
                    ? `${editNumber}/${editVariant.toUpperCase()} ${selectedLanguage.toUpperCase()} ${editSetCode}`
                    : `${editNumber} ${selectedLanguage.toUpperCase()} ${editSetCode}`
                  : '-'}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldText}</label>
          <textarea
            value={trans.text || ''}
            onChange={(e) => updateEditTranslation(selectedLanguage, 'text', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFlavorText}</label>
          <textarea
            value={trans.flavorText || ''}
            onChange={(e) => updateEditTranslation(selectedLanguage, 'flavorText', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldStory}</label>
          <AutocompleteInput
            value={trans.story || ''}
            onChange={(v) => updateEditTranslation(selectedLanguage, 'story', v)}
            suggestions={allStories[selectedLanguage] || allStories['en'] || []}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSubtypes}</label>
            <AutocompleteTagInput
              values={trans.subtypes || []}
              onChange={(v) => updateEditTranslation(selectedLanguage, 'subtypes', v)}
              suggestions={getSubtypeSuggestions(selectedLanguage)}
              placeholder="Hero, Princess..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldKeywordAbilities}</label>
            <AutocompleteTagInput
              values={trans.keywordAbilities || []}
              onChange={(v) => updateEditTranslation(selectedLanguage, 'keywordAbilities', v)}
              suggestions={getAbilitySuggestions(selectedLanguage)}
              placeholder="Rush, Challenger..."
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldAbilities}</label>
          <textarea
            value={(trans.abilities || []).join('\n')}
            onChange={(e) => updateEditTranslation(selectedLanguage, 'abilities', e.target.value.split('\n').filter(Boolean))}
            rows={3}
            placeholder="One ability per line"
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-y"
          />
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.uploadImage}</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              updateEditTranslation(selectedLanguage, 'imageFile', file);
            }}
            className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700"
          />
          {trans.imageFile && (
            <p className="mt-1 text-sm text-green-400">{trans.imageFile.name}</p>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto">
                <svg className="animate-spin text-purple-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.cards.loading}</h2>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error || t.admin.cards.cardNotFound}</p>
            <Link to="/admin/cards" className="mt-4 inline-block px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors">
              {t.admin.cards.backToCards}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const currentTranslation = card.translations[selectedLanguage];
  const enTranslation = card.translations['en'];
  const showStats = isEditing ? (editType === 'CHARACTER' || editType === 'LOCATION') : (card.strength !== null || card.willpower !== null || card.lore !== null);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-white">{t.admin.cards.cardDetails}</h1>
            {card.isCustom && (
              <span className="px-2 py-1 text-xs font-semibold rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
                {t.admin.cards.customBadge}
              </span>
            )}
          </div>
          <div className="flex gap-3">
            {card.isCustom && !isEditing && (
              <button
                onClick={enterEditMode}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white transition-colors"
              >
                {t.admin.cards.editCard}
              </button>
            )}
            {card.isCustom && isModerator && !isEditing && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
              >
                {t.admin.cards.deleteCard}
              </button>
            )}
            {isEditing && (
              <>
                <button
                  onClick={cancelEdit}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
                >
                  {t.admin.cards.cancel}
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white disabled:opacity-50 transition-colors"
                >
                  {saving ? t.admin.cards.saving : t.admin.cards.save}
                </button>
              </>
            )}
            <Link
              to="/admin/cards"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.cards.backToCards}
            </Link>
          </div>
        </div>

        {/* Not editable notice for imported cards */}
        {!card.isCustom && (
          <div className="mb-6 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-yellow-400 text-sm">{t.admin.cards.importedCardNotice}</p>
          </div>
        )}

        {/* Edit messages */}
        {editError && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{editError}</p>
          </div>
        )}
        {editSuccess && (
          <div className="mb-6 bg-green-500/10 border border-green-500/50 rounded-lg p-4">
            <p className="text-green-400">{editSuccess}</p>
          </div>
        )}

        {/* Delete confirmation dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-white mb-2">{t.admin.cards.deleteConfirm}</h3>
              <p className="text-gray-400 mb-4">{t.admin.cards.deleteConfirmMessageWithReplacement}</p>

              <label className="block text-sm font-medium text-gray-400 mb-2">
                {t.admin.cards.pickReplacementLabel}
              </label>
              <input
                type="text"
                value={replacementCardId}
                onChange={(e) => setReplacementCardId(e.target.value)}
                placeholder={t.admin.cards.pickReplacementSearchPlaceholder}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />

              {deleteError && (
                <div className="mt-4 bg-red-500/10 border border-red-500/50 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{deleteError}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={closeDeleteConfirm}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
                >
                  {t.admin.cards.cancel}
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white disabled:opacity-50 transition-colors"
                >
                  {deleting ? '...' : t.admin.cards.deleteCard}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card Image */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <img
                src={currentTranslation?.imageUrl || enTranslation?.imageUrl || card.imageUrl}
                alt={enTranslation?.name || 'Card'}
                className="w-full rounded-lg shadow-lg"
              />
              {card.imageFoilUrl && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.foilImage}</label>
                  <img src={card.imageFoilUrl} alt={`${enTranslation?.name || 'Card'} (Foil)`} className="w-full rounded-lg shadow-lg" />
                </div>
              )}
            </div>
          </div>

          {/* Card Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">{t.admin.cards.basicInfo}</h2>

              {isEditing ? (
                /* Edit Mode */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formSetCode} *</label>
                      <select
                        value={editSetCode}
                        onChange={(e) => setEditSetCode(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                      >
                        {sets.map((s) => (
                          <option key={s.setCode} value={s.setCode}>[{s.setCode}] {s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formNumber} *</label>
                      <input type="number" min={1} value={editNumber} onChange={(e) => setEditNumber(parseInt(e.target.value) || 1)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.formVariant}</label>
                      <input type="text" value={editVariant} onChange={(e) => setEditVariant(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldType} *</label>
                      <select value={editType} onChange={(e) => setEditType(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500">
                        {CARD_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCost} *</label>
                      <input type="number" min={0} value={editCost} onChange={(e) => setEditCost(parseInt(e.target.value) || 0)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldRarity} *</label>
                      <select value={editRarity} onChange={(e) => setEditRarity(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500">
                        {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Colors */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.formColors} *</label>
                    <div className="flex flex-wrap gap-2">
                      {COLORS.map((color) => {
                        const isSelected = editColors.includes(color);
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setEditColors(prev => prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color])}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                              isSelected ? 'ring-2 ring-purple-500 bg-gray-700 border-purple-500/50' : 'bg-gray-700 border-gray-600 opacity-50 hover:opacity-100'
                            }`}
                          >
                            <ColorIcon color={color} size="sm" />
                            <span className="text-sm text-white">{color}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Checkboxes */}
                  <div className="flex flex-wrap gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={editInkwell} onChange={(e) => setEditInkwell(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                      <span className="text-sm font-medium text-gray-400">{t.admin.cards.formInkwell}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={editCoreAllowed} onChange={(e) => setEditCoreAllowed(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                      <span className="text-sm font-medium text-gray-400">{t.admin.cards.formCoreAllowed}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={editHasNonFoil} onChange={(e) => setEditHasNonFoil(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                      <span className="text-sm font-medium text-gray-400">{t.admin.cards.nonFoil}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={editHasFoil} onChange={(e) => setEditHasFoil(e.target.checked)} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500" />
                      <span className="text-sm font-medium text-gray-400">{t.admin.cards.foil}</span>
                    </label>
                  </div>

                  {/* Stats */}
                  {showStats && (
                    <div className="pt-4 border-t border-gray-700">
                      <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.stats}</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {editType === 'CHARACTER' && (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldStrength}</label>
                              <input type="number" min={0} value={editStrength} onChange={(e) => setEditStrength(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldWillpower}</label>
                              <input type="number" min={0} value={editWillpower} onChange={(e) => setEditWillpower(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldLore}</label>
                              <input type="number" min={0} value={editLore} onChange={(e) => setEditLore(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                          </>
                        )}
                        {editType === 'LOCATION' && (
                          <>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldWillpower}</label>
                              <input type="number" min={0} value={editWillpower} onChange={(e) => setEditWillpower(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldLore}</label>
                              <input type="number" min={0} value={editLore} onChange={(e) => setEditLore(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldMoveCost}</label>
                              <input type="number" min={0} value={editMoveCost} onChange={(e) => setEditMoveCost(e.target.value)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500" />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Artists */}
                  <div className="pt-4 border-t border-gray-700">
                    <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.fieldArtists}</label>
                    <AutocompleteTagInput
                      values={editArtists}
                      onChange={setEditArtists}
                      suggestions={allArtists}
                      placeholder={t.admin.cards.addArtist}
                    />
                  </div>

                  {/* CardMarket */}
                  <div className="pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.cardMarket}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketId}</label>
                        <input type="number" value={editCardMarketProductId} onChange={(e) => setEditCardMarketProductIdField(e.target.value)} placeholder="-" className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white font-mono text-sm focus:outline-none focus:border-purple-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketUrl}</label>
                        <input type="url" value={editCardMarketUrl} onChange={(e) => setEditCardMarketUrlField(e.target.value)} placeholder="https://www.cardmarket.com/..." className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* View Mode */
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldId}</label>
                      <p className="text-white font-mono text-xs break-all">{card.id}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldGlobalId}</label>
                      <p className="text-white">{card.globalId}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSetCode}</label>
                      <p className="text-white">{card.setCode}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSetNumber}</label>
                      <p className="text-white">{card.setNumber}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldSetType}</label>
                      <p className="text-white">{card.setType}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldNumber}</label>
                      <p className="text-white">{card.number}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldVariant}</label>
                      <p className="text-white">{card.variant || '-'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldType}</label>
                      <p className="text-white">{card.type}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldRarity}</label>
                      {getRarityBadge(card.rarity)}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCost}</label>
                      <p className="text-white">{card.cost}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldColors}</label>
                      <ColorIcons colors={card.colors} size="sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldInkwell}</label>
                      <p className={card.inkwell ? 'text-green-400' : 'text-gray-400'}>
                        {card.inkwell ? t.admin.cards.yes : t.admin.cards.no}
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  {(card.strength !== null || card.willpower !== null || card.lore !== null) && (
                    <div className="mt-4 pt-4 border-t border-gray-700">
                      <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.stats}</h3>
                      <div className="flex gap-6">
                        {card.strength !== null && (
                          <div>
                            <label className="block text-sm font-medium text-gray-400">{t.admin.cards.fieldStrength}</label>
                            <p className="text-2xl font-bold text-red-400">{card.strength}</p>
                          </div>
                        )}
                        {card.willpower !== null && (
                          <div>
                            <label className="block text-sm font-medium text-gray-400">{t.admin.cards.fieldWillpower}</label>
                            <p className="text-2xl font-bold text-blue-400">{card.willpower}</p>
                          </div>
                        )}
                        {card.lore !== null && (
                          <div>
                            <label className="block text-sm font-medium text-gray-400">{t.admin.cards.fieldLore}</label>
                            <p className="text-2xl font-bold text-amber-400">{card.lore}</p>
                          </div>
                        )}
                        {card.moveCost !== null && (
                          <div>
                            <label className="block text-sm font-medium text-gray-400">{t.admin.cards.fieldMoveCost}</label>
                            <p className="text-2xl font-bold text-purple-400">{card.moveCost}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Foil/Non-Foil */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.availability}</h3>
                    <div className="flex gap-4">
                      <span className={`px-3 py-1 text-sm font-medium rounded border ${card.hasNonFoil ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-500/20 text-gray-400 border-gray-500/50'}`}>
                        {t.admin.cards.nonFoil}
                      </span>
                      <span className={`px-3 py-1 text-sm font-medium rounded border ${card.hasFoil ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' : 'bg-gray-500/20 text-gray-400 border-gray-500/50'}`}>
                        {t.admin.cards.foil}
                      </span>
                    </div>
                  </div>

                  {/* Legality */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.legality}</h3>
                    <div className="flex gap-4">
                      <div>
                        <span className={`px-3 py-1 text-sm font-medium rounded border ${card.coreAllowed ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-red-500/20 text-red-400 border-red-500/50'}`}>CORE</span>
                        {card.coreBannedSince && <p className="text-xs text-red-400 mt-1">{t.admin.cards.bannedSince}: {new Date(card.coreBannedSince).toLocaleDateString()}</p>}
                      </div>
                      <div>
                        <span className={`px-3 py-1 text-sm font-medium rounded border ${card.infinityAllowed ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-red-500/20 text-red-400 border-red-500/50'}`}>INFINITY</span>
                        {card.infinityBannedSince && <p className="text-xs text-red-400 mt-1">{t.admin.cards.bannedSince}: {new Date(card.infinityBannedSince).toLocaleDateString()}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Artists */}
                  {card.artists && card.artists.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-700">
                      <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.artists}</h3>
                      <div className="flex flex-wrap gap-2">
                        {card.artists.map((artist, index) => (
                          <span key={index} className="px-3 py-1 text-sm font-medium rounded bg-gray-700 text-gray-300">{artist}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CardMarket */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.cardMarket}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketId}</label>
                        <input type="number" value={viewCardMarketProductId} onChange={(e) => setViewCardMarketProductId(e.target.value)} placeholder="-" className="w-full bg-gray-700 text-white font-mono text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketUrl}</label>
                        <input type="url" value={viewCardMarketUrl} onChange={(e) => setViewCardMarketUrl(e.target.value)} placeholder="https://www.cardmarket.com/en/Lorcana/Products/Singles/..." className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none" />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <button
                        onClick={async () => {
                          if (!id) return;
                          setIsSavingCardMarket(true);
                          setCardMarketSaveMessage(null);
                          try {
                            const result = await updateAdminCardMarket(id, {
                              cardMarketUrl: viewCardMarketUrl || null,
                              cardMarketProductId: viewCardMarketProductId ? parseInt(viewCardMarketProductId, 10) : null,
                            });
                            setCard((prev) => prev ? { ...prev, cardMarketUrl: result.cardMarketUrl, cardMarketProductId: result.cardMarketProductId } : prev);
                            setViewCardMarketUrl(result.cardMarketUrl || '');
                            setViewCardMarketProductId(result.cardMarketProductId?.toString() || '');
                            setCardMarketSaveMessage('Saved');
                          } catch (err: any) {
                            setCardMarketSaveMessage(err.response?.data?.error || 'Error');
                          } finally {
                            setIsSavingCardMarket(false);
                          }
                        }}
                        disabled={isSavingCardMarket}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg disabled:opacity-50"
                      >
                        {isSavingCardMarket ? 'Saving...' : 'Save'}
                      </button>
                      {cardMarketSaveMessage && (
                        <span className={`text-sm ${cardMarketSaveMessage === 'Saved' ? 'text-green-400' : 'text-red-400'}`}>
                          {cardMarketSaveMessage}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* URLs */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.urls}</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldImageUrl}</label>
                        <a href={card.imageUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline text-sm break-all">{card.imageUrl}</a>
                      </div>
                      {card.imageFoilUrl && (
                        <div>
                          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldImageFoilUrl}</label>
                          <a href={card.imageFoilUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline text-sm break-all">{card.imageFoilUrl}</a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.timestamps}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCreatedAt}</label>
                        <p className="text-white">{new Date(card.createdAt).toLocaleString()}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldUpdatedAt}</label>
                        <p className="text-white">{new Date(card.updatedAt).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Translations */}
            <div className="bg-gray-800 rounded-lg border border-gray-700">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-semibold text-white">{t.admin.cards.translations}</h2>
              </div>

              {/* Language Tabs */}
              <div className="flex border-b border-gray-700">
                {LANGUAGES.map((lang) => {
                  const hasTranslation = isEditing ? !!editTranslations[lang] : !!card.translations[lang];
                  return (
                    <button
                      key={lang}
                      onClick={() => {
                        if (isEditing && !editTranslations[lang]) {
                          setEditTranslations(prev => ({
                            ...prev,
                            [lang]: { name: '', version: '', text: '', flavorText: '', story: '', subtypes: [], keywordAbilities: [], abilities: [], imageFile: null },
                          }));
                        }
                        setSelectedLanguage(lang);
                      }}
                      className={`px-6 py-3 text-sm font-medium transition-colors ${
                        selectedLanguage === lang
                          ? 'text-purple-400 border-b-2 border-purple-400 bg-gray-750'
                          : hasTranslation
                            ? 'text-gray-300 hover:text-white hover:bg-gray-750'
                            : 'text-gray-500 hover:text-gray-400'
                      }`}
                    >
                      {LANGUAGE_NAMES[lang]}
                      {!hasTranslation && ' (-)'}
                    </button>
                  );
                })}
              </div>

              {/* Translation Content */}
              <div className="p-6">
                {isEditing ? renderEditTranslation() : renderTranslationContent(currentTranslation)}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
