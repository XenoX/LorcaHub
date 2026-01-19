import { useState } from 'react';
import { Dices, Hand, Crown, User, Loader2, CheckCircle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TossResult } from '../../types/duel.types';

interface TossPanelProps {
  isHost: boolean;
  myPlayerNumber: 1 | 2;
  tossResult: TossResult | null;
  onToss: (method: 'random' | 'manual', firstPlayer?: 1 | 2) => void;
  isProcessing?: boolean;
  onBackToDeckSelection?: () => void;
  isGoingBack?: boolean;
}

export function TossPanel({
  isHost,
  myPlayerNumber,
  tossResult,
  onToss,
  isProcessing = false,
  onBackToDeckSelection,
  isGoingBack = false,
}: TossPanelProps) {
  const { t } = useLanguage();
  const [showManualChoice, setShowManualChoice] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);

  const handleRandomToss = () => {
    setIsFlipping(true);
    // Start the animation, then trigger the actual toss
    setTimeout(() => {
      onToss('random');
    }, 500);
  };

  const handleManualToss = (firstPlayer: 1 | 2) => {
    setShowManualChoice(false);
    onToss('manual', firstPlayer);
  };

  // Show result
  if (tossResult) {
    const youStart = tossResult.firstPlayer === myPlayerNumber;

    return (
      <div className="animate-pop-in">
        <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-green-500/10 via-emerald-500/5 to-transparent border border-green-500/30">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 mb-4">
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">
            {youStart ? t.duel.toss.youStart : t.duel.toss.opponentStartsResult}
          </h3>
          <p className="text-gray-400 text-sm mb-4">
            {tossResult.method === 'random' ? t.duel.toss.resultRandom : t.duel.toss.resultManual}
          </p>
          <div className="flex items-center justify-center gap-2 text-purple-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">{t.duel.toss.startingGame}</span>
          </div>
        </div>
      </div>
    );
  }

  // Guest waiting view
  if (!isHost) {
    return (
      <div className="animate-slide-up">
        <div className="text-center p-6 rounded-2xl bg-gray-800/50 border border-gray-700/50">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-500/20 mb-4 animate-pulse">
            <Dices className="w-8 h-8 text-purple-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">{t.duel.toss.title}</h3>
          <p className="text-gray-400">{t.duel.toss.waitingForHost}</p>
        </div>
      </div>
    );
  }

  // Manual choice modal
  if (showManualChoice) {
    return (
      <div className="animate-pop-in">
        <div className="p-6 rounded-2xl bg-gray-800/80 border border-gray-700/50 backdrop-blur-sm">
          <h3 className="text-lg font-semibold text-white text-center mb-4">
            {t.duel.toss.chooseFirstPlayer}
          </h3>
          <div className="space-y-3">
            <button
              onClick={() => handleManualToss(1)}
              disabled={isProcessing}
              className="w-full p-4 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/10 border border-amber-500/30
                hover:from-amber-500/30 hover:to-orange-500/20 hover:border-amber-500/50
                transition-all duration-300 flex items-center justify-center gap-3
                disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
              ) : (
                <Crown className="w-5 h-5 text-amber-400" />
              )}
              <span className="text-white font-medium">{t.duel.toss.iStart}</span>
            </button>
            <button
              onClick={() => handleManualToss(2)}
              disabled={isProcessing}
              className="w-full p-4 rounded-xl bg-gradient-to-r from-blue-500/20 to-indigo-500/10 border border-blue-500/30
                hover:from-blue-500/30 hover:to-indigo-500/20 hover:border-blue-500/50
                transition-all duration-300 flex items-center justify-center gap-3
                disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              ) : (
                <User className="w-5 h-5 text-blue-400" />
              )}
              <span className="text-white font-medium">{t.duel.toss.opponentStarts}</span>
            </button>
          </div>
          <button
            onClick={() => setShowManualChoice(false)}
            className="w-full mt-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            {t.duel.room.cancel || 'Cancel'}
          </button>
        </div>
      </div>
    );
  }

  // Host toss options
  return (
    <div className="animate-slide-up">
      <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 via-violet-500/5 to-transparent border border-purple-500/30">
        <h3 className="text-xl font-bold text-white text-center mb-2">{t.duel.toss.title}</h3>
        <p className="text-gray-400 text-center text-sm mb-6">{t.duel.toss.description}</p>

        <div className="grid grid-cols-2 gap-4">
          {/* Random toss button */}
          <button
            onClick={handleRandomToss}
            disabled={isProcessing || isFlipping}
            className="group relative p-5 rounded-xl bg-gradient-to-br from-purple-500/20 to-violet-500/10 border border-purple-500/30
              hover:from-purple-500/30 hover:to-violet-500/20 hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/20
              transition-all duration-300 flex flex-col items-center gap-3
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className={`p-3 rounded-full bg-purple-500/20 group-hover:bg-purple-500/30 transition-colors ${isFlipping ? 'animate-coin-flip' : ''}`}>
              {isProcessing || isFlipping ? (
                <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
              ) : (
                <Dices className="w-8 h-8 text-purple-400" />
              )}
            </div>
            <div className="text-center">
              <p className="text-white font-semibold">{t.duel.toss.random}</p>
              <p className="text-xs text-gray-400 mt-1">{t.duel.toss.randomDesc}</p>
            </div>
          </button>

          {/* Manual choice button */}
          <button
            onClick={() => setShowManualChoice(true)}
            disabled={isProcessing || isFlipping}
            className="group p-5 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10 border border-blue-500/30
              hover:from-blue-500/30 hover:to-indigo-500/20 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20
              transition-all duration-300 flex flex-col items-center gap-3
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-3 rounded-full bg-blue-500/20 group-hover:bg-blue-500/30 transition-colors">
              <Hand className="w-8 h-8 text-blue-400" />
            </div>
            <div className="text-center">
              <p className="text-white font-semibold">{t.duel.toss.manual}</p>
              <p className="text-xs text-gray-400 mt-1">{t.duel.toss.manualDesc}</p>
            </div>
          </button>
        </div>

        {/* Back to deck selection button */}
        {onBackToDeckSelection && (
          <button
            onClick={onBackToDeckSelection}
            disabled={isProcessing || isFlipping || isGoingBack}
            className="w-full mt-4 py-2 text-sm text-gray-400 hover:text-white transition-colors flex items-center justify-center gap-2
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGoingBack ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            {t.duel.toss.backToDeckSelection || 'Back to deck selection'}
          </button>
        )}
      </div>
    </div>
  );
}
