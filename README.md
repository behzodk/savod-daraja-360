# Savod360

Choose a text, record a reading, and review differences and pauses directly on the passage. Each built-in story opens a graded comprehension quiz while the device checks the reading. Teachers can add a retelling or review answers.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

The sample class at `/demo` works without any settings.

| Setting                                              | Needed for                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Accounts and saved results                                                                                         |
| `ELEVENLABS_API_KEY`                                 | Optional ElevenLabs fallback for signed-in teachers. Server only: never prefix it with `VITE_`. |
| `SPEECH_MODEL`                                       | Optional: `scribe_v2` (default) or `scribe_v3`                                                                     |

## Set up a new Supabase project

1. Run the files in `supabase/migrations` in order.
2. In the API settings, add `savod` to the exposed schemas.
3. Set the site URL, and point both email templates at the app: `{{ .SiteURL }}/confirm?token_hash={{ .TokenHash }}&type=signup` for confirmation, and the same with `type=recovery` for password reset.
4. For launch, connect an email service and turn on email confirmation.

## Check it

```bash
npm test
npx tsc --noEmit
npm run lint
bash supabase/tests/run.sh   # privacy and limits, on a temporary local database
```

Vercel builds need Node 24.

## How the analysis works

The automatic check runs in a browser worker using [Vosk small Uzbek 0.22](https://alphacephei.com/vosk/models), repackaged as a gzipped tar in `public/vosk-uz-0.22.bin` (48 MiB, Apache 2.0, see `public/vosk-LICENSE.txt`). The browser caches the model. The recording stays on the device.

If local recognition fails and the teacher requests cloud analysis, `src/lib/speech.server.ts` sends the recording to ElevenLabs after checking sign-in, consent and the daily limit. `timing.ts` and `align.ts` line the returned words up with the text. `score.ts` holds every scoring rule. The service's differences are suggestions: none counts until the teacher confirms it. Audio is not stored, only word timings.

The service can silently correct a mispronounced word, and it has not been tested with children. The scoring limits have not been validated in Uzbek classrooms.
