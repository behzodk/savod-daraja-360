# Savod360 v3: make the reading visible

Read `brief.md` first (isolation rules still apply: never touch ../savod-daraja-360, its tables, or ports 8080/8081/3000).
Owner's verdict on v2: too minimal, static, like a report. He wants the original's spirit (marked passage with
hesitation highlights, said-words above, skill switcher Dekodlash/Ravonlik/Tushunish), taken much further:
expressive, dynamic, interactive, a real wow factor for teachers, parents and investors, justified by real technology.
Not generic AI-looking, not minimalist. Structured, professional, purposeful motion, reduced-motion respected.

## Evidence (real API, see src/lib/fixtures/speech-real.json)
Reliable: word timing, pauses, skipped words, changed suffixes, repeats, false starts, where the reading stopped,
nothing returned for silence/noise/other talk. NOT reliable: a mispronounced word is silently corrected (0 of 2 caught)
and a correct word was misheard in 2 of 9 runs. ElevenLabs rates its own Uzbek at 10-20% WER on adults.
Therefore: timing facts are shown as measured; word errors from speech are proposals the teacher confirms;
absence of a proposal never means "read correctly". Never tested on children.

## Honesty rules
- No invented data presented as real. Demo pupils are labelled samples; any example analysis says what it is.
- No unmarked=correct claim when nobody listened: an implausible time (over RULE.maxWcpm) gives no rate, no accuracy, no focus.
- No fallback results when the speech service fails: say so, manual marking continues to work.
- Audio is not stored. Word timings may be stored (rhythm without voice), so replay works later without sound.

## Core contract (new src/lib/timing.ts, pure and tested)
Heard word: { text; start; end; confidence|null } in seconds. `alignReading(tokens, heard)` extends align.ts and returns
{ marks: ProposedMark[], lastWord, timings: ({start,end}|null)[] per passage word, repeats: {word, said, start, end}[],
pauses: {beforeWord, seconds}[] }. A pause is a gap over max(0.8 s, 2.5 x the reader's own median gap+word rhythm);
longer is allowed after sentence ends. `readingInsights(tokens, timings, repeats, pauses, marks)` returns facts each with the
words that prove it: speaking span, words per minute over the span, pace per third of the text, longest pauses and the word
after them, slowest words by seconds per letter, and `errorPattern`: for misreads compare said with the word by shared stem
(ending changed / ending dropped / middle part dropped / different word), plus Uzbek letter pairs o‘/u/o, q/k, x/h, g‘/g.
A pattern needs at least 2 examples; otherwise it is not reported.
Observation gets optional `speech?: { model: string; words timings, repeats, pauses }`, stored in a jsonb column with a size check.
Reading time prefers the measured span when a recording was checked; when it differs from the clock by over 20% say so.

## Product ideas to develop (challenge, improve, drop, add)
1. Reading replay: the text becomes a playable score; words light up in time; pauses open as visible gaps; tap a word to hear it
   while the recording is still in memory; afterwards it replays silently from stored rhythm.
2. Three lenses on ONE passage (words / rhythm / meaning), the original's switcher but the text itself transforms.
3. Pattern finder: "He reads the root and guesses the ending: 3 of 4 errors". Uzbek is agglutinative; nobody else shows this.
4. Compare two readings of one pupil as overlaid rhythm: visible growth.
5. Class view as a living picture of the class, not a table with filters.
6. Parent view: plain words, the child's rhythm, one thing to do tonight.
7. Landing: the visitor plays with a real analysis (computer-voice test reading, labelled as such), no fake AI.
