import { useState } from 'react';
import { Copy, Check, Share2, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface RoomCodeBadgeProps {
  code: string;
  roomId: string;
  showSharePrompt?: boolean;
}

export function RoomCodeBadge({ code, roomId, showSharePrompt = false }: RoomCodeBadgeProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const handleCopy = async () => {
    try {
      const url = `${window.location.origin}/duel/${roomId}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Silently fail
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/duel/${roomId}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join my Lorcana Duel',
          text: `Join my duel room with code: ${code}`,
          url,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      // Fallback: copy URL
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {showSharePrompt && (
        <p className="text-gray-400 text-sm animate-slide-up">
          {t.duel.room.shareCodePrompt || 'Share this code to invite a player'}
        </p>
      )}

      <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800/80 backdrop-blur-sm rounded-full border border-gray-700/50">
        {/* Code display */}
        <span className="font-mono text-lg font-bold tracking-widest text-purple-400">
          {showCode ? code : '••••••'}
        </span>

        {/* Divider */}
        <div className="w-px h-5 bg-gray-600" />

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowCode(!showCode)}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors"
            title={showCode ? t.duel.room.hideCode : t.duel.room.showCode}
          >
            {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            onClick={handleCopy}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors"
            title={t.duel.room.copyCode}
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            onClick={handleShare}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-md transition-colors"
            title="Share"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
