import React from 'react';
import BotIcon from './icons/BotIcon';

const Header: React.FC = () => {
  return (
    <header className="flex-shrink-0 flex items-center justify-center p-4 border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
                <BotIcon className="w-5 h-5 text-white"/>
            </div>
            <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-lime-300 to-green-500">
                GreenBotV2
            </h1>
        </div>
    </header>
  );
};

export default Header;