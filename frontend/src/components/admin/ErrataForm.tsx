import { AutocompleteTagInput } from '../common/AutocompleteTagInput';
import { useLanguage } from '../../i18n/LanguageContext';
import { ERRATA_TEXT_TYPES, type ErrataTextType } from '../../types/errata.types';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

export interface ErrataFormState {
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl: string;
  notes: string;
  cardIds: string[];
}

export function emptyErrataForm(defaultLanguage = 'en'): ErrataFormState {
  return {
    language: defaultLanguage,
    textType: 'EFFECT',
    originalText: '',
    correctedText: '',
    isOfficial: true,
    gameplayImpact: false,
    sourceUrl: '',
    notes: '',
    cardIds: [],
  };
}

interface ErrataFormProps {
  value: ErrataFormState;
  onChange: (patch: Partial<ErrataFormState>) => void;
}

export function ErrataForm({ value, onChange }: ErrataFormProps) {
  const { t } = useLanguage();

  const getTextTypeLabel = (type: ErrataTextType): string => t.errata.textType[type];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldLanguage} *</label>
          <select
            value={value.language}
            onChange={(e) => onChange({ language: e.target.value })}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldTextType} *</label>
          <select
            value={value.textType}
            onChange={(e) => onChange({ textType: e.target.value as ErrataTextType })}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            {ERRATA_TEXT_TYPES.map((type) => (
              <option key={type} value={type}>
                {getTextTypeLabel(type)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldOriginalText} *</label>
        <textarea
          value={value.originalText}
          onChange={(e) => onChange({ originalText: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldCorrectedText} *</label>
        <textarea
          value={value.correctedText}
          onChange={(e) => onChange({ correctedText: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y"
        />
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={value.isOfficial}
            onChange={(e) => onChange({ isOfficial: e.target.checked })}
            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500"
          />
          <span className="text-sm font-medium text-gray-400">{t.admin.errata.fieldIsOfficial}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={value.gameplayImpact}
            onChange={(e) => onChange({ gameplayImpact: e.target.checked })}
            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-purple-500 focus:ring-purple-500"
          />
          <span className="text-sm font-medium text-gray-400">{t.admin.errata.fieldGameplayImpact}</span>
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldSourceUrl}</label>
        <input
          type="url"
          value={value.sourceUrl}
          onChange={(e) => onChange({ sourceUrl: e.target.value })}
          placeholder="https://..."
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldNotes}</label>
        <textarea
          value={value.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
          rows={2}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-y"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{t.admin.errata.fieldCardIds} *</label>
        <AutocompleteTagInput
          values={value.cardIds}
          onChange={(cardIds) => onChange({ cardIds })}
          suggestions={[]}
          placeholder={t.admin.errata.cardIdsHelp}
        />
        <p className="mt-1 text-xs text-gray-500">{t.admin.errata.cardIdsHelp}</p>
      </div>
    </div>
  );
}
