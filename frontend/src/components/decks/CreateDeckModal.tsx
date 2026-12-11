import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '@/services/deckService.ts';
import { cardService } from '@/services/cardService.ts';
import { DeckFormat, DECK_ARCHETYPES, type DeckKind } from '@/types/deck.types.ts';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { LORCANA_COLORS } from '@/types/card.types.ts';
import { ColorIcon } from '../cards/ColorIcon';
import { CardMentionInput } from '../decks/CardMentionInput';
import { X, Layers, ListChecks } from 'lucide-react';
import {
  parseDeckFromJSON,
  parseDeckFromText,
  detectDeckFormat,
  generateDeckName,
  generateDeckNameFromSelection,
  type DeckImportData,
  type CardSearchResult,
  type ColorTranslations,
  type DeckJSONParseResult,
} from '@/utils/deckImport';

interface CreateDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (deckId: string) => void;
  /** Kind selected when the modal opens (e.g. LIST from "My lists") */
  initialKind?: DeckKind;
}

type TabType = 'create' | 'import';

export function CreateDeckModal({ isOpen, onClose, onSuccess, initialKind = 'DECK' }: CreateDeckModalProps) {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('create');

  // Create tab states
  const [kind, setKind] = useState<DeckKind>(initialKind);
  const isList = kind === 'LIST';
  // Follow the page context each time the modal opens
  useEffect(() => {
    if (isOpen) setKind(initialKind);
  }, [isOpen, initialKind]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedArchetypes, setSelectedArchetypes] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  const [sharedWithTeam, setSharedWithTeam] = useState(true);
  const [isNameManuallySet, setIsNameManuallySet] = useState(false);

  // Import tab states
  const [importMethod, setImportMethod] = useState<'json' | 'text'>('text');
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importDeckName, setImportDeckName] = useState('');
  const [importDescription, setImportDescription] = useState('');
  const [importSelectedArchetypes, setImportSelectedArchetypes] = useState<string[]>([]);
  const [importIsPublic, setImportIsPublic] = useState(false);
  const [importSharedWithTeam, setImportSharedWithTeam] = useState(true);
  const [importResults, setImportResults] = useState<CardSearchResult[] | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importedDeckData, setImportedDeckData] = useState<DeckImportData | null>(null);
  // Bulk import states
  const [bulkDecksToImport, setBulkDecksToImport] = useState<DeckImportData[] | null>(null);
  const [bulkImportResult, setBulkImportResult] = useState<{ success: number; failed: number; errors: { deckName: string; error: string }[] } | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      deckService.createDeck({
        name,
        description: description.trim() || undefined,
        format: DeckFormat.CORE, // Format par défaut, sera recalculé automatiquement
        colors: selectedColors,
        // Archetypes describe how a deck plays: lists have none
        archetypes: isList ? [] : selectedArchetypes,
        isPublic,
        sharedWithTeam,
        kind,
      }),
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      onClose();
      resetForm();
      if (onSuccess && deck.id) {
        onSuccess(deck.id);
      }
    },
    onError: (error: any) => {
      if (error?.response?.status === 429) {
        showToast(t.decks.dailyLimitReached, 'error');
      } else {
        showToast(error?.response?.data?.error || t.common.error, 'error');
      }
    },
  });

  const importMutation = useMutation({
    mutationFn: async (data: DeckImportData) => {
      // If format is not provided, calculate it from cards
      let format = data.format as DeckFormat | undefined;

      if (!format) {
        // Fetch all cards to calculate format
        const cardPromises = data.cards.map((c) => cardService.getCardById(c.cardId));
        const cardsData = await Promise.all(cardPromises);
        format = detectDeckFormat(cardsData) as DeckFormat;
      }

      const deck = await deckService.createDeck({
        name: data.name,
        description: data.description,
        format,
        colors: data.colors,
        archetypes: data.archetypes || [],
        isPublic: data.isPublic ?? false,
        sharedWithTeam: data.sharedWithTeam ?? true,
      });

      // Add cards to deck
      for (const card of data.cards) {
        await deckService.addCardToDeck(deck.id!, {
          cardId: card.cardId,
          quantity: card.quantity,
        });
      }

      return deck;
    },
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      onClose();
      resetForm();
      if (onSuccess && deck.id) {
        onSuccess(deck.id);
      }
    },
  });

  // Bulk import mutation - creates a single deck (called multiple times for bulk)
  const bulkCreateDeckMutation = useMutation({
    mutationFn: async (data: DeckImportData) => {
      const deck = await deckService.createDeck({
        name: data.name,
        description: data.description,
        format: (data.format as DeckFormat) || DeckFormat.INFINITY,
        colors: data.colors,
        archetypes: data.archetypes || [],
        isPublic: false,
        sharedWithTeam: false,
      });

      // Merge duplicate cards (same cardId + isSideboard) by summing quantities
      // This handles old JSON exports that didn't include isSideboard
      const cardMap = new Map<string, { cardId: string; quantity: number; isSideboard?: boolean }>();
      for (const card of data.cards) {
        const key = `${card.cardId}:${card.isSideboard ?? false}`;
        const existing = cardMap.get(key);
        if (existing) {
          existing.quantity += card.quantity;
        } else {
          cardMap.set(key, {
            cardId: card.cardId,
            quantity: card.quantity,
            isSideboard: card.isSideboard,
          });
        }
      }

      // Use batch endpoint to add all cards
      await deckService.addCardsToDeckBatch(deck.id!, Array.from(cardMap.values()));

      return deck;
    },
  });

  const resetForm = () => {
    setName('');
    setDescription('');
    setSelectedColors([]);
    setSelectedArchetypes([]);
    setIsPublic(false);
    setSharedWithTeam(true);
    setIsNameManuallySet(false);
    setActiveTab('create');
    setImportMethod('text');
    setImportText('');
    setImportFile(null);
    setImportDeckName('');
    setImportDescription('');
    setImportSelectedArchetypes([]);
    setImportIsPublic(false);
    setImportSharedWithTeam(true);
    setImportResults(null);
    setImportErrors([]);
    setImportedDeckData(null);
    setBulkDecksToImport(null);
    setBulkImportResult(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      createMutation.mutate();
    }
  };

  const toggleColor = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleArchetype = (archetype: string) => {
    setSelectedArchetypes((prev) =>
      prev.includes(archetype) ? prev.filter((a) => a !== archetype) : [...prev, archetype]
    );
  };

  const toggleImportArchetype = (archetype: string) => {
    setImportSelectedArchetypes((prev) =>
      prev.includes(archetype) ? prev.filter((a) => a !== archetype) : [...prev, archetype]
    );
  };

  // Auto-generate deck name when colors or archetypes change
  useEffect(() => {
    // Don't auto-generate if name was manually set
    if (isNameManuallySet) return;

    // Clear name if no colors selected
    if (selectedColors.length === 0) {
      setName('');
      return;
    }

    // Generate name
    generateDeckNameFromSelection(
      selectedColors,
      selectedArchetypes,
      t.color as ColorTranslations
    ).then(generatedName => {
      setName(generatedName);
    });
  }, [selectedColors, selectedArchetypes, isNameManuallySet, t.color]);

  // Reset import analysis when card list changes
  useEffect(() => {
    if (importedDeckData || importResults) {
      setImportedDeckData(null);
      setImportResults(null);
      setImportErrors([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [importText]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setName(newValue);
    // Mark as manually set if user types something
    if (newValue.trim()) {
      setIsNameManuallySet(true);
    }
  };

  const handleClearName = () => {
    setName('');
    setIsNameManuallySet(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/json') {
      setImportFile(file);
      setImportErrors([]);
      // Reset analysis states when file changes
      setBulkDecksToImport(null);
      setBulkImportResult(null);
      setImportedDeckData(null);
      setImportResults(null);
    } else {
      setImportErrors([t.decks.importInvalidFileType || 'Invalid file type. Please select a JSON file.']);
    }
  };

  const handleImportJSON = async () => {
    if (!importFile) {
      setImportErrors([t.decks.importNoFileSelected || 'Please select a JSON file.']);
      return;
    }

    setIsImporting(true);
    setImportErrors([]);
    setBulkImportResult(null);
    setBulkDecksToImport(null);

    try {
      const jsonContent = await importFile.text();

      // Parse JSON first to detect if it's an array (bulk) or single object
      const parsed = JSON.parse(jsonContent);

      if (Array.isArray(parsed)) {
        // Bulk import - array of decks (analyze only, don't import yet)
        if (parsed.length === 0) {
          setImportErrors([t.decks.importNoDecksInArray || 'No decks found in the JSON array.']);
          setIsImporting(false);
          return;
        }

        // Validate and resolve each deck
        const validDecks: DeckImportData[] = [];
        const validationErrors: { deckName: string; error: string }[] = [];
        const allSearchResults: CardSearchResult[] = [];
        const allResolutionErrors: string[] = [];

        for (const deck of parsed) {
          try {
            const result: DeckJSONParseResult = await parseDeckFromJSON(JSON.stringify(deck), language);
            validDecks.push(result.deckData);

            if (result.cardSearchResults) {
              allSearchResults.push(...result.cardSearchResults);
            }
            if (result.nameResolutionErrors.length > 0) {
              allResolutionErrors.push(...result.nameResolutionErrors.map(e => `${deck.name}: ${e}`));
            }
          } catch (error) {
            validationErrors.push({
              deckName: deck.name || 'Unknown',
              error: error instanceof Error ? error.message : (t.decks.importInvalidDeckFormat || 'Invalid deck format: missing required fields.'),
            });
          }
        }

        // Store valid decks for import confirmation
        if (validDecks.length > 0) {
          setBulkDecksToImport(validDecks);
        }

        // Show name resolution results if any
        if (allSearchResults.length > 0) {
          setImportResults(allSearchResults);
        }
        if (allResolutionErrors.length > 0) {
          setImportErrors(allResolutionErrors);
        }

        // Show validation errors if any
        if (validationErrors.length > 0) {
          setBulkImportResult({
            success: 0,
            failed: validationErrors.length,
            errors: validationErrors,
          });
        }
      } else {
        // Single deck import
        const result = await parseDeckFromJSON(jsonContent, language);

        if (result.cardSearchResults !== null) {
          // Name resolution was performed
          setImportResults(result.cardSearchResults);
          setImportErrors(result.nameResolutionErrors);

          if (result.deckData.cards.length > 0) {
            setImportedDeckData(result.deckData);
          }
        } else {
          // All cards had cardId, no resolution needed
          setImportedDeckData(result.deckData);
          setImportErrors([]);

          // Show success message
          setImportResults([
            {
              cardId: '',
              quantity: 0,
              name: t.decks.importSuccessMessage || `Deck "${result.deckData.name}" ready to import with ${result.deckData.cards.length} cards`,
              found: true,
            },
          ]);
        }
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        setImportErrors([t.decks.importInvalidJSON || 'Invalid JSON format.']);
      } else {
        setImportErrors([
          error instanceof Error ? error.message : (t.decks.importError || 'Failed to parse JSON'),
        ]);
      }
      setImportedDeckData(null);
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmBulkImport = async () => {
    if (!bulkDecksToImport || bulkDecksToImport.length === 0) return;

    setIsImporting(true);
    const result = { success: 0, failed: 0, errors: [] as { deckName: string; error: string }[] };

    // Import in reverse order so that the first deck in the JSON (oldest) gets the earliest createdAt
    for (const deckData of [...bulkDecksToImport].reverse()) {
      try {
        await bulkCreateDeckMutation.mutateAsync(deckData);
        result.success++;
      } catch (error: any) {
        result.failed++;

        // Check for rate limit error (429)
        let errorMessage = 'Failed to import deck.';
        if (error?.response?.status === 429) {
          errorMessage = t.decks.dailyLimitReached || 'Daily deck creation limit reached';
        } else if (error?.response?.data?.error) {
          errorMessage = error.response.data.error;
        } else if (error instanceof Error) {
          errorMessage = error.message;
        }

        result.errors.push({
          deckName: deckData.name || 'Unknown',
          error: errorMessage,
        });
      }
    }

    setBulkImportResult(result);
    setBulkDecksToImport(null);
    queryClient.invalidateQueries({ queryKey: ['decks'] });
    setIsImporting(false);
  };

  const handleImportText = async () => {
    if (!importText.trim()) {
      setImportErrors([t.decks.importNoTextProvided || 'Please paste card list.']);
      return;
    }

    setIsImporting(true);
    setImportErrors([]);
    setImportResults([]);

    try {
      const { cards, errors } = await parseDeckFromText(importText, language);
      setImportResults(cards);
      setImportErrors(errors);

      // Check if we have at least one card found
      const foundCards = cards.filter((c) => c.found);

      if (foundCards.length > 0) {
        // Use colors and format from search results - no additional requests needed
        const colorsSet = new Set<string>();
        let allCoreAllowed = true;
        for (const card of foundCards) {
          if (card.colors) {
            for (const color of card.colors) {
              colorsSet.add(color);
            }
          }
          if (card.coreAllowed === false) {
            allCoreAllowed = false;
          }
        }
        const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
        const colors = Array.from(colorsSet).sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
        const format = allCoreAllowed ? 'CORE' : 'INFINITY';

        // Generate deck name (async - includes current chapter number)
        const generatedName = importDeckName.trim() || await generateDeckName(foundCards, t.color as ColorTranslations);

        setImportedDeckData({
          name: generatedName,
          description: importDescription.trim() || undefined,
          format,
          colors,
          archetypes: importSelectedArchetypes,
          cards: foundCards.map((c) => ({ cardId: c.cardId, quantity: c.quantity })),
          isPublic: importIsPublic,
          sharedWithTeam: importSharedWithTeam,
        });
      } else if (cards.length > 0) {
        // No cards found at all
        setImportErrors([...errors, t.decks.importNoCardsFound || 'No cards were found. Please check the card names.']);
      }
    } catch (error) {
      setImportErrors([
        error instanceof Error ? error.message : (t.decks.importError || 'Failed to import deck'),
      ]);
    } finally {
      setIsImporting(false);
    }
  };

  const handleImport = () => {
    if (importMethod === 'json') {
      handleImportJSON();
    } else {
      handleImportText();
    }
  };

  const handleConfirmImport = () => {
    if (importedDeckData) {
      importMutation.mutate(importedDeckData);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-none md:rounded-lg p-4 md:p-8 w-full h-full md:h-auto md:max-w-2xl md:mx-4 md:max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">
            {activeTab === 'create' ? (isList ? t.decks.lists.createList : t.decks.createDeck) : t.decks.importDeck}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-3xl font-light transition-colors"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-gray-700">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'create'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.decks.createTab || 'Create'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`relative px-4 py-2 font-medium transition ${
              activeTab === 'import'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.decks.importTab || 'Import'}
            {activeTab !== 'import' && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
              </span>
            )}
          </button>
        </div>

        {/* Create Tab */}
        {activeTab === 'create' && (
          <>
            {/* Import hint */}
            <div
              className="mb-6 p-3 bg-purple-900/30 border border-purple-500/30 rounded-lg flex items-center gap-3 cursor-pointer hover:bg-purple-900/40 transition-colors"
              onClick={() => setActiveTab('import')}
            >
              <span className="text-purple-400 text-lg">💡</span>
              <p className="text-sm text-purple-200">
                {t.decks.importHint || 'Want to import an existing deck? Use the "Import" tab above!'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Deck or list */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.lists.typeLabel}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    { value: 'DECK', label: t.decks.lists.typeDeck, hint: t.decks.lists.typeDeckHint, Icon: Layers, active: 'bg-purple-600/20 border-purple-500 ring-1 ring-purple-500' },
                    { value: 'LIST', label: t.decks.lists.typeList, hint: t.decks.lists.typeListHint, Icon: ListChecks, active: 'bg-teal-600/20 border-teal-500 ring-1 ring-teal-500' },
                  ] as const).map(({ value, label, hint, Icon, active }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setKind(value)}
                      aria-pressed={kind === value}
                      className={`text-left p-3 rounded-lg border transition ${
                        kind === value ? active : 'bg-gray-700/50 border-gray-600 hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <Icon className="w-4 h-4" />
                        {label}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color and Archetype selection - side by side (moved to top) */}
              <div className={`grid grid-cols-1 gap-6 ${isList ? '' : 'md:grid-cols-2'}`}>
                {/* Color selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.selectColors}
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {LORCANA_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`flex items-center justify-center p-3 rounded-lg transition ${
                          selectedColors.includes(color)
                            ? 'bg-purple-600 ring-2 ring-purple-400'
                            : 'bg-gray-700 hover:bg-gray-600'
                        }`}
                      >
                        <ColorIcon color={color} size="lg" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Archetype selection (decks only) */}
                {!isList && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.selectArchetypes} <span className="text-gray-500">({t.common.optional})</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {DECK_ARCHETYPES.map((archetype) => (
                      <button
                        key={archetype}
                        type="button"
                        onClick={() => toggleArchetype(archetype)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                          selectedArchetypes.includes(archetype)
                            ? 'bg-amber-600 ring-2 ring-amber-400 text-white'
                            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        }`}
                      >
                        {archetype}
                      </button>
                    ))}
                  </div>
                </div>
                )}
              </div>

              {/* Deck name (with clear button) */}
              <div>
                <label htmlFor="deckName" className="block text-sm font-medium text-gray-300 mb-2">
                  {isList ? t.decks.lists.listName : t.decks.deckName}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="deckName"
                    value={name}
                    onChange={handleNameChange}
                    maxLength={60}
                    className={`w-full px-4 py-2 pr-10 bg-gray-700 text-white rounded-lg border focus:outline-none ${
                      name.length > 60
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-gray-600 focus:border-purple-500'
                    }`}
                    required
                  />
                  {name && (
                    <button
                      type="button"
                      onClick={handleClearName}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors"
                      aria-label="Clear name"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
                <div className="flex justify-between items-center mt-1">
                  <div className="text-xs text-gray-400">
                    {name.length}/60
                  </div>
                  {name.length > 60 && (
                    <div className="text-xs text-red-400">
                      {t.decks.deckNameTooLong}
                    </div>
                  )}
                </div>
              </div>

              {/* Deck description */}
              <div>
                <label
                  htmlFor="deckDescription"
                  className="block text-sm font-medium text-gray-300 mb-2"
                >
                  {t.decks.deckDescription} <span className="text-gray-500">({t.common.optional})</span>
                </label>
                <p className="text-xs text-gray-400 mb-2">
                  {t.decks.cardMentionHint}
                </p>
                <CardMentionInput
                  value={description}
                  onChange={setDescription}
                  placeholder={t.decks.deckDescriptionPlaceholder}
                  rows={5}
                  maxLength={1000}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
                />
                <div className="text-xs text-gray-400 mt-1 text-right">{description.length}/1000</div>
              </div>

              {/* Public deck checkbox */}
              <div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="isPublic"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800 cursor-pointer"
                  />
                  <label htmlFor="isPublic" className="text-sm font-medium text-gray-300 cursor-pointer">
                    {t.decks.makePublic}
                  </label>
                </div>
                <p className="text-xs text-gray-500 mt-1 ml-8">{t.decks.makePublicNote}</p>
              </div>

              {/* Share with team checkbox */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="sharedWithTeam"
                  checked={sharedWithTeam}
                  onChange={(e) => setSharedWithTeam(e.target.checked)}
                  className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800 cursor-pointer"
                />
                <div className="flex flex-col">
                  <label htmlFor="sharedWithTeam" className="text-sm font-medium text-gray-300 cursor-pointer">
                    {t.decks.sharedWithTeam}
                  </label>
                  <span className="text-xs text-gray-400">{t.decks.sharedWithTeamDescription}</span>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
                >
                  {t.common.close}
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || name.length > 60 || createMutation.isPending}
                  className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createMutation.isPending ? '...' : isList ? t.decks.lists.createList : t.decks.createDeck}
                </button>
              </div>
            </form>
          </>
        )}

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="space-y-6">
            {/* Import method selection */}
            <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setImportMethod('text');
                  setImportResults(null);
                  setImportErrors([]);
                }}
                className={`flex-1 px-4 py-2 rounded-md font-medium transition ${
                  importMethod === 'text'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {t.decks.importText || 'Card List'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMethod('json');
                  setImportResults(null);
                  setImportErrors([]);
                }}
                className={`flex-1 px-4 py-2 rounded-md font-medium transition ${
                  importMethod === 'json'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {t.decks.importJSON || 'JSON File'}
              </button>
            </div>

            {/* JSON Import */}
            {importMethod === 'json' && (
              <div className="space-y-4">
                {/* Info message about bulk import */}
                <div className="p-3 bg-blue-900/30 border border-blue-500/50 rounded-lg">
                  <p className="text-sm text-blue-300">
                    {t.decks.bulkImportInfo || 'Import multiple decks at once from a JSON file exported from LorcaHub.'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.importSelectFile || 'Select JSON file'}
                  </label>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer hover:file:bg-purple-700"
                  />
                </div>

                {/* Bulk decks ready to import */}
                {bulkDecksToImport && bulkDecksToImport.length > 0 && !bulkImportResult && (
                  <div className="p-4 bg-green-900/30 border border-green-500/50 rounded-lg">
                    <div className="flex items-center gap-2 text-green-400">
                      <span>✓</span>
                      <span className="font-medium">
                        {bulkDecksToImport.length} {t.decks.decksReadyToImport || 'deck(s) ready to import'}
                      </span>
                    </div>
                    <div className="mt-2 max-h-32 overflow-y-auto">
                      {bulkDecksToImport.map((deck, index) => (
                        <p key={index} className="text-sm text-green-300">
                          • {deck.name} ({deck.cards.length} {t.decks.cards || 'cards'})
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bulk import results */}
                {bulkImportResult && (
                  <div className="p-4 bg-gray-700 rounded-lg">
                    <h3 className="text-lg font-semibold text-white mb-3">
                      {t.decks.importResults || 'Import Results'}
                    </h3>
                    <div className="space-y-2">
                      {bulkImportResult.success > 0 && (
                        <p className="text-green-400">
                          ✓ {bulkImportResult.success} {t.decks.decksImportedSuccessfully || 'deck(s) imported successfully'}
                        </p>
                      )}
                      {bulkImportResult.failed > 0 && (
                        <p className="text-red-400">
                          ✗ {bulkImportResult.failed} {t.decks.decksFailedToImport || 'deck(s) failed to import'}
                        </p>
                      )}
                    </div>

                    {/* Errors */}
                    {bulkImportResult.errors.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-semibold text-red-400 mb-2">
                          {t.decks.importErrors || 'Errors'}:
                        </h4>
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                          {bulkImportResult.errors.map((err, index) => (
                            <p key={index} className="text-sm text-red-300">
                              {err.deckName && `"${err.deckName}": `}{err.error}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Text Import */}
            {importMethod === 'text' && (
              <div className="space-y-4">
                {/* Deck name (optional) */}
                <div>
                  <label htmlFor="importDeckName" className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.deckName} <span className="text-gray-500">({t.common.optional})</span>
                  </label>
                  <input
                    type="text"
                    id="importDeckName"
                    value={importDeckName}
                    onChange={(e) => setImportDeckName(e.target.value)}
                    placeholder={t.decks.importDeckNamePlaceholder || 'Leave empty for default name'}
                    maxLength={60}
                    className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border focus:outline-none ${
                      importDeckName.length > 60
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-gray-600 focus:border-purple-500'
                    }`}
                  />
                  <div className="flex justify-between items-center mt-1">
                    <div className="text-xs text-gray-400">
                      {importDeckName.length}/60
                    </div>
                    {importDeckName.length > 60 && (
                      <div className="text-xs text-red-400">
                        {t.decks.deckNameTooLong}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card list */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.importPasteCardList || 'Paste card list'}
                  </label>
                  <div className="mb-2 p-2 bg-blue-900/30 border border-blue-500/50 rounded text-sm text-blue-300">
                    {t.decks.importTextFormat ||
                      'Format: "2 Mickey Mouse - Brave Little Tailor" (one card per line). Works with any language!'}
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={
                      t.decks.importTextPlaceholder ||
                      '2 Mickey Mouse - Brave Little Tailor\n4 Smash\n3 Elsa - Snow Queen'
                    }
                    rows={8}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none font-mono text-sm"
                  />
                </div>

                {/* Archetype selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.decks.selectArchetypes} <span className="text-gray-500">({t.common.optional})</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {DECK_ARCHETYPES.map((archetype) => (
                      <button
                        key={archetype}
                        type="button"
                        onClick={() => toggleImportArchetype(archetype)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                          importSelectedArchetypes.includes(archetype)
                            ? 'bg-amber-600 ring-2 ring-amber-400 text-white'
                            : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        }`}
                      >
                        {archetype}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label
                    htmlFor="importDescription"
                    className="block text-sm font-medium text-gray-300 mb-2"
                  >
                    {t.decks.deckDescription} <span className="text-gray-500">({t.common.optional})</span>
                  </label>
                  <p className="text-xs text-gray-400 mb-2">
                    {t.decks.cardMentionHint}
                  </p>
                  <CardMentionInput
                    value={importDescription}
                    onChange={setImportDescription}
                    placeholder={t.decks.deckDescriptionPlaceholder}
                    rows={3}
                    maxLength={1000}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
                  />
                  <div className="text-xs text-gray-400 mt-1 text-right">{importDescription.length}/1000</div>
                </div>

                {/* Public deck checkbox */}
                <div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="importIsPublic"
                      checked={importIsPublic}
                      onChange={(e) => setImportIsPublic(e.target.checked)}
                      className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800 cursor-pointer"
                    />
                    <label htmlFor="importIsPublic" className="text-sm font-medium text-gray-300 cursor-pointer">
                      {t.decks.makePublic}
                    </label>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 ml-8">{t.decks.makePublicNote}</p>
                </div>

                {/* Share with team checkbox */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="importSharedWithTeam"
                    checked={importSharedWithTeam}
                    onChange={(e) => setImportSharedWithTeam(e.target.checked)}
                    className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800 cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <label htmlFor="importSharedWithTeam" className="text-sm font-medium text-gray-300 cursor-pointer">
                      {t.decks.sharedWithTeam}
                    </label>
                    <span className="text-xs text-gray-400">{t.decks.sharedWithTeamDescription}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Import Results */}
            {importResults && importResults.length > 0 && (() => {
              const notFoundCards = importResults.filter(r => !r.found);
              const allFound = notFoundCards.length === 0;

              if (allFound) {
                // All cards found - show success message
                return (
                  <div className="p-4 bg-green-900/30 border border-green-500/50 rounded-lg">
                    <div className="flex items-center gap-2 text-green-400">
                      <span>✓</span>
                      <span className="font-medium">
                        {t.decks.importAllCardsFound || `All ${importResults.length} cards found!`}
                      </span>
                    </div>
                  </div>
                );
              } else {
                // Some cards not found - show only errors
                return (
                  <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
                    <h3 className="text-lg font-semibold text-red-400 mb-2">
                      {t.decks.importCardsNotFound || 'Cards not found'}
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {notFoundCards.map((result, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 text-sm text-red-400"
                        >
                          <span>✗</span>
                          <span>
                            {result.quantity > 0 && `${result.quantity}x `}
                            {result.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
            })()}

            {/* Format Errors (not card-not-found errors, those are shown above) */}
            {importErrors.length > 0 && (() => {
              const formatErrors = importErrors.filter(e => !e.includes('not found'));
              if (formatErrors.length === 0) return null;
              return (
                <div className="p-4 bg-yellow-900/30 border border-yellow-500/50 rounded-lg">
                  <h3 className="text-lg font-semibold text-yellow-400 mb-2">
                    {t.decks.importFormatErrors || 'Format errors'}
                  </h3>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {formatErrors.map((error, index) => (
                      <p key={index} className="text-sm text-yellow-300">
                        {error}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Buttons */}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  if (bulkImportResult && bulkImportResult.success > 0) {
                    // After successful bulk import, reset and close
                    resetForm();
                    onClose();
                  } else {
                    onClose();
                  }
                }}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              >
                {t.common.close}
              </button>
              {/* State 1: Bulk import completed - show only close button */}
              {bulkImportResult && bulkImportResult.success > 0 ? null : (
                <>
                  {/* State 2: Bulk decks ready to import */}
                  {bulkDecksToImport && bulkDecksToImport.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleConfirmBulkImport}
                      disabled={isImporting}
                      className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isImporting
                        ? t.decks.importing || 'Importing...'
                        : `${t.decks.importConfirmBulk || 'Import decks'} (${bulkDecksToImport.length})`}
                    </button>
                  ) : (
                    <>
                      {/* State 3: Single deck ready to import */}
                      {importedDeckData ? (
                        <button
                          type="button"
                          onClick={handleConfirmImport}
                          disabled={importMutation.isPending}
                          className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {importMutation.isPending
                            ? t.decks.importing || 'Importing...'
                            : t.decks.importConfirm || 'Create Deck'}
                        </button>
                      ) : (
                        /* State 4: No analysis done yet */
                        <button
                          type="button"
                          onClick={handleImport}
                          disabled={isImporting || (importMethod === 'json' ? !importFile : !importText.trim())}
                          className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isImporting
                            ? t.decks.importing || 'Importing...'
                            : t.decks.importAnalyze || 'Analyze'}
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
