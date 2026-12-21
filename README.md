# Smart Phone Assistant

A mobile-first React assistant for English, Urdu and Roman Urdu. Type a request or use voice input, review the proposed action and choose whether to continue.

<img src="preview.png" width="285" alt="Mobile reminder preview with Confirm and Cancel buttons"> <img src="calendar.png" width="285" alt="Local calendar editor with a date and time picker">

## Try it in a minute

Use Node.js 22.12+ and open the local address printed by Vite.

```sh
npm ci
npm run dev
```

| Try this | What to expect |
| --- | --- |
| Remind me tomorrow at 5 pm to buy milk | Confirm, check the title, choose the exact local time and download an iCalendar file. |
| 8 baje reminder laga do ke class hai | Review a Roman Urdu reminder in the same editor. |
| Open YouTube | Check the destination before opening it. |
| Weather in Lahore | Fetch current conditions without sharing device coordinates. |

Open the history icon to search messages on this device. The reset icon clears the conversation. Calendar events last 15 minutes and request a five-minute alert. **Import the downloaded file into your calendar** to schedule it. Notification support depends on the calendar app.

## How it works

- The local parser normalizes Roman Urdu and tracks follow-up requests. Reminders open an editable form after confirmation.
- Calls and messages hand off to supported apps. Check the recipient and finish sending in that app. Browser speech support varies.
- Optional Gemini fallback loads on demand. Unrecognized text may go to Gemini when configured. Never embed a private API key in a public browser build.
- Chat history stays in localStorage. Anyone with access to that browser profile can read it. Weather uses Open-Meteo and speech recognition may use the browser vendor's servers.

## Verify

Run `npm test` for parser, conversation, calendar and mocked forecast tests. Run `npm run build` followed by `npm run preview` to inspect the production bundle.
