import React, { useState, useRef, useEffect } from 'react';
import SendIcon from './icons/SendIcon';
import LoadingSpinner from './icons/LoadingSpinner';
import PaperclipIcon from './icons/PaperclipIcon';
import XIcon from './icons/XIcon';


interface MessageInputProps {
  onSendMessage: (input: string, image?: File) => void;
  isLoading: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${scrollHeight}px`;
    }
  }, [input]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || imageFile) && !isLoading) {
      onSendMessage(input, imageFile ?? undefined);
      setInput('');
      removeImage();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {imagePreview && (
        <div className="relative self-start w-24 h-24 bg-gray-800 p-1 rounded-lg">
          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover rounded" />
          <button 
            onClick={removeImage} 
            className="absolute -top-2 -right-2 bg-gray-600 rounded-full p-0.5 text-white hover:bg-gray-500 transition-colors"
            aria-label="Remove image"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-end gap-2 bg-gray-800/50 rounded-xl p-2 border border-gray-700">
        <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/*"
            className="hidden"
        />
        <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="w-10 h-10 flex-shrink-0 rounded-lg text-green-400 flex items-center justify-center transition-colors duration-200 hover:bg-gray-700/50 disabled:text-gray-500 disabled:cursor-not-allowed"
            aria-label="Attach image"
        >
            <PaperclipIcon className="w-5 h-5" />
        </button>
        <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="flex-1 bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none resize-none max-h-40 p-2"
            rows={1}
            disabled={isLoading}
        />
        <button
            type="submit"
            disabled={isLoading || (!input.trim() && !imageFile)}
            className="w-10 h-10 flex-shrink-0 rounded-lg bg-green-600 text-white flex items-center justify-center transition-colors duration-200 hover:bg-green-500 disabled:bg-gray-700 disabled:cursor-not-allowed"
            aria-label="Send message"
        >
            {isLoading ? <LoadingSpinner /> : <SendIcon className="w-5 h-5" />}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;