import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { MatchContext } from "./analytics";
import { narrativeSchema } from "./catchup";

export const isGeminiConfigured = () =>
  Boolean(process.env.GEMINI_API_KEY?.trim());
const instructions = [
  "You are the cricket catch-up writer for MatchRewind AI.",
  "Use only facts, names, event IDs and player IDs in the supplied JSON. Never infer future deliveries or predict outcomes.",
  "Explain why the supplied turning points mattered. Distinguish observed events from interpretation and avoid repeating yourself.",
  "Write for the specified batting supporter, bowling supporter or neutral fan. Keep numerical facts in the surrounding UI.",
  "For quick, standard, detailed aim for about 35, 70 or 130 words total, respectively. Use up to one turning point for quick.",
  "Shape watchNext around the supplied observations. For a completed match write a final takeaway.",
  "Use null for playerSpotlight if no supplied player deserves mention. Return only the required structured JSON.",
].join(" ");

export async function generateNarrative(
  context: MatchContext,
): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const { recent, ...facts } = context;
  const ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 11000 } });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
    contents: JSON.stringify({ ...facts, recent }),
    config: {
      systemInstruction: instructions,
      abortSignal: AbortSignal.timeout(12000),
      maxOutputTokens: 800,
      temperature: 0.25,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(narrativeSchema),
    },
  });
  const value = response.text;
  if (!value || value.length > 6000) throw new Error("Invalid response length");
  return JSON.parse(value);
}
