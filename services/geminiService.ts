
import { GoogleGenAI, Modality } from "@google/genai";
import { Difficulty, GuessRecord } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getOracleHint = async (
  secretNumber: number,
  difficulty: Difficulty,
  history: GuessRecord[]
): Promise<string> => {
  const lastGuesses = history.map(h => h.value).join(', ');
  
  const prompt = `You are the "Oracle of Numbers", a mystical, slightly cryptic, yet helpful spirit. 
  The player is trying to guess a secret number between ${difficulty.min} and ${difficulty.max}.
  The actual secret number is ${secretNumber}.
  The player's previous guesses (if any) are: [${lastGuesses}].
  
  Your task is to provide a short, one or two-sentence riddle or hint that gives a clue about the number without stating it directly. 
  For example, you could mention its mathematical properties (is it prime? even? divisible by something?), its relation to a known range, or a poetic metaphor.
  Be encouraging but keep the aura of mystery.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.8,
        topP: 0.9,
      }
    });

    return response.text || "The numbers are shrouded in mist... try again soon.";
  } catch (error) {
    console.error("Gemini Hint Error:", error);
    return "The stars are silent. You must rely on your own intuition for now.";
  }
};

export const getOracleVoiceHint = async (textHint: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Speak this hint cryptically: ${textHint}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Charon' }, // A deep, mysterious voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("TTS Generation Error:", error);
    return null;
  }
};
