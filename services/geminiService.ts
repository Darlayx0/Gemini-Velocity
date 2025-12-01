import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ThemeConfig } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Default fallback theme
export const DEFAULT_THEME: ThemeConfig = {
  name: "Neon Tron",
  skyColor: "#0f172a",
  groundColor: "#020617",
  obstacleColor: "#ef4444",
  playerColor: "#3b82f6",
  fogColor: "#0f172a",
  description: "A classic synthwave cyber grid.",
  obstacleShape: 'box',
  uiStyle: 'modern',
  uiFont: 'sans-serif',
  accentColor: "#06b6d4"
};

export const generateTheme = async (userPrompt: string): Promise<ThemeConfig> => {
  try {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        skyColor: { type: Type.STRING, description: "Hex color for background" },
        groundColor: { type: Type.STRING, description: "Hex color for the floor" },
        obstacleColor: { type: Type.STRING, description: "Hex color for obstacles (high contrast)" },
        playerColor: { type: Type.STRING, description: "Hex color for player" },
        fogColor: { type: Type.STRING, description: "Hex color for fog (usually same as sky)" },
        description: { type: Type.STRING, description: "Short description" },
        obstacleShape: { 
          type: Type.STRING, 
          enum: ['box', 'sphere', 'cone', 'cylinder'],
          description: "3D shape of obstacles based on theme." 
        },
        uiStyle: {
          type: Type.STRING,
          enum: ['modern', 'retro', 'elegant', 'brutalist'],
          description: "General UI vibe."
        },
        uiFont: {
          type: Type.STRING,
          enum: ['sans-serif', 'serif', 'monospace', 'cursive'],
          description: "CSS font stack to use for UI."
        },
        accentColor: { type: Type.STRING, description: "Hex color for UI buttons/borders" }
      },
      required: ["skyColor", "groundColor", "obstacleColor", "playerColor", "fogColor", "description", "obstacleShape", "uiStyle", "uiFont", "accentColor"],
    };

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Design a complete visual overhaul for a 3D runner game based on the theme: "${userPrompt}".
      
      Guidelines:
      - "obstacleShape": Choose 'cone' for spiky/dangerous themes, 'sphere' for organic/bubbly themes, 'box' for digital/urban, 'cylinder' for pillars/ruins.
      - "uiStyle": 'retro' (pixel/blocky), 'modern' (clean/rounded), 'brutalist' (sharp/thick borders), 'elegant' (serifs/thin).
      - Ensure high contrast.
      - Return valid hex codes.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.75, // Slightly higher creative freedom
      }
    });

    const data = JSON.parse(response.text || "{}");
    
    return {
      name: userPrompt,
      skyColor: data.skyColor || DEFAULT_THEME.skyColor,
      groundColor: data.groundColor || DEFAULT_THEME.groundColor,
      obstacleColor: data.obstacleColor || DEFAULT_THEME.obstacleColor,
      playerColor: data.playerColor || DEFAULT_THEME.playerColor,
      fogColor: data.fogColor || DEFAULT_THEME.fogColor,
      description: data.description || "A procedurally generated world.",
      obstacleShape: data.obstacleShape || 'box',
      uiStyle: data.uiStyle || 'modern',
      uiFont: data.uiFont || 'sans-serif',
      accentColor: data.accentColor || DEFAULT_THEME.accentColor
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    return DEFAULT_THEME;
  }
};