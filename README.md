# Smart Phone Assistant

An educational, mobile-first React MVP for a safe personal assistant experience.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite on your phone or computer.

## How it works

1. `TextInput` accepts typed input or browser speech recognition.
2. `romanUrduNormalizer.js` creates a matching-friendly Roman Urdu form while retaining the original command for message content.
3. `assistantEngine.js` determines intent first, then extracts structured parameters and language metadata.
4. The assistant displays an `ActionCard` preview instead of performing a real phone action.
5. Confirming records a simulation in the conversation; cancelling records that nothing changed.

Supported intent types are `CALL_CONTACT`, `SEND_MESSAGE`, `SEND_WHATSAPP`, `SET_REMINDER`, `TRANSLATE`, `EXPLAIN`, `WEATHER`, `OPEN_WEBSITE`, `SEARCH`, and `GENERAL_CHAT`.

Conversation messages are saved in `localStorage`. The local parser handles common English, Roman Urdu, Urdu-script, mixed-language, and typo variants. When it cannot confidently classify a request, `aiService.js` sends the original command to Gemini and maps the returned JSON into the same action structure. Sensitive actions remain preview-and-confirm only.

Run `npm test` for the intent parser suite and `npm run build` for the production bundle.

## Privacy and testing

The Gemini SDK loads only when an AI request has a configured key. Browser keys are visible to visitors. Keep shared builds key-free or use a server proxy. Weather queries send the city or approved device coordinates to Open-Meteo. Run `npm test` for offline parser and mocked forecast checks.
