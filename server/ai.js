// The little helper. The Gemini key lives only here, on the server: the browser
// posts a question and gets text back, never the key.
import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-2.5-flash';
// gemini-2.5-flash lives on v1beta; the SDK defaults to v1, which answers
// 404 "model not found" for it.
const API_VERSION = 'v1beta';

const INSTRUCTIONS = [
  'You are the little helper inside "Our Movie Corner", a private website that',
  'Newton made as a Christmas gift for Shaniz. It holds his letter to her and a',
  'small cinema of films he wants to watch with her.',
  'Answer warmly, in 2-4 short sentences, in plain everyday language.',
  'If asked what to watch, suggest something gentle and personal.',
  'Never invent private facts about them, and never pretend to be a real person.',
].join(' ');

function apiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

/** True when the server has a key; the browser never needs to know more. */
export function aiReady() {
  return Boolean(apiKey());
}

let client = null;
let clientKey = '';

function getClient() {
  const key = apiKey();
  if (!key) return null;
  // Rebuild if the key changed (a redeploy with a rotated key).
  if (!client || clientKey !== key) {
    client = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: API_VERSION },
    });
    clientKey = key;
  }
  return client;
}

/**
 * Ask Gemini one question with a short, sanitized history.
 * `history` is [{ role: 'user' | 'model', text }] — anything else is dropped.
 */
export async function askTheHelper({ prompt, history = [] }) {
  const ai = getClient();
  if (!ai) {
    const error = new Error('The little helper has no key yet.');
    error.status = 503;
    throw error;
  }

  const turns = (Array.isArray(history) ? history : [])
    .filter(
      (turn) =>
        turn &&
        (turn.role === 'user' || turn.role === 'model') &&
        typeof turn.text === 'string' &&
        turn.text.trim()
    )
    .slice(-6)
    .map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text.trim().slice(0, 2000) }],
    }));

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [...turns, { role: 'user', parts: [{ text: prompt }] }],
    config: {
      systemInstruction: INSTRUCTIONS,
      temperature: 0.8,
      maxOutputTokens: 500,
    },
  });

  const answer = (response.text || '').trim();
  if (!answer) {
    const error = new Error('The little helper stayed quiet.');
    error.status = 502;
    throw error;
  }
  return answer;
}
