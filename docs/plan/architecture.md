# Savod360 v2: architecture

Contracts already in the repo, do not redefine them: `src/lib/types.ts`, `src/lib/store.ts`,
`src/lib/score.ts`, `supabase/migrations/20261226000000_savod_schema.sql`. Look and copy come from
`docs/plan/design.md`. Facts marked [checked] were tried against the installed packages in a
throwaway copy of the project.

## 1. Routes

TanStack file routes in `src/routes`.

| File | URL | Job |
|---|---|---|
| `__root.tsx` | | html shell, language, providers, 404, error |
| `index.tsx` | `/` | landing, SSR |
| `login.tsx` | `/login?next=` | sign in |
| `signup.tsx` | `/signup` | sign up, then "check your email" |
| `forgot-password.tsx` | `/forgot-password` | request the reset email |
| `reset-password.tsx` | `/reset-password` | set a new password |
| `confirm.tsx` | `/confirm?token_hash=&type=` | target of both emails, see 3 |
| `privacy.tsx` | `/privacy` | SSR |
| `$space.tsx` | | layout and guard, `ssr: false` |
| `$space.index.tsx` | `/$space?class=&focus=` | class register |
| `$space.students.$id.tsx` | `/$space/students/$id` | pupil |
| `$space.listen.$studentId.tsx` | `/$space/listen/$studentId` | session |
| `$space.records.$id.tsx` | `/$space/records/$id` | result |
| `$space.texts.tsx` | `/$space/texts?text=` | texts, print one |
| `$space.settings.tsx` | `/$space/settings` | settings |

`$space.tsx`:

```ts
export const Route = createFileRoute("/$space")({
  ssr: false, // children inherit it [checked]
  params: {
    parse: ({ space }) => {
      if (space !== "app" && space !== "demo") throw notFound(); // gives a 404 status [checked]
      return { space: space as Space };
    },
  },
  beforeLoad: async ({ params, location }) => { /* guard below */ },
  component: SpaceLayout,
});
```

Guard, for `app` only: `getSupabase()` is null, or `auth.getSession()` has no session: `throw
redirect({ to: "/login", search: { next: location.href } })`. `getSession` is local and works
offline; it only decides what to render. Data is protected by row level security.
`/login` with a session redirects to `next`. `next` is accepted only when it matches
`/^\/app(\/|\?|$)/`, else `/app`.

Search params are validated with zod and `.catch(undefined)`, so a bad link opens the default view.
Session steps are not URLs; the step lives in the draft.

Old URLs: `/dashboard`, `/students*`, `/assessment*` answer 308 to `/demo` in the request
middleware (section 7). They were a public demo, so `/demo` is their equivalent. No route files.

## 2. Missing configuration

`src/lib/env.ts` exports `supabaseConfig: { url, key } | null` from `import.meta.env.VITE_SUPABASE_URL`
and `VITE_SUPABASE_PUBLISHABLE_KEY`; null when either is empty. Nothing throws at import time.
With null: landing, privacy and `/demo` work fully; auth pages render the form disabled with
"Hisob ochish hozircha sozlanmagan. Namuna sinfni ko‘ring." / "Accounts are not set up yet. Try the
sample class."; `/app` redirects to `/login`; transcription answers `not-configured`.
`ELEVENLABS_API_KEY` is read with `process.env` inside the handler only, never with a VITE_ name.
Commit `.env.example` with the three names and no values.

## 3. Auth

`src/lib/supabase/browser.ts`: `getSupabase()` returns a singleton
`createBrowserClient(url, key, { db: { schema: "savod" } })` or null, and is called only in the browser.
Cookies are written through `document.cookie`, so they are not HttpOnly; the CSP carries that risk.

