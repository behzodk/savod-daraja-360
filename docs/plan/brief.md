# Savod360 v2: lead's brief

Isolation rules (every agent)
- Work ONLY in /Users/behzod/codes/savod_360/savod-v2 (branch savod-v2). Another agent is working in the sibling folder savod-daraja-360: never read from, write to, or run commands in it.
- Do not touch the hosted Supabase project, Vercel, git commit/push, or ports 8080/8081/3000. Our dev server is port 8090.
- Do not run npm install/uninstall unless your task says so (parallel installs collide).

## Who and why
Uzbek primary teachers (grades 1-4, about 25-35 pupils) must know, per child, WHY reading fails: word recognition (decoding), fluency, or comprehension. Today they time words per minute by hand and record one number. Savod360 is a digital running record: the teacher listens to one child for 1-3 minutes, marks errors by tapping words, asks about the story, and gets a defensible answer (which skill to work on, which words were missed, what to do next) and progress over time.

## What was wrong with the demo
Scores, diagnosis, pauses and story analysis came from 3 canned profiles; 24 pupils hardcoded; no accounts; public unauthenticated speech endpoint; assessment result unrelated to the child.

## Principles
1. Teacher judges, software measures. Every number is traceable to a mark the teacher made or confirmed. No invented scores.
2. AI is optional and labelled: speech-to-text (ElevenLabs) may PROPOSE word marks from the recording; the teacher confirms. Signed-in users only, opt-in, daily limit. If it fails, nothing is lost and nothing is blocked.
3. Children's data is minimal: name only (no age/birthday). Audio stays in the browser's memory for replay and is discarded; it is sent out only when the teacher asks for AI marks.
4. No official Uzbek words-per-minute norm could be verified, so the target is set by the teacher per class. Defaults are described as a starting point, never as a norm.
5. Few screens, each with one job. No dashboards of vanity numbers, no 0-100 composite scores.

## Structure
Public: / (landing), /login, /signup, /forgot-password, /reset-password, /privacy.
Product: /$space/... where space is "app" (Supabase, auth required) or "demo" (same screens over an in-memory sample class, clearly labelled, nothing saved). One UI, two implementations of one Store interface.
- /$space  : class page, modelled on the "sinf jurnali" (class register): numbered pupils, latest accuracy / correct words per minute / comprehension, focus group, last listened. Filter by focus. Tells the teacher who to listen to next. Class switcher, add pupils by pasting a list.
- /$space/students/$id : progress over time against the target, recurring missed words, history, notes, next step.
- /$space/listen/$studentId : session: choose text -> read (timer, live marking, optional recording) -> check marks (replay, optional AI proposal, last word reached) -> retell (key events checklist) and questions (full/partial/no) -> save. Draft survives refresh. Must support both setups: child reads from paper while teacher taps the device; or child reads from this device and teacher marks afterwards from the replay.
- /$space/records/$id : result: plain-language finding, why (the rule), measures with evidence, marked passage, next activity using this child's own missed words, printable for parents, editable, deletable.
- /$space/texts : built-in graded texts plus the teacher's own; print a text for the child.
- /$space/settings : name, school, class settings, export, delete account.
Old URLs (/dashboard, /students, /assessment/*) redirect.

## Marks (the "pen")
misread, skipped, self-corrected (counts as correct), and last word reached. Pick a pen, tap a word. Substituted word text optional.

## Scoring (pure function over raw data; raw data plus a passage snapshot is what is stored)
wordsRead = index of last word + 1; errors = misread + skipped; accuracy = correct / wordsRead; wcpm = correct / minutes; comprehension = (events told + question points) / possible.
Focus, in order: accuracy < 0.90 decoding; wcpm < target fluency; comprehension < 0.70 comprehension; else independent. Not enough evidence (e.g. very few words read, comprehension skipped) must be said, not hidden. Planner may refine with reasons.

## Language
Uzbek (Latin) is default; full English toggle for investors/partners, stored in a cookie, also ?lang=en. Colocated: const t = useT(); t("uz text", "en text"). Use ‘ (U+2018) in o‘ g‘ and ’ (U+2019) for tutuq belgisi. Reading texts are always Uzbek.

## Visual direction: "the exercise book and the teacher's pen"
- The 12-sheet green school exercise book is known to everyone schooled in Uzbekistan: cover green field, ballpoint blue-violet ink for text and actions, red teacher's pen ONLY for marks/errors, white paper.
- Signature element: the marked passage. Real running-record notation (strike for skipped, underline with the said word above for misread, small hook for self-corrected, bracket for last word). It is the hero of the landing page as a live, tappable exhibit, and the same component is used in the product.
- Type: Commissioner variable (humanist sans; use its FLAR and VOLM axes for display so headings feel pen-made, plain for UI); Andika for anything a child reads. Self-hosted via fontsource.
- Avoid: cream+serif+terracotta, near-black+acid, all-caps eyebrows, one highlighted word in headlines, identical rounded card grids, soft grey shadows everywhere, gradients, middle-dot meta strings, arrows on every button, decorative grids, 01/02/03 unless a real sequence.
- Colour is never the only signal. WCAG AA. 44px targets. Works from 360px phones (teachers use phones) to desktop. Reduced motion respected. Print styles for record and text.

## Stack
TanStack Start (SSR) + React 19 + Tailwind 4 + react-query. @supabase/supabase-js + @supabase/ssr (cookie session so server functions can verify the user). Product routes ssr:false. vitest for pure logic. Remove unused shadcn components and demo code. zod is available.
Database: dedicated Postgres schema `savod` (NOT public). RLS by owner_id = (select auth.uid()); composite foreign keys (id, owner_id) so rows cannot reference another teacher's rows; explicit grants to authenticated only; client-generated uuid for idempotent saves; RPCs for transcription quota and delete-my-account.
