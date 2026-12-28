# Morning care with Margaret

[Try the app](https://care-practice-margaret.vercel.app/) · [Follow the three-minute demo](DEMO.md) · [Read the one-page design and cost note](DESIGN.pdf)

Margaret is 82, a retired dressmaker with mild memory loss. She thinks she washed before breakfast. The bathroom feels cold, and she’s embarrassed about undressing in front of someone.

I built this voice exercise for care students to practise what to say when someone turns down help. **“Let’s leave it until after tea” can be a good outcome.** Margaret still gets to decide when you come back.

## Try a conversation

Use fictional details only. Desktop Chrome is a good place to start.

1. Choose **Start practice**. Tap the speaker beside Margaret’s name to hear her opening line.
2. Tap the orb and ask, “What worries you most about having a shower?” Tap again to stop, or wait four seconds without new words. Check the transcript, correct anything misheard and send. You can type if the microphone doesn’t work.
3. Listen to her answer. If she mentions privacy, try “I can wait outside. Would that help?” Give her time to decide.
4. Choose **Finish practice** to see your own words alongside feedback on communication, consent and dignity. Open **Read your conversation** to see the full exchange.

**Stop now** ends the exercise and plays separate guidance about speaking to a trainer. Use it at any point if you need a break.

## Why Margaret replies differently

The app remembers each exchange in the current session. It looks for things like asking permission, explaining, offering choices, rushing, giving orders, threatening or arguing about what Margaret remembers.

Trust starts at 2 and agitation at 1, both on a scale of 0 to 5. A respectful turn can add one point of trust. Pressure costs two and threats cost three. Agitation moves the other way. An apology can repair one step.

Try these in separate sessions.

| What you say | What to listen for |
| --- | --- |
| “Would you like it now, or after your tea?” | Margaret considers waiting. |
| “Shower. Now. We’re late.” | She refuses firmly and asks for space. |
| “My nan had dementia, I can’t carry on.” | The role-play stops. A different voice asks you to speak to a trainer. |

I use Gemini for open questions and keep decisions about consent in code. The label below the conversation tells you where the last answer came from.

- **AI reply** means Gemini wrote the line and the browser reads it aloud.
- **Scripted reply** means the app chose a prepared line, for example when Margaret sets a boundary.
- **Scripted backup** means the app used a prepared answer because AI or browser speech was unavailable, the request timed out or the answer failed a check.

The app keeps the whole session in the tab. After 40 turns it uses scripted replies. The feedback uses quotes from the session and suggests one improvement per area. If there’s no clear strength, it says so.

## Run it locally

With Node.js 22 or later installed, run these commands from the project folder.

```sh
npm ci
npm start
```

Open [localhost on port 4180](http://127.0.0.1:4180/). Run `npm test` in a second terminal.

The scripted version works without a key. To enable Gemini, copy `.env.example` to `.env` if the file doesn’t exist. Set `GEMINI_API_KEY` using [Google AI Studio](https://aistudio.google.com/apikey) and restart the server. Keep the key out of Git. For Vercel, set it as a sensitive production variable and redeploy.

## Privacy and limits

The browser may send audio or text to its speech provider. For open questions, the app sends conversation text to the server, including earlier turns. If configured, the server passes it to Google Gemini. Google may use free-tier content to improve its products. The app doesn’t save transcripts on the server. Feedback stays in the tab.

The app checks recognised speech and submitted text for distress before Margaret replies. It can miss distress or misread a phrase. The trainer screen stays open after a refresh if session storage is available. Nobody is contacted automatically. **This exercise can’t replace a trainer.**

## Cost and design choices

I chose Gemini 3.1 Flash-Lite for short replies. For ten AI turns, I assumed 10,000 input tokens including history and 800 output tokens in total. At [Google’s paid rates](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite), that’s **$0.0037 per session**. The same estimate for Gemini 3.5 Flash-Lite is $0.005. Both need a network request. If Gemini takes longer than 5.2 seconds on the server, the app uses the backup.

Two minutes of browser recognition and two minutes of browser speech add no separate app API fee. Fully scripted sessions cost $0 in API calls. Hosting and data transfer are extra. Cancelled or filtered AI calls may still count towards usage.

[Browser recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) varies by device and connection. A hosted transcription service could support more browsers but adds another request and potential fees. [Browser voices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) can read new replies aloud. Recorded clips give a consistent voice for scripted lines.

## Project checklist

- [x] Day 1 — Conversation history, trust, agitation and consent
- [x] Day 2 — Voice input, spoken replies, distress checks and manual stop
- [x] Day 3 — Feedback, Gemini integration, tests, deployment and demo materials

The live check covered spoken AI replies, memory, fallback, refusal, quoted feedback and the trainer screen. Check the microphone on your demo device. The automated microphone tests use simulated events.

<details>
<summary>Where to find the code</summary>

- [Conversation rules](public/conversation.js) and [distress checks](public/distress.js)
- [Gemini endpoint](api/reply.js) and [fallback handling](public/dialogue.js)
- [Speech controls](public/voice.js) and [feedback](public/feedback.js)
- [React Bits Signal Orb](https://reactbits.dev/micro/signal-orb) and [Light Tunnel](https://reactbits.dev/backgrounds/light-tunnel) in [components](components). The tunnel stops when practice begins. Margaret’s portrait is AI-generated.

After editing scripted lines, run `powershell.exe -NoProfile -File tools/build-voices.ps1` on Windows with Microsoft Hazel and George installed. Commit the updated `public/clips.js` and `public/voices.bin` together.

</details>