`src/lib/supabase/request.server.ts`: a new client for every request, never a module-level one
(a shared client would leak one teacher's session to another).

```ts
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";

export function createRequestClient() {
  if (!supabaseConfig) return null;
  return createServerClient(supabaseConfig.url, supabaseConfig.key, {
    db: { schema: "savod" },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (list, headers) => {
        for (const c of list) setCookie(c.name, c.value, c.options);
        for (const [k, v] of Object.entries(headers)) setResponseHeader(k as "Cache-Control", v);
      },
    },
  });
}
```

`getCookies` returns a record and `setCookie` appends, so several Set-Cookie headers survive
[checked]. `setAll` receives no-store headers as a second argument in @supabase/ssr 0.12; pass them on.

On the server, identity is `await client.auth.getClaims()`. Never trust `getSession().user` there.
Call it before the response is produced, because a refresh writes cookies.

Emails: PKCE links open only in the browser that asked for them, and teachers often ask on a computer
and open mail on a phone. Both hosted templates must therefore link to
`{{ .SiteURL }}/confirm?token_hash={{ .TokenHash }}&type=signup` (and `type=recovery`).
`/confirm` shows one button that calls `auth.verifyOtp({ token_hash, type })`; a button, because mail
scanners open links and would use up the token. Then signup goes to `/app`, recovery to
`/reset-password`, which calls `updateUser({ password })`.

Sign-up and forgot-password show the same message whether or not the address exists. Passwords: 8
characters minimum. Sign-out: `auth.signOut()`, `queryClient.clear()`, remove `savod:draft:*` from
localStorage, then a full page load of `/`. `onAuthStateChange("SIGNED_OUT")` from another tab does the same.
First run is `listClasses()` being empty, not a flag.

## 4. Data access

`src/lib/store.supabase.ts` exports `createSupabaseStore(client): Store`; `src/lib/store.demo.ts`
exports `createDemoStore(): Store`. `src/lib/space.tsx` exports `SpaceProvider`, `useSpace(): Space`,
`useStore(): Store`. Components never import a store implementation or the Supabase client. The demo
store is created once per page load, clones on read and write, and a refresh resets it. Its sample
class has 24 pupils with raw observations that give every focus, one unknown, and three pupils never
listened to. Its names are invented.

Mapping: snake_case columns to camelCase; `Profile` is one row or the empty default;
`assessments.word_count` is `tokenize(passage.body).length`, written on save, and never read back.
Never send `owner_id`, `created_at`, `updated_at`. Writes use `.upsert(row, { onConflict: "id" }).select()`,
except the profile (`onConflict: "owner_id"`; it must send `owner_id` from the session because it is
the conflict key). `retell` null and null entries inside `answers` are preserved.
`listLatestAssessments` reads the view `latest_assessments` filtered by `class_id`. Lists page with
`.range()` in blocks of 1000 until a short block, with `id` as last sort key.

| Seen | StoreError |
|---|---|
| fetch failed, `navigator.onLine` false | `offline` |
| 401, `PGRST301`, `PGRST303`, no session | `unauthenticated` |
| no row from `.maybeSingle()`, 23503, 42501 | `not-found` |
| 23514, 22P02, 22003, 22001, 23502 | `invalid` |
| `SV001` | `limit` |
| anything else | `unknown` |

`src/lib/queries.ts` is the only place with keys and mutations. Every key starts with `[space]`:

| Key after `[space]` | Reads | Invalidated by |
|---|---|---|
| `"profile"` | getProfile | saveProfile |
| `"classes", { archived }` | listClasses | save/deleteClass |
| `"students", classId, { archived }` | listStudents | save/deleteStudent(s), deleteClass |
| `"student", id` | getStudent | saveStudents, deleteStudent |
| `"texts"` | listTexts | save/deleteText |
| `"latest", classId` | listLatestAssessments | save/deleteAssessment, delete/move pupil |
| `"assessments", studentId` | listAssessments | save/deleteAssessment |
| `"assessment", id` | getAssessment | save/deleteAssessment |

Mutations put the returned row into its single-row key, then invalidate the lists by prefix. No
optimistic updates. deleteAccount clears the cache. Defaults: staleTime 60 s, retry twice for `offline` and `unknown` only,
`networkMode: "always"`, so being offline is an error we show and not an endless spinner. A
QueryCache/MutationCache `onError` sends `unauthenticated` to `/login?next=`.

Scores are always `score(assessment)` at render. Focus uses the target saved with the assessment; the
progress chart draws the class's current target. Archived pupils leave the register and keep their
page. Deleting a class or pupil needs the name typed; deleting a result needs one confirmation.

## 5. The session

`src/lib/draft.ts`: `loadDraft(space, userId, studentId)`, `saveDraft`, `clearDraft`, and
`useDraft(studentId)`, a reducer over `Draft` that writes on every change.
- `app`: localStorage, key `savod:draft:1:<userId>:<studentId>`. It must survive a killed phone tab
  and a trip to `/login`, so the leave dialog should say "shu brauzerda | in this browser" where
  design.md says tab. `demo`: sessionStorage, user id `demo`.
- Contains ids, a text and marks: no pupil name, no audio. Parsed with zod; anything invalid or older
  than 24 hours is removed. Storage errors are ignored: the session continues in memory.
- Clock: elapsed is `elapsedMs + (Date.now() - runningSince)`. The display ticks, the state does not.
  While it runs, the stored draft is rewritten every second and on `visibilitychange`, each time with
  `elapsedMs` brought up to date and `runningSince` set to now. Loading a draft whose `runningSince` is
  set makes it null, which is the pause design.md asks for, losing at most a second. Hidden for more
  than 5 seconds: pause at the moment it was hidden. Each resume adds one to `pauses`; the sentence
  about pauses is put into `note` once, when saving.
- `Draft.id` becomes `Assessment.id`: pressing save twice, or retrying after a lost answer, makes one row.
  The draft is cleared only after `saveAssessment` resolves.
- Reading needs `lastWord` before continuing; "read to the end" sets the last index. A child who could
  not start is saved with `lastWord: null`. Skipping the retelling sets `retell: null`; new questions
  start as null, which means not asked.
- Choosing another text after marks exist asks first, then clears marks, times, retell and answers.
- Leaving with a recording in memory uses `useBlocker` and `beforeunload`. Hold a screen wake lock while
  reading, where supported.
- Only the paper set-up may continue without a microphone.
- Editing a saved record opens the check and understand steps with the assessment as initial state;
  passage and `assessedAt` stay as they were.

`src/lib/recorder.ts`: `useRecorder()` returns `{ state: "idle"|"asking"|"recording"|"stopped"|"denied"|"unsupported"|"failed", start, stop, discard, recording: { blob, url, seconds } | null }`.
- MIME: the first that `MediaRecorder.isTypeSupported` accepts of `audio/webm;codecs=opus`,
  `audio/mp4`, `audio/ogg;codecs=opus`; else the browser default. Use `recorder.mimeType` for the Blob,
  never a fixed "audio/webm": Safari records mp4.
- `audioBitsPerSecond: 32000`, mono, echo cancellation and noise suppression off (they cut quiet children).
- `start()` without a timeslice: Safari mp4 fragments and webm without duration both seek badly. Take
  seconds from the clock, not `audio.duration`, which can be Infinity for webm.
- Stops itself after 5 minutes. Tracks are stopped and the object URL revoked on discard, save and unmount.
- The clock and the recorder are independent: a refused or failing microphone never stops the timer
  or the marking. `track.onended` (an incoming call) keeps what was recorded.
- Memory only: never IndexedDB, storage or the server, except the request in section 6.

## 6. Proposed marks from the recording

`src/lib/speech.functions.ts` exports `transcribe`, a POST server function taking FormData with `audio`
and `seconds`. The passage is not sent; alignment runs in the browser. It always returns
`{ ok: true, words: { text: string }[], remaining: number } | { ok: false, code: SpeechErrorCode }`
and throws only for bugs. The validator checks only `instanceof FormData`; everything else is
checked in the handler so that it can answer with a code. `src/lib/speech.server.ts` makes the call.

Order, cheapest first, quota last before the paid call:
1. `ELEVENLABS_API_KEY` and Supabase configured, else `not-configured`.
2. `getClaims()`, else `unauthenticated`.
3. `audio` is a Blob of 1 KB to 4 MB (`bad-audio` / `too-large`), base type audio/webm, audio/mp4 or
   audio/ogg, or video/webm, or video/mp4 (`bad-audio`); `seconds` between 1 and 240, else `too-long`.
4. `rpc("claim_transcription")` with the teacher's own client. `allowed: false` gives its `reason` as the
   code. An RPC error gives `failed`: the limit fails closed.
5. POST `https://api.elevenlabs.io/v1/speech-to-text`, header `xi-api-key`, form fields `model_id=scribe_v2`,
   `language_code=uz`, `timestamps_granularity=word`, `tag_audio_events=false`, `diarize=false`, `file` named by its
   type; `signal: AbortSignal.timeout(25_000)`. Do not send `no_verbatim`: false starts matter here.
6. Keep `words` with `type === "word"`. None: `nothing-heard`. Timeout: `timeout`. Any other failure: `failed`.
   Log status and code only, never the body, words or audio.

A failed call still uses one of the 40 daily attempts; a refund would be a way around the limit. The
1500 calls a day over all teachers cap the bill. The host's function limit must be at least 30 s.

Copy: design.md 5.7 for `daily-limit`, `nothing-heard`, `timeout` and `failed` ("Service failed"),
`too-long` and `too-large` ("Too long"). `no-consent` opens the consent dialog. The rest:

| Code | Uzbek | English |
|---|---|---|
| `not-configured` | Yozuvdan xatolarni qidirish hozircha yoqilmagan. | Looking for errors in the recording is not available yet. |
| `unauthenticated` | Hisobingizga qaytadan kiring. Belgilaringiz saqlanib turibdi. | Please log in again. Your marks are kept. |
| `service-limit` | Bugun xizmat band. Hozir o‘zingiz eshitib belgilang. | The service is full today. For now, listen and mark yourself. |
| `bad-audio` | Bu yozuvni tekshirib bo‘lmaydi. O‘zingiz eshitib belgilang. | This recording cannot be checked. Listen and mark it yourself. |
| `offline` (set in the browser) | Internet yo‘q. O‘zingiz eshitib belgilashingiz mumkin. | You are offline. You can still listen and mark. |

`src/lib/align.ts`: `proposeMarks(tokens: Token[], heard: string[]): { marks: ProposedMark[]; lastWord: number | null }`.
Rework the edit distance of `src/lib/savod/align.ts` over `normalizeWord`: repeated and extra heard words
are ignored; passage words after the last matched word are unread, not skipped; if fewer than 40% of the
words up to there match, return no marks, which the screen reports as `nothing-heard`. The recogniser
tends to correct children, so the screen says it can miss errors. Proposals are never saved until
accepted, and never replace a mark the teacher made.

The button exists only in `app` with a finished recording. Without `speechConsentAt` it opens the consent
dialog, whose agreement saves the profile first. `/privacy` must also say that the recording leaves
Uzbekistan and that ElevenLabs may keep it: switching retention off is an enterprise-only option there.
The database refuses calls without consent, not only the screen.

## 7. Request middleware

`src/start.ts`: `requestMiddleware: [errorMiddleware, csrfMiddleware, pageMiddleware]`. Declaring a start
instance switches off the framework's default CSRF check, and today's file has none [checked].

- `csrfMiddleware = createCsrfMiddleware({ filter: (c) => c.handlerType === "serverFn" })`. It accepts
  same-origin `Sec-Fetch-Site`, else a matching Origin or Referer; anything else is 403 [checked].
- `pageMiddleware`: the 308s; 413 for a server function POST whose Content-Length is missing or
  above 4,300,000 (before the body is buffered) [checked]; language; nonce; headers. It calls
  `next({ context: { lang, nonce } })` and edits `result.response.headers`. Do not import
  `@tanstack/react-start/server` in this file, it is part of the browser bundle too.

Headers on every response the app renders: `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=()`,
`Strict-Transport-Security: max-age=31536000`, `X-Frame-Options: DENY`, and for HTML `Cache-Control: private, no-cache`
unless one is set (pages depend on a cookie). In production builds only, because Vite's dev scripts have no nonce:

```
default-src 'self'; script-src 'self' 'nonce-N'; style-src 'self' 'unsafe-inline'; font-src 'self';
img-src 'self' data:; media-src 'self' blob:; connect-src 'self' <supabase origin>; object-src 'none';
base-uri 'none'; form-action 'self'; frame-ancestors 'none'
```

`src/router.tsx` passes `ssr: { nonce: getGlobalStartContext()?.nonce }` to `createRouter`
(`getGlobalStartContext` from `@tanstack/react-start`; undefined in the browser). The shell renders
`<meta property="csp-nonce" content={nonce}>`, which the client router reads. All framework scripts
then carry the nonce [checked]. No Google Fonts links, no inline scripts of our own.

## 8. Language

- Server: `?lang=` if uz or en, else cookie `lang`, else `uz`. A valid `?lang=` also sets the cookie
  (`Path=/; Max-Age=31536000; SameSite=Lax`).
- `src/lib/lang.ts`: `getLang = createIsomorphicFn().server(() => getGlobalStartContext().lang).client(() => document.documentElement.lang === "en" ? "en" : "uz")`.
- The root route's `beforeLoad` returns `{ lang: getLang() }`; `RootShell` renders `<html lang={lang}>`. The browser
  therefore starts from what the server printed and there is no mismatch.
- `src/lib/i18n.tsx`: `LangProvider`, `useLang(): { lang, setLang }`, `useT(): (uz: string, en: string) => string`.
  `setLang` writes the cookie and `document.documentElement.lang`, then `router.invalidate()`. No reload: a
  recording may be in memory. `head` uses `match.context.lang`.
- `src/lib/format.ts`: dates and numbers with own month names, not `Intl` for Uzbek (server and browser
  differ), time zone Asia/Tashkent in both. Percentages are rounded down, so 89.9% never prints as 90%
  beside a "below 90%" finding; words per minute likewise.
- Anything a child reads has `lang="uz"`.

## 9. The scoring rule

| Order | Condition | Focus | Reason |
|---|---|---|---|
| 1 | accuracy below 90% | decoding | `accuracy-low` |
| 2 | fewer than 20 words read | none | `too-few-words` |
| 3 | 90-94% and slower than the target | decoding | `accuracy-borderline-and-slow` |
| 4 | slower than the target | fluency | `rate-below-target` |
| 5 | comprehension below 70%, text finished | comprehension | `comprehension-low` |
| 6 | accuracy 90-94%, whatever else is missing | decoding | `accuracy-borderline` |
| 7 | time, target or comprehension missing, or text unfinished | none | what is missing |
| 8 | everything met | independent | `all-met` |

Changes from the brief, and why:
- Running records commonly use 95-100% as independent, 90-94% as instructional and below 90% as too
  hard ([Hertfordshire guide](https://www.hertfordshire.gov.uk/microsites/local-offer/media-library/documents/resource-area-documents/spld-assessing-reading-using-running-records.pdf)).
  The brief called a child at 91% independent; that band needs help with words (rows 3 and 6).
- Sorting by accuracy and speed together, with 95% as the line and accuracy worked on before speed, is
  used in classroom practice ([Utah handout](https://www.uen.org/syc/downloads/Handout11_QuadSortsDefined.doc)). It is a handout, not
  a validated instrument, and DIBELS 8 cut points vary by grade and season.
- With under 20 words, decoding is still named when the errors alone would keep accuracy below 90%
  over 20 words (three errors). Otherwise the weakest readers would get no answer.
- A low comprehension result is withheld when under 90% of the text was read: the questions covered
  parts the child never saw.
- Without a target or a time, low comprehension is still reported, with a caution.
- A pace above 250 words a minute is treated as a timer mistake.

Not verified, so never present them as norms: 70% for comprehension, 20 words, 3 points, 250 words a
minute, and any of these bands for Uzbek, whose long suffixed words may make errors per word more
frequent. Inserted words are not recorded; standard running records count them as errors, so accuracy
here can be slightly high. Say "in this text", never "this child is". Always show the reason, and every
caution. One session is one observation.

`tokenize` is frozen: stored marks are word indexes. Render a word as `before + text + after`, separated by
spaces, and start a paragraph when `paragraph` changes.

## 10. Threats

| Threat | Answer |
|---|---|
| Teacher reads or changes another's pupils | RLS on every table, composite foreign keys, proved by `supabase/tests/run.sh` |
| Anonymous access through the public key | no grants to anon in `savod` |
| Paid speech service used by strangers | sign-in, consent, 40 a day, 1500 a day in total, size limits, CSRF check |
| Long audio squeezed into 4 MB at a low bitrate | possible, since the server cannot read the duration cheaply; bounded by the two daily limits. Also set a spending cap at ElevenLabs |
| Mass sign-ups to exhaust the 1500 | email confirmation, Supabase rate limits; the result is no proposals that day, nothing else |
| XSS stealing the readable session cookie | React escaping, no `dangerouslySetInnerHTML`, CSP with nonce |
| Text or name used as an injection | text is rendered, never interpreted; CSV export prefixes cells that start with `= + - @`, tab or CR with `'` |
| Open redirect after login | `next` limited to `/app` |
| Cached private page | no-cache HTML, no-store with auth cookies, server client per request |
| Shared school computer | sign-out clears cache and drafts; drafts hold no names and expire in 24 hours |
| Children's voices | off by default, memory only, sent only on request, never logged |
| Leaving the service | JSON export of everything; `delete_my_account` removes auth user and all rows at once (backups follow Supabase's schedule: say so in /privacy) |

## 11. Tests

- `npx vitest run`: `score`, `align` (skips, repeats, stops early, unrelated speech), `draft` (round trip, expiry,
  corrupt JSON), `store.demo` (the Store rules: idempotent save, cascade, archive, not-found),
  `store.supabase` (row mapping and error table, pure functions), `content` (ids, limits, apostrophes),
  `speech` (each code, with `fetch` stubbed; quota refused means no fetch).
- `vitest.config.ts` has only the `@` alias and `environment: "node"`. Without it vitest loads vite.config.ts,
  whose router plugin rewrites `src/routeTree.gen.ts` on every test run.
- `supabase/tests/run.sh`: isolation, limits, quota under concurrency, deletion.
- By hand on port 8090, at 360 px and 1280 px, in both languages: demo from register to saved record; refresh
  in every step; microphone denied; offline save then retry; keyboard only; print a record and a text; no
  Supabase variables; `npm run build` and a page load with the CSP on and an empty console. Safari on iPhone: record and replay.

## 12. Work packages

Nobody edits `types.ts`, `store.ts`, `score.ts`, `content.ts`, the migration or `package.json`; ask the lead.
Nobody edits `src/routeTree.gen.ts` by hand: only the dev server writes it, and only the lead commits it.
Wave 1 is A and B. Wave 2 is C, D and E, in parallel, once A and B type-check.

**Lead, before wave 1:** `package.json` gets `"test": "vitest run"` and `"engines": { "node": "24.x" }`. Building with the Vercel
preset fails on Node 22.23 inside nitro's file tracing and works on Node 24.18 [checked].

**A. Foundation.** `vitest.config.ts`, `.env.example`, `src/start.ts`, `src/router.tsx`, `src/styles.css`, `src/routes/__root.tsx`,
`src/lib/{env,lang,format}.ts`, `src/lib/i18n.tsx`, `src/lib/supabase/*`, `src/components/ui/*` (delete what design.md does not
keep), and from design.md section 4, in `src/components/`: Button and Field (in `ui/`), Cover, ProductHeader,
DemoBanner, LangToggle, MarkedPassage, PenBar, WordStrip, Finding, Measures, ActivitySteps, Notice,
ConfirmDialog. Performs the deletions below first.

**B. Data.** `src/lib/{store.supabase,store.demo,demo-data,queries}.ts` and their tests, `src/lib/space.tsx`,
`src/lib/content.test.ts`.

**C. Session.** `src/routes/$space.listen.$studentId.tsx`, `src/components/listen/*` (with StepLine, Dock, Recorder, Player),
`src/lib/{draft,recorder,align,speech.functions,speech.server}.ts` and tests. Exports `ObservationEditor` from
`src/components/listen/ObservationEditor.tsx`: the check and understand steps, with props
`{ value: Observation; onChange: (value: Observation) => void }`; D uses it to edit a record.

**D. Class and results.** `src/routes/$space.tsx`, `$space.index.tsx`, `$space.students.$id.tsx`, `$space.records.$id.tsx`,
`$space.texts.tsx`, `$space.settings.tsx`, `src/components/{class,student,record,texts,settings}/*`
(with Register, UpNext, ProgressChart), `src/lib/up-next.ts` with a test, `src/lib/export.ts`.

**E. Public.** `src/routes/{index,login,signup,forgot-password,reset-password,confirm,privacy}.tsx`, `src/components/{landing,auth}/*`.

Contract between A and the others, with the behaviour of design.md section 3. Controlled components;
undo history belongs to the parent. An accepted proposal becomes a Mark with `fromSpeech: true`.

```ts
MarkedPassage(props: {
  body: string;
  mode: "live" | "check" | "last" | "view";
  marks: Mark[];
  lastWord: number | null; // null: draw every mark, no bracket
  pen?: MarkKind; // live and check
  proposed?: ProposedMark[];
  selected?: number | null; // check
  onMarks?: (marks: Mark[]) => void;
  onSelect?: (word: number | null) => void;
  onLastWord?: (word: number) => void; // last
})
PenBar(props: { pen: MarkKind; onPen: (pen: MarkKind) => void; onUndo?: () => void; disabled?: boolean })
WordStrip(props: {
  body: string;
  word: number;
  marks: Mark[];
  proposed?: ProposedMark;
  onMarks: (marks: Mark[]) => void;
  onAnswer?: (isError: boolean) => void; // for a proposal
})
Finding(props: { score: Score; targetWcpm: number | null; compact?: boolean })
Measures(props: { score: Score; seconds: number; targetWcpm: number | null })
ActivitySteps(props: { activity: Activity; missed: string[] })
```

**Lead, after wave 2:** remove dependencies nothing imports, run all tests, build, and walk through section 11.

Delete (A): `src/routes/{_app,_app.dashboard,_app.students.index,_app.students.$id,assessment,assessment.setup,assessment.reading,assessment.retelling,assessment.question,assessment.result,index}.tsx`,
`src/components/savod/`, `src/hooks/use-mobile.tsx` with `ui/sidebar.tsx`, and `src/lib/savod/` except `align.ts`, which C deletes after
reworking it. Keep `src/server.ts`, `error-capture.ts`, `error-page.ts` and `lovable-error-reporting.ts`: the
project is connected to Lovable. `liverpool_beatles.pdf` at the root looks unrelated; the owner decides.

Hosted setup, for the owner after review: apply the migration, add `savod` to the exposed API schemas,
confirm that `delete_my_account` may delete from `auth.users` there, turn on email confirmation, leave
anonymous sign-ins off, change the two email templates, set the site URL, set the three variables.
