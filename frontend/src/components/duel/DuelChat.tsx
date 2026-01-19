import { useState, useRef, useEffect } from 'react';
import type { DuelChatMessage } from '../../types/duel.types';
import { Send, Lock, Eye } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface DuelChatProps {
  messages: DuelChatMessage[];
  onSendMessage: (content: string) => Promise<DuelChatMessage | null>;
  canSend: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  spectatorsAllowed?: boolean;
}

export function DuelChat({ messages, onSendMessage, canSend, messagesEndRef, spectatorsAllowed }: DuelChatProps) {
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = async () => {
    if (!message.trim() || isSending) return;

    setIsSending(true);
    try {
      await onSendMessage(message);
      setMessage('');
    } finally {
      setIsSending(false);
      // Focus after state update
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Focus input on mount
  useEffect(() => {
    if (canSend) {
      inputRef.current?.focus();
    }
  }, [canSend]);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Spectator notice */}
      {spectatorsAllowed && (
        <div className="px-4 py-2 bg-gray-800/50 border-b border-gray-700 flex items-center gap-2 text-xs text-gray-400">
          <Eye className="w-3 h-3" />
          {t.duel.chat.visibleToSpectators}
        </div>
      )}
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 text-sm py-8">
            {t.duel.chat.noMessages}
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex gap-2">
              {msg.senderAvatar ? (
                <img
                  src={msg.senderAvatar}
                  alt={msg.senderName}
                  className="w-8 h-8 rounded-full flex-shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs text-gray-400">
                    {msg.senderName.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium text-purple-400 truncate">
                    {msg.senderName}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-gray-300 break-words">{msg.content}</p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-gray-700">
        {canSend ? (
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={t.duel.chat.placeholder}
              maxLength={500}
              disabled={isSending}
              className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
            />
            <button
              onClick={handleSend}
              disabled={!message.trim() || isSending}
              className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-gray-500 text-sm py-2">
            <Lock className="w-4 h-4" />
            {t.duel.chat.spectatorCantSend}
          </div>
        )}
      </div>
    </div>
  );
}
