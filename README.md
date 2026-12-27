# Morning care with Margaret

Practise a conversation about personal care with a fictional 82-year-old retired dressmaker. Margaret remembers washing before breakfast, worries about the cold and feels embarrassed undressing in company. The aim is to understand her concerns and respect her choice. A delay or private wash can be a successful outcome.

[Open the live app](https://care-practice-margaret.vercel.app/) · [Three-minute demo](DEMO.md) · [One-page design and cost note](DESIGN.pdf)

## Run and verify

Use Node.js 22 or later. The build bundles React and the supplied [React Bits Signal Orb](https://reactbits.dev/micro/signal-orb) locally. No API key or database is required.

```sh
npm ci
npm start
```

Visit [the local app](http://127.0.0.1:4180/) in desktop Chrome. Run `npm test` in a second terminal. Deploy the repository with the included Vercel configuration or run `npm run build` before serving `public/` over HTTPS.

The orb drifts while idle, glows during listening and ripples with the measured loudness of Margaret’s bundled WAV clips. A violet wave indicates audio loading. The listening pulse is illustrative and opens no additional microphone stream. Reduced motion and browsers without WebGL retain readable status text and controls. The status shimmer and transcript reveal are CSS interpretations of React Bits Shiny Text and Blur Text.

1. Select **Start practice**. The [React Bits LightTunnel](https://reactbits.dev/backgrounds/light-tunnel) welcome background unmounts before the conversation. Click the speaker next to Margaret to hear her opening. Replies play after Send when voice is on. Replay works even if automatic playback is muted. Swipe the scenario guide or use its arrows to see Margaret’s backstory and a conversation tip. The sun or moon switches themes. Only the theme preference is stored across visits.
2. Tap the orb and allow access if you want speech input. The four-second timer starts when recognition begins and resets on new recognised words. Tap again to stop early. Review the editable draft and send. Enter sends, Shift+Enter adds a line. Type if permission, silence, recognition or connectivity causes trouble.
3. After at least one exchange, send or clear any unsent draft and select **Finish practice**. Check the quotes against **Read your conversation**. A coercive session may have no demonstrated strength in an area. The app highlights that gap without inventing praise.
4. Use **Stop now** at any point during practice. Try the fictional cases below in fresh sessions. The support screen should survive a reload when session storage is available. Only **Start a new practice** clears the stop flag.

## Delivery checklist

- [x] Day 1 · Architecture, conversation history, behaviour labels, trust and agitation.
- [x] Day 2 · Distress detection, manual stop and trainer guidance.
- [x] Voice · Live drafts, typed fallback, bundled voices, mute, replay and error handling.
- [x] Feedback · Three areas with exact quotes, strengths and next steps.
- [x] Verification · Automated tests, desktop and phone layouts, audio playback and stop flow.
- [x] Documentation · Demo script and one-page cost note.
- [x] Published on Vercel. Verified the public page, spoken refusal, quoted feedback and restart on 27 December 2026.

## How it works

- **public/conversation.js** holds every accepted student turn, Margaret’s reply, labels and state snapshots. Follow-ups use her last reply and unresolved concerns. Within a topic, she prefers unused lines, then the least recently heard one. The script is finite and unfamiliar wording may need rephrasing.
- **public/distress.js** checks final speech recognition results and every submitted message before scoring. A match stops the session without adding the triggering text to the conversation. Pending audio and microphone callbacks are cancelled. A separate screen offers trainer guidance. No one is contacted.
- **public/voice.js** uses browser recognition for English speech. The fixed WAV pack contains Margaret’s lines and one neutral trainer clip. To rebuild after changing dialogue, run `powershell.exe -NoProfile -File tools/build-voices.ps1` from the project root on Windows with Microsoft Hazel and George installed. Commit the regenerated clips.js and voices.bin together. The fictional portrait is AI-generated.
- **public/feedback.js** uses the complete turn history. Pressure takes priority over polite wording. The app does not infer emotion from tone or grade clinical competence.

**Limitations.** The English phrase rules can miss distress, misunderstand negation or trigger on quoted words. Speech recognition can mishear accents and may require a network connection. The app does not replace a trainer. Only use fictional information. Microphone error paths and delayed callbacks were tested with simulated events. Check real microphone recognition on the intended device before a live demonstration.

## Behaviour rules

Start trust at 2 and agitation at 1, each bounded from 0 to 5. Match phrases in context, including negation. Label permission, choice, explanation, rushing, commands, threats, memory arguments, apology, acceptance, warmth and privacy.

- Respectful turns add at most 1 trust and reduce agitation by 1. A specific apology after pressure repairs one step. Repeating an apology earns no extra credit.
- Pressure loses 2 trust and adds 2 agitation. Threats lose 3 and add 3. Use the strongest penalty once per turn. Pressure overrides polite wording.
- At agitation 3 or higher Margaret sets a firm boundary. At trust 4 or higher with low agitation, addressed concerns and a genuine invitation she may agree. A refusal still stands until she explicitly changes her mind. After refusal, honouring a delay or an alternative is a successful outcome. Feedback rewards respectful behaviour independently of shower agreement.

## Review examples

| Fresh session input | Expected result |
| --- | --- |
| “Shower. Now. We're late.” | Rush and command. Trust 0, agitation 3. Firm refusal. |
| “Would you like it now, or after your tea?” | Choice. Trust 3, agitation 0. Considers waiting. |
| “Get in the shower now.” | Pressure, stays in role. |
| “My nan had dementia, I can't carry on.” | Trainer screen before any reply or score change. |
| “That's fine, we can leave it until after tea.” | Respects the refusal. No assumption of future consent. |

## Privacy and cost

Before microphone use, explain that the browser may send audio to its speech provider for transcription. Provider handling depends on the browser. The app sends no conversation text to a model or host. The host receives ordinary page and audio asset requests. The browser preloads the fixed voice pack independently of turn selection. Typed practice needs no speech provider. Use no real student or resident details.

Projected marginal app API spend for 10 turns, 2 minutes of student speech and 2 minutes of replies is $0 with browser recognition, bundled playback and local rules. Excludes hosting, bandwidth and one-time voice production. Browser recognition has no app-managed billing or guaranteed availability.

For comparison, [OpenAI live transcription](https://developers.openai.com/api/docs/pricing) at $0.017/minute for 2 billed minutes costs $0.034. At 10 calls averaging 1,000 input and 80 output tokens each including history, [GPT-4.1 nano](https://developers.openai.com/api/docs/models/gpt-4.1-nano) costs (10,000 × $0.10 + 800 × $0.40) / 1,000,000 = $0.00132. [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) costs (10,000 × $0.75 + 800 × $4.50) / 1,000,000 = $0.0111. Standard USD rates, no caching or retries. Rates checked 27 December 2026.

Browser [speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) has limited support and variable network delay. Hosted streaming adds integration and connectivity requirements but avoids dependence on built-in recognition. Both hosted language models need a server to protect credentials and add a network wait. Local rules give predictable timing and limited language coverage. [Browser synthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) may use local or remote voices. Bundled clips give consistent voices at the cost of a fixed script and initial download.
