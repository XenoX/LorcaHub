import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getAdminCardById, updateAdminCardMarket, type AdminCardDetail, type AdminCardTranslation } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons } from '../../components/cards/ColorIcon';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  fr: 'Fran\u00e7ais',
  de: 'Deutsch',
  it: 'Italiano',
};

export function AdminCardDetailPage() {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const [card, setCard] = useState<AdminCardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');
  const [editCardMarketUrl, setEditCardMarketUrl] = useState('');
  const [editCardMarketProductId, setEditCardMarketProductId] = useState('');
  const [isSavingCardMarket, setIsSavingCardMarket] = useState(false);
  const [cardMarketSaveMessage, setCardMarketSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadCardDetails(id);
    }
  }, [id]);

  const loadCardDetails = async (cardId: string) => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAdminCardById(cardId);
      setCard(data);
      setEditCardMarketUrl(data.cardMarketUrl || '');
      setEditCardMarketProductId(data.cardMarketProductId?.toString() || '');
    } catch (err: any) {
      console.error('Error loading card details:', err);
      setError(err.response?.data?.error || t.admin.cards.loadError);
    } finally {
      setLoading(false);
    }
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

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldFullName}</label>
          <p className="text-white">{translation.fullName || '-'}</p>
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
                  <span
                    key={index}
                    className="px-2 py-0.5 text-xs font-medium rounded bg-gray-700 text-gray-300"
                  >
                    {subtype}
                  </span>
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
                  <span
                    key={index}
                    className="px-2 py-0.5 text-xs font-medium rounded bg-purple-500/20 text-purple-400"
                  >
                    {ability}
                  </span>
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
            <Link
              to="/admin/cards"
              className="mt-4 inline-block px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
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

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white">{t.admin.cards.cardDetails}</h1>
          <Link
            to="/admin/cards"
            className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
          >
            {t.admin.cards.backToCards}
          </Link>
        </div>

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
                  <img
                    src={card.imageFoilUrl}
                    alt={`${enTranslation?.name || 'Card'} (Foil)`}
                    className="w-full rounded-lg shadow-lg"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Card Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">{t.admin.cards.basicInfo}</h2>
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
                  <span
                    className={`px-3 py-1 text-sm font-medium rounded border ${
                      card.hasNonFoil ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-500/20 text-gray-400 border-gray-500/50'
                    }`}
                  >
                    {t.admin.cards.nonFoil}
                  </span>
                  <span
                    className={`px-3 py-1 text-sm font-medium rounded border ${
                      card.hasFoil ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' : 'bg-gray-500/20 text-gray-400 border-gray-500/50'
                    }`}
                  >
                    {t.admin.cards.foil}
                  </span>
                </div>
              </div>

              {/* Legality */}
              <div className="mt-4 pt-4 border-t border-gray-700">
                <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.legality}</h3>
                <div className="flex gap-4">
                  <div>
                    <span
                      className={`px-3 py-1 text-sm font-medium rounded border ${
                        card.coreAllowed ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-red-500/20 text-red-400 border-red-500/50'
                      }`}
                    >
                      CORE
                    </span>
                    {card.coreBannedSince && (
                      <p className="text-xs text-red-400 mt-1">
                        {t.admin.cards.bannedSince}: {new Date(card.coreBannedSince).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div>
                    <span
                      className={`px-3 py-1 text-sm font-medium rounded border ${
                        card.infinityAllowed ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-red-500/20 text-red-400 border-red-500/50'
                      }`}
                    >
                      INFINITY
                    </span>
                    {card.infinityBannedSince && (
                      <p className="text-xs text-red-400 mt-1">
                        {t.admin.cards.bannedSince}: {new Date(card.infinityBannedSince).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Artists */}
              {card.artists && card.artists.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <h3 className="text-lg font-medium text-white mb-3">{t.admin.cards.artists}</h3>
                  <div className="flex flex-wrap gap-2">
                    {card.artists.map((artist, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm font-medium rounded bg-gray-700 text-gray-300"
                      >
                        {artist}
                      </span>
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
                    <input
                      type="number"
                      value={editCardMarketProductId}
                      onChange={(e) => setEditCardMarketProductId(e.target.value)}
                      placeholder="-"
                      className="w-full bg-gray-700 text-white font-mono text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldCardMarketUrl}</label>
                    <input
                      type="url"
                      value={editCardMarketUrl}
                      onChange={(e) => setEditCardMarketUrl(e.target.value)}
                      placeholder="https://www.cardmarket.com/en/Lorcana/Products/Singles/..."
                      className="w-full bg-gray-700 text-white text-sm rounded-lg px-3 py-2 border border-gray-600 focus:border-purple-500 focus:outline-none"
                    />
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
                          cardMarketUrl: editCardMarketUrl || null,
                          cardMarketProductId: editCardMarketProductId ? parseInt(editCardMarketProductId, 10) : null,
                        });
                        setCard((prev) => prev ? { ...prev, cardMarketUrl: result.cardMarketUrl, cardMarketProductId: result.cardMarketProductId } : prev);
                        setEditCardMarketUrl(result.cardMarketUrl || '');
                        setEditCardMarketProductId(result.cardMarketProductId?.toString() || '');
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
                    <a
                      href={card.imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:underline text-sm break-all"
                    >
                      {card.imageUrl}
                    </a>
                  </div>
                  {card.imageFoilUrl && (
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldImageFoilUrl}</label>
                      <a
                        href={card.imageFoilUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline text-sm break-all"
                      >
                        {card.imageFoilUrl}
                      </a>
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
                    <p className="text-white">
                      {new Date(card.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.cards.fieldUpdatedAt}</label>
                    <p className="text-white">
                      {new Date(card.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Translations */}
            <div className="bg-gray-800 rounded-lg border border-gray-700">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-semibold text-white">{t.admin.cards.translations}</h2>
              </div>

              {/* Language Tabs */}
              <div className="flex border-b border-gray-700">
                {LANGUAGES.map((lang) => {
                  const hasTranslation = !!card.translations[lang];
                  return (
                    <button
                      key={lang}
                      onClick={() => setSelectedLanguage(lang)}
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
                {renderTranslationContent(currentTranslation)}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
