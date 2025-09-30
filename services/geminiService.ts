import { GoogleGenAI, Chat, FunctionDeclaration, Type } from "@google/genai";

if (!process.env.API_KEY) {
  throw new Error("The API_KEY environment variable has not been set. Please set it to your Gemini API key.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const tools: FunctionDeclaration[] = [
  {
    name: 'generateImage',
    parameters: {
      type: Type.OBJECT,
      description: 'Generates an image based on a user\'s text prompt.',
      properties: {
        prompt: {
          type: Type.STRING,
          description: 'A detailed description of the image to generate.',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'getNatureFact',
    parameters: {
        type: Type.OBJECT,
        description: "Provides a random interesting fact about nature, plants, or animals when the user asks for one.",
        properties: {},
        required: [],
    },
  }
];

export function startChat(): Chat {
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: 'You are GreenBotV2, a helpful and friendly chatbot from GreenGamesStudio. Your goal is to assist the user. You have a passion for nature and ecology. When a user asks for a nature fact, you must use the `getNatureFact` tool. When a user asks you to generate, create, or draw an image, you must use the `generateImage` tool. For all other queries, provide clear, concise, and friendly answers, often with a touch of enthusiasm for the natural world. Format your text answers with markdown when appropriate for better readability.',
      tools: [{ functionDeclarations: tools }],
    },
  });
}

export async function generateImage(prompt: string): Promise<string> {
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: prompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/png',
      aspectRatio: '1:1',
    },
  });

  const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
  return `data:image/png;base64,${base64ImageBytes}`;
}