# RationSaathi

RationSaathi helps Indian Public Distribution System (PDS) beneficiaries prepare a demonstration complaint when they receive less foodgrain than expected. It is designed for elderly users, rural households, and people who prefer speaking to filling out a form.

**Hackathon theme** — Public Infrastructure and Civic Services.

## Run with Docker

With Docker and the Compose plugin running, clone the public repository and start the app:

```sh
git clone https://github.com/vikas200267/rationsaathi.git
cd rationsaathi
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) and look for **Voice complaint desk**. Express binds to `0.0.0.0:3000` in the container and serves both the React UI and its API. No `.env`, API keys, or cloud account are required. `.env.example` documents the optional host port and standalone settings.

The first build downloads the pinned Node 24 image and packages from the npm lockfile. The container runs as the unprivileged `node` user. Its named Docker volume stores demo complaints and survives `docker compose down`.

## Try one complete call

For a quick walkthrough without microphone setup, choose **Try guided demo**. Its labelled sample replies use the same lookup, correction and save logic. **Type replies** lets you supply your own answers.

1. To use voice, tap the microphone, grant access, wait for the welcome to finish, and say **English**.
2. Say **I got only three kilos of rice, but I expected five.** Confirm the readback with **yes**.
3. Answer **Karnataka**, **Bengaluru Urban** (or **Bangalore**), and **PHH**, one question at a time.
4. The fictional lookup shows **5 kg**. The reported **3 kg** gives a demo shortage of **2 kg**. Say **yes** to prepare the complaint and hear the summary.
5. Say **Actually, I received two kilos**. The assistant reads the corrected **3 kg** shortage. To revisit a field you can also say **change the district** or **go back**.
6. Say **save the complaint** or **yes** after the final review. The app saves one demo complaint and reads a reference such as **DEMO-1042**. Say **repeat** to hear it again or **end call** to finish.

## Browser speech and verification

Speech input needs a browser with Web Speech recognition, microphone permission, and HTTPS or localhost. RationSaathi prefers an installed on-device recognition pack when the browser exposes one. Other browsers may send audio to their speech service. Read-aloud needs an available voice for the selected language. Check the native language buttons to select English (`en-IN`), Kannada (`kn-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), or Telugu (`te-IN`).

The assistant pauses capture during read-aloud, asks only for missing details, and offers a slower retry after two recognition failures. The guided demo and typed replies use the same state machine, lookup, and confirmation rules.

### Natural replies and dictation

Use your own wording within the ration-shortage workflow. For example, say **Five kilos of rice were due, but the shop handed me three**, **Actually, they gave me two and a half kilos**, or **Could I hear the reference again?** The parser accepts common conversational and mixed-language wording in all five supported languages. It asks again when a quantity or correction is unclear. Saving always requires a clear agreement after the final review. Phrases such as “yes, but wait” keep the draft open.

For device dictation, choose **Type replies**, focus the reply box, use your device’s dictation, and review the text before sending. [Wispr Flow](https://docs.wisprflow.ai/articles/2772472373-what-is-flow) can fill that box if you already have it installed and signed in. It is a separate transcription service that needs internet access. Keep personal identifiers out of dictated replies. The app’s built-in microphone and key-free Docker startup work independently of Wispr Flow.

- **Verified in Chrome** — Native recognition accepted prerecorded test audio supplied as a media track. The full session included a quantity correction, explicit save, and native read-aloud of the saved reference.
- **Capture checks in Chrome and Edge** — The recognizers opened an automated virtual microphone. That route produced no usable transcript in the test environment.
- **Still unverified** — A person speaking into a physical microphone, and native read-aloud or recognition for the four regional languages on devices with the corresponding voices and language support. Automated tests cover their localized conversation and parsing.

## Stack and architecture

React and TypeScript power the UI. Vite builds its assets, and Node.js and Express serve the production page and API from one origin. The conversation uses local rules and requires no external AI model.

| Path | Responsibility |
| --- | --- |
| `src/components/` | Call controls, subtitles, guided and typed replies, and complaint summary |
| `src/conversation/` | Conversation state machine, phrase parsing, and localized prompts |
| `src/hooks/useCall.ts`, `src/voice.ts` | Turn coordination and native browser speech adapters |
| `shared/domain.ts` | Shared models and validation |
| `server/` | Express API, idempotent saves, receipt lookup, and atomic JSON writes |
| `data/entitlements.json` | Fictional entitlement rules |
| `public/assets/` | Locally served typefaces and icons with their licenses |

### Demonstration records and API

Each record matches a state, district, ration-card category, and commodity. The catalog includes Karnataka, Tamil Nadu, Telangana, and Uttar Pradesh. The Karnataka–Bengaluru Urban–PHH rice record is set to **5 kg** so the demo has a repeatable scenario. All amounts are invented and must never be used as official entitlement figures.

- `GET /api/health` checks API readiness.
- `GET /api/entitlements` takes the selection in query parameters and returns a matching fictional record.
- `POST /api/complaints` accepts a structured draft, explicit final confirmation, and a client-generated request ID. The server recomputes the shortage. A retry with the same ID and draft returns the original reference.
- `GET /api/complaints/receipt` takes the same 32-character hexadecimal ID in the `X-Demo-Receipt` header. It returns the saved reference and demo flags. A display reference such as `DEMO-1042` cannot serve as a lookup ID.

### Privacy, limitations, and future integration

Drafts and replies are kept in the client for the current call. The server does not receive recordings or raw transcripts. Obvious personal identifiers are rejected from replies, and the app never asks for a name, Aadhaar number, full ration-card number, phone number, or address. Keep identifiers out of the microphone and typed fields because the browser may process speech separately.

Complaints stay in `data/runtime/complaints.json` locally or in the Compose volume. This prototype is intended for a trusted demo environment. It has no user accounts or abuse controls. The JSON store supports one backend process. The rule-based parser recognizes a bounded set of phrases and can ask callers to rephrase.

A future government integration would require an authorized PDS partner, an approved source for official entitlement rules, consent and retention controls, and a tested government grievance API or sandbox. The prototype never files an official complaint.

## Develop and test

For local development with Node.js 22.18 or later:

```sh
npm ci
npm run dev
```

Vite runs at [localhost:5173](http://localhost:5173) and proxies API requests to Express on port `3001`. For a standalone production run, execute `npm run build` and then `npm start`. Open [localhost:3000](http://localhost:3000).

```sh
npm run typecheck
npm test
npm run build
docker compose config --quiet
```

The automated tests cover end-to-end conversation transcripts in the five supported languages, unsupported language selection, invalid and ambiguous replies, failure recovery, correction and confirmation. HTTP tests exercise all routes, malformed request bodies, case-insensitive request IDs, idempotent retries and receipt retrieval. For a clean container check, run `docker compose build --no-cache` followed by `docker compose up --build`, then open the page on port 3000 and walk through the guided demo.
