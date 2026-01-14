import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, MessageSquare, Shield, Target, MapPin } from 'lucide-react';
import { ChatMessage, Post, User } from '../types';

interface SightingChatProps {
  user: User;
  post: Post;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onBack: () => void;
}

const SightingChat: React.FC<SightingChatProps> = ({ 
  user, 
  post, 
  messages, 
  onSendMessage, 
  onBack 
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter messages for current specific sighting
  const sightingMessages = messages.filter(m => m.postId === post.id);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [sightingMessages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 text-gray-900">
      {/* Header */}
      <div className="bg-white/95 backdrop-blur-md p-4 flex items-center gap-3 border-b border-gray-200 sticky top-0 z-10">
        <button 
          onClick={onBack} 
          className="p-2 rounded-full bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        
        <div className="w-12 h-12 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 flex-shrink-0 shadow-sm">
          <img src={post.imageUrl} alt={post.species} className="w-full h-full object-cover" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-gray-900 truncate">{post.species} 目撃チャット</h1>
          </div>
          <p className="text-[10px] text-gray-500 flex items-center gap-1">
            <MapPin size={8} /> {post.prefecture} | <Target size={8} /> 作戦会議
          </p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-purple-50 px-4 py-2 border-b border-purple-100 flex items-center justify-between">
          <p className="text-[10px] text-purple-700 font-bold flex items-center gap-1">
            <Shield size={10} /> この目撃情報に関する限定チャットです
          </p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sightingMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4">
            <div className="bg-white p-4 rounded-full shadow-sm">
                <MessageSquare size={32} className="text-gray-300" />
            </div>
            <p className="text-sm text-center">この個体についての<br/>情報交換を始めましょう。</p>
          </div>
        ) : (
          sightingMessages.map((msg) => {
            const isMe = msg.userId === user.id;
            return (
              <div 
                key={msg.id} 
                className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
              >
                <div className="flex-shrink-0">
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
      <div className="p-4 bg-white border-t border-gray-100 safe-bottom">
        <form onSubmit={handleSend} className="flex items-center gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="メッセージを入力..."
            className="flex-1 bg-gray-50 text-gray-900 border border-gray-200 rounded-full px-5 py-3 focus:outline-none focus:border-hunter-accent transition-all text-sm"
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
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default SightingChat;