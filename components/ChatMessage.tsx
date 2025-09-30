import React from 'react';
import type { ChatMessage as ChatMessageType } from '../types';
import BotIcon from './icons/BotIcon';
import UserIcon from './icons/UserIcon';

interface ChatMessageProps {
  message: ChatMessageType;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const { role, text, image } = message;
  const isModel = role === 'model';

  // A simple markdown-to-HTML converter
  const renderText = (txt: string) => {
    // Basic bold, italic, and code block support
    return txt
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-gray-700/50 px-1 py-0.5 rounded text-sm">$1</code>')
      .replace(/\n/g, '<br />');
  };

  const formattedText = { __html: renderText(text) };

  if (isModel) {
    return (
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
          <BotIcon className="w-5 h-5 text-white" />
        </div>
        <div className="bg-gray-800/50 rounded-lg p-3 max-w-full md:max-w-2xl prose prose-invert prose-sm">
           {image && (
            <img 
              src={image} 
              alt="AI generated image" 
              className="mb-2 rounded-lg max-w-sm"
            />
          )}
          {text && <p dangerouslySetInnerHTML={formattedText}></p>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-end">
      <div className="flex items-start gap-3 flex-row-reverse">
         <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-gray-600 to-gray-800 flex items-center justify-center">
          <UserIcon className="w-5 h-5 text-white" />
        </div>
        <div className="bg-gradient-to-br from-green-600 to-teal-700 rounded-lg p-3 max-w-full md:max-w-2xl prose prose-invert prose-sm">
          {image && (
            <img 
              src={image} 
              alt="User upload" 
              className="mb-2 rounded-lg max-w-xs"
            />
          )}
          {text && <p dangerouslySetInnerHTML={formattedText}></p>}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;