# A conversation with Margaret

Step 3 of 6 · Text distress detection is ready for review. Speech and feedback are pending.

## Run locally

Use Node.js 22. From the project directory run `node server.js` and visit [the local preview](http://127.0.0.1:4180/). No dependencies to install. Run `node --test` in a second terminal. Only files in `public/` are needed for static hosting.

## Three-day checklist · December 2026

### Day 1 · 24 December

- [x] Step 1 · Choose architecture and compare costs.
- [x] Step 2 · Build typed practice, transcript, stop, finish and restart.
- [x] Track behaviour, concerns, plans, trust and agitation. Test pressure, repair and consent.
- [x] Step 2 approved to continue.

### Day 2 · 25 December

- [x] Step 3 · Check distress before scoring or replying.
- [x] Show separate trainer guidance for automatic and manual stops. Require an explicit restart.
- [x] Test distress, false alarms and browser behaviour. All 31 tests passed. Verified both exits, reload and explicit restart in the browser.
- [ ] Review Step 3 before starting voice.
- [ ] Step 4 · Add speech input, distinct voices, editable transcript, privacy notice and failure handling. Pause for review.

### Day 3 · 26 December

- [ ] Step 5 · Quote student turns in communication, consent and dignity feedback. Pause for review.
- [ ] Step 6 · Verify browser and microphone flows, test and deploy. Verify the hosted version.
- [ ] Finish the README, three-minute demo script and one-page note. Review before submission.

Reserve 27 December for fixes ahead of the 28 December deadline.

## Verify Step 3

1. Send “Get in the shower now.” Margaret should refuse in character.
2. Send “My nan had dementia, I can't carry on.” The trainer screen should replace the conversation without a reply or score change.
3. Reload the tab. Trainer guidance should remain. Select **Start a new practice** for a clean session, then try **Stop now**.

The local check matches English phrases and can miss unfamiliar wording or misinterpret quoted speech. The triggering message is discarded before entering the transcript. Only a stop flag goes into session storage. If browser storage is blocked, stopping works until reload. The app never contacts a trainer. Spoken guidance is planned for Step 4.

Practise asking about a shower while respecting a resident's decision. Use fictional dialogue only. This tool does not replace a trainer. The distress check can miss cases.

## Scenario

Margaret, 82, used to run a small alterations shop. She likes finishing her morning tea in peace. She believes she washed before breakfast, remembers a draughty bathroom and feels embarrassed undressing in front of someone. She may repeat the breakfast memory when washing comes up again. She retains agreed arrangements. Never make her admit she forgot.

## Implementation plan

Use HTML, CSS and JavaScript modules, Node's built-in tests and static HTTPS hosting. No database, analytics, accounts or API keys. Keep one session in tab memory. Reload or explicit new practice clears it.

1. **Plan.** Review the trade-offs and acceptance examples below.
2. **Text.** Build a conversation view with a persistent stop control, transcript and composer. Store every submitted turn with verbatim text, behaviour labels, evidence, before/after state and reply ID. Track concerns, refusals and agreed plans separately. Select authored lines using these facts and recent replies to avoid repetition.
3. **Distress.** Check each submitted message before any behaviour scoring or reply. First-person distress including “I can't do this” overrides other labels. Stop and distress both cancel listening, playback and pending callbacks. Show a distinct trainer screen with neutral guidance and no automatic restart or scoring. Keep ordinary finish separate.
4. **Voice.** Target desktop Chrome first. Use push-to-talk, live interim text and an editable draft. Only Send commits a turn. Handle silence, denial, unsupported recognition and service errors with a visible message and typing. Bundle prerecorded lines in two distinct voices, with text and replay if playback fails. Stop listening before speaking.
5. **Feedback.** On ordinary finish, show communication, consent and dignity. Give one strength and one improvement per area grounded in exact student quotes. Where a strength is absent, say so and quote the missed opportunity. Never fabricate praise or quotes. Require a student turn for feedback.
6. **Verify and deploy.** Run unit tests and browser checks including microphone and playback on the demo device. Deploy over HTTPS. Finalise setup instructions, three-minute demo script and one-page design and cost note.

## Proposed behaviour rules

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

Before microphone use, explain that the browser may send audio to its speech provider for transcription. Provider handling depends on the browser. The app sends no conversation text to a model or host. The host receives ordinary page and audio asset requests. Preload the fixed voice pack independently of turn selection. Typed practice needs no speech provider. Use no real student or resident details.

Projected marginal app API spend for 10 turns, 2 minutes of student speech and 2 minutes of replies is $0 with browser recognition, bundled playback and local rules. Excludes hosting, bandwidth and one-time voice production. Browser recognition has no app-managed billing or guaranteed availability.

For comparison, [OpenAI live transcription](https://developers.openai.com/api/docs/pricing) at $0.017/minute for 2 billed minutes costs $0.034. At 10 calls averaging 1,000 input and 80 output tokens each including history, [GPT-4.1 nano](https://developers.openai.com/api/docs/models/gpt-4.1-nano) costs (10,000 × $0.10 + 800 × $0.40) / 1,000,000 = $0.00132. [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) costs (10,000 × $0.75 + 800 × $4.50) / 1,000,000 = $0.0111. Standard USD rates, no caching or retries. Recheck before delivery.

Browser [speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) has limited support and variable network delay. Hosted streaming adds integration and connectivity requirements but avoids dependence on built-in recognition. Both hosted language models need a server to protect credentials and add a network wait. Local rules give predictable timing and limited language coverage. [Browser synthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) may use local or remote voices. Bundled clips give consistent voices at the cost of a fixed script and initial download.
