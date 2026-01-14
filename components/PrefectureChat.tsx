import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, MessageSquare, Shield, Users } from 'lucide-react';
import { ChatMessage, Prefecture, User } from '../types';

interface PrefectureChatProps {
  user: User;
  selectedPrefecture: Prefecture;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onBack: () => void;
}

const PrefectureChat: React.FC<PrefectureChatProps> = ({ 
  user, 
  selectedPrefecture, 
  messages, 
  onSendMessage, 
  onBack 
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter messages for current prefecture
  const localMessages = messages.filter(m => m.prefecture === selectedPrefecture.name);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [localMessages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 text-gray-900">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md p-4 flex items-center justify-between border-b border-gray-200 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack} 
            className="p-2 rounded-full bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2 text-gray-900">
              {selectedPrefecture.name}
              <span className="px-2 py-0.5 rounded text-[10px] bg-purple-50 text-purple-600 border border-purple-100">
                限定チャット
              </span>
            </h1>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Shield size={10} className="text-hunter-accent" />
              認証済みハンターのみ参加可能
            </p>
          </div>
        </div>
        <div className="p-2 bg-gray-100 rounded-full text-gray-500">
           <Users size={18} />
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {localMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4">
            <MessageSquare size={48} className="text-gray-300" />
            <p className="text-sm">まだメッセージはありません。<br/>挨拶してみましょう。</p>
          </div>
        ) : (
          localMessages.map((msg) => {
            const isMe = msg.userId === user.id;
            return (
              <div 
                key={msg.id} 
                className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
              >
                <div className="flex-shrink-0 flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${isMe ? 'bg-hunter-accent text-white' : 'bg-white text-gray-600 border border-gray-200 shadow-sm'}`}>
                        {msg.userName.charAt(0)}
                    </div>
                </div>
                
                <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                  {!isMe && (
                     <span className="text-[10px] text-gray-500 mb-1 ml-1">{msg.userName}</span>
                  )}
                  <div 
                    className={`
                      px-4 py-2 rounded-2xl text-sm leading-relaxed shadow-sm
                      ${isMe 
                        ? 'bg-hunter-accent text-white rounded-tr-none' 
                        : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                      }
                    `}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 mx-1">
                    {new Date(msg.timestamp).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/95 border-t border-gray-200 safe-bottom">
        <form onSubmit={handleSend} className="flex items-center gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`${selectedPrefecture.name}のハンターにメッセージ...`}
            className="flex-1 bg-gray-100 text-gray-900 border border-gray-200 rounded-full px-5 py-3 focus:outline-none focus:border-hunter-accent focus:ring-1 focus:ring-hunter-accent transition-all placeholder-gray-400"
          />
          <button 
            type="submit"
            disabled={!inputText.trim()}
            className={`
              p-3 rounded-full flex items-center justify-center transition-all
              ${inputText.trim() 
                ? 'bg-hunter-accent text-white shadow-lg shadow-orange-200 hover:bg-orange-600' 
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }
            `}
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default PrefectureChat;