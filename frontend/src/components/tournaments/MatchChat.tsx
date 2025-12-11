import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, MessageCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { socketService } from '../../services/socketService';
import { Avatar } from '../common/Avatar';
import { useTranslation, useLanguage } from '../../i18n/LanguageContext';
import type { ChatMessage } from '../../types/tournament.types';

interface MatchChatProps {
  tournamentId: string;
  matchId: string;
  currentUserId: string;
}

export function MatchChat({ tournamentId, matchId, currentUserId }: MatchChatProps) {
  const t = useTranslation();
  const { language } = useLanguage();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const [isExpanded, setIsExpanded] = useState(true); // Open by default
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Fetch initial messages
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['match-chat', matchId],
    queryFn: () => tournamentService.getChatMessages(tournamentId, matchId),
    enabled: isExpanded,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (content: string) =>
      tournamentService.sendChatMessage(tournamentId, matchId, content),
    onSuccess: (newMessage) => {
      // Optimistically add the message to the cache
      queryClient.setQueryData(['match-chat', matchId], (old: ChatMessage[] = []) => {
        if (old.some((m) => m.id === newMessage.id)) return old;
        return [...old, newMessage];
      });
      setMessage('');
    },
  });

  // Listen for real-time messages
  useEffect(() => {
    if (!isExpanded) return;

    let isSubscribed = true;
    let listenerAttached = false;

    const handleNewMessage = (data: { matchId: string; message: ChatMessage }) => {
      if (!isSubscribed) return;
      if (data.matchId !== matchId) return;

      queryClient.setQueryData(['match-chat', matchId], (old: ChatMessage[] = []) => {
        if (old.some((m) => m.id === data.message.id)) return old;

        // Play notification sound only for messages from opponent
        if (data.message.sender.id !== currentUserId) {
          const audio = document.createElement('audio');
          audio.src = '/sounds/notif.mp3';
          audio.volume = 0.5;
          audio.play().catch(() => {
            // Ignore autoplay errors
          });
        }

        return [...old, data.message];
      });
    };

    // Try to attach listener
    const tryAttachListener = () => {
      if (listenerAttached) return true;
      const socket = socketService.getSocket();
      if (socket) {
        socket.on('match:chat-message', handleNewMessage);
        listenerAttached = true;
        return true;
      }
      return false;
    };

    // Try immediately
    tryAttachListener();

    // If socket isn't ready yet, poll until it is
    const checkInterval = setInterval(() => {
      if (tryAttachListener()) {
        clearInterval(checkInterval);
      }
    }, 500);

    return () => {
      isSubscribed = false;
      clearInterval(checkInterval);
      if (listenerAttached) {
        const socket = socketService.getSocket();
        if (socket) {
          socket.off('match:chat-message', handleNewMessage);
        }
      }
    };
  }, [matchId, isExpanded, queryClient, currentUserId]);

  // Scroll to bottom when new messages arrive (only within the chat container)
  useEffect(() => {
    if (isExpanded && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isExpanded]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(trimmed);
  };

  const formatTime = (dateString: string) => {
    const hour12 = language === 'en';
    return new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      hour12,
    });
  };

  const chatTitle = t.tournaments.detail.chat?.title || 'Chat avec l\'adversaire';
  const chatPlaceholder = t.tournaments.detail.chat?.placeholder || 'Tapez un message...';
  const chatNoMessages = t.tournaments.detail.chat?.noMessages || 'Aucun message. Dites bonjour !';

  return (
    <div className="border border-gray-700 rounded-lg overflow-hidden">
      {/* Header - Click to expand/collapse */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 bg-gray-800 flex items-center justify-between hover:bg-gray-750 transition-colors"
      >
        <div className="flex items-center gap-2">
          <MessageCircle size={18} className="text-purple-400" />
          <span className="font-medium text-white">{chatTitle}</span>
          {messages.length > 0 && (
            <span className="px-2 py-0.5 bg-purple-600 text-white text-xs rounded-full">
              {messages.length}
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp size={18} className="text-gray-400" />
        ) : (
          <ChevronDown size={18} className="text-gray-400" />
        )}
      </button>

      {/* Chat content */}
      {isExpanded && (
        <div className="bg-gray-900/50">
          {/* Messages container */}
          <div
            ref={messagesContainerRef}
            className="h-48 overflow-y-auto p-3 space-y-2"
          >
            {isLoading ? (
              <div className="text-center text-gray-400 py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mx-auto"></div>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-gray-500 py-4 text-sm">
                {chatNoMessages}
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.sender.id === currentUserId;
                const senderName =
                  msg.sender.username || msg.sender.discordUsername || 'Unknown';

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <Avatar
                      src={msg.sender.avatar}
                      username={senderName}
                      size="sm"
                    />
                    <div
                      className={`max-w-[75%] rounded-lg px-3 py-2 ${
                        isMe
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-700 text-gray-100'
                      }`}
                    >
                      <p className="text-sm break-words">{msg.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          isMe ? 'text-purple-200' : 'text-gray-400'
                        }`}
                      >
                        {formatTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Input form */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-gray-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={chatPlaceholder}
                maxLength={500}
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                disabled={!message.trim() || sendMessageMutation.isPending}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={18} />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
