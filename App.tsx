import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Chat, Part } from '@google/genai';
import { startChat, generateImage } from './services/geminiService';
import type { ChatMessage as ChatMessageType } from './types';
import Header from './components/Header';
import ChatMessage from './components/ChatMessage';
import MessageInput from './components/MessageInput';
import BotIcon from './components/icons/BotIcon';

// Helper function to convert File to a GoogleGenerativeAI.Part
async function fileToGenerativePart(file: File): Promise<Part> {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        if (typeof reader.result === 'string') {
            resolve(reader.result.split(',')[1]);
        }
    };
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
}

// Pre-defined nature facts for the new feature
const natureFacts = [
  "A group of flamingos is called a 'flamboyance'.",
  "Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still perfectly edible.",
  "The Amazon Rainforest produces 20% of the world's oxygen.",
  "A single tree can absorb as much as 48 pounds of carbon dioxide per year.",
  "Octopuses have three hearts.",
  "Butterflies taste with their feet.",
  "There are more trees on Earth than stars in the Milky Way galaxy.",
  "A blue whale's heart is so big, a human could swim through its arteries."
];

function getNatureFact(): string {
  const randomIndex = Math.floor(Math.random() * natureFacts.length);
  return natureFacts[randomIndex];
}


const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const chatRef = useRef<Chat | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    try {
      chatRef.current = startChat();
      setMessages([
        {
          role: 'model',
          text: 'Hello! I am GreenBotV2 from GreenGamesStudio. I can generate images, chat with you, and share cool facts about nature. How can I help you today?',
        },
      ]);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unknown error occurred during initialization.');
      }
    }

    return () => {
        // When the component unmounts, revoke any object URLs to prevent memory leaks
        messagesRef.current.forEach(message => {
            if (message.image && message.image.startsWith('blob:')) {
                URL.revokeObjectURL(message.image);
            }
        });
    }
  }, []);
  
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = useCallback(async (inputText: string, imageFile?: File) => {
    if ((!inputText.trim() && !imageFile) || isLoading) return;

    setError(null);
    setIsLoading(true);

    const userMessage: ChatMessageType = { 
        role: 'user', 
        text: inputText,
        image: imageFile ? URL.createObjectURL(imageFile) : undefined
    };
    setMessages(prev => [...prev, userMessage]);

    try {
      if (!chatRef.current) {
        throw new Error('Chat session not initialized.');
      }
      
      const promptParts: (string | Part)[] = [];
      
      if (imageFile) {
        const imagePart = await fileToGenerativePart(imageFile);
        promptParts.push(imagePart);
      }

      if (inputText.trim()) {
        promptParts.push(inputText.trim());
      }
      
      // Use non-streaming call to check for function calls first
      const result = await chatRef.current.sendMessage({ message: promptParts });
      
      const functionCalls = result.functionCalls;

      if (functionCalls && functionCalls.length > 0) {
        const fc = functionCalls[0];
        let toolResponseStream;

        if (fc.name === 'generateImage' && fc.args.prompt) {
          const prompt = fc.args.prompt as string;
          
          setMessages(prev => [...prev, { role: 'model', text: `🎨 Generating an image of "${prompt}"...` }]);
          
          const imageUrl = await generateImage(prompt);

          // Replace the "Generating..." message with the final image and caption
          setMessages(prev => {
            const updatedMessages = [...prev];
            updatedMessages[updatedMessages.length - 1] = {
              role: 'model',
              text: `Here is the image of "${prompt}" you requested.`,
              image: imageUrl,
            };
            return updatedMessages;
          });

          // Send the tool response back to get a follow-up text comment
          toolResponseStream = await chatRef.current.sendMessageStream({
            message: [{ functionResponse: { name: fc.name, response: { result: 'Image generated successfully.' } } }],
          });

        } else if (fc.name === 'getNatureFact') {
          const fact = getNatureFact();
          toolResponseStream = await chatRef.current.sendMessageStream({
            message: [{ functionResponse: { name: fc.name, response: { result: fact } } }],
          });
        }
        
        if (toolResponseStream) {
            setMessages(prev => [...prev, { role: 'model', text: '' }]);
            for await (const chunk of toolResponseStream) {
              const chunkText = chunk.text;
              if (chunkText) {
                setMessages(prev => {
                  const lastMessage = prev[prev.length - 1];
                  if (lastMessage && lastMessage.role === 'model') {
                    const updatedLastMessage = { ...lastMessage, text: lastMessage.text + chunkText };
                    return [...prev.slice(0, -1), updatedLastMessage];
                  }
                  return prev;
                });
              }
            }
        } else {
             // Fallback for an unhandled function call
            setMessages(prev => [...prev, { role: 'model', text: "I received a tool request I couldn't handle, but here's the text response: " + result.text }]);
        }

      } else {
        // No function call, just a regular text response
        setMessages(prev => [...prev, { role: 'model', text: result.text }]);
      }

    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Error: ${errorMessage}`);
      setMessages(prev => [...prev, { role: 'model', text: `Sorry, I encountered an error: ${errorMessage}` }]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);


  return (
    <div className="flex flex-col h-screen text-gray-200 font-sans">
      <Header />
      <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth">
        {messages.map((msg, index) => (
          <ChatMessage key={index} message={msg} />
        ))}
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-start gap-3 animate-pulse">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
              <BotIcon className="w-5 h-5 text-white" />
            </div>
            <div className="bg-gray-800/50 rounded-lg p-3 max-w-md">
              <div className="h-4 bg-gray-700 rounded w-24"></div>
            </div>
          </div>
        )}
      </main>
      <footer className="border-t border-gray-800 p-4 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto">
          {error && <p className="text-red-400 text-sm text-center mb-2">{error}</p>}
          <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
          <p className="text-center text-xs text-gray-500 mt-3">
            Created by GreenGamesStudio
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;