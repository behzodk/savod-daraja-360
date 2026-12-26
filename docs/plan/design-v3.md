# Savod360 v3: design
Status: final, build what is written here. `v3-brief.md` wins over this file; this file wins over `design.md`. Anything not mentioned here (auth errors, form rules, up-next order, scoring, finding sentences, live-region wording) stays as in `design.md`. Copy is `uz | en`, exact; pass both to `t()`. `{x}` is a value.

**Data.** `src/lib/timing.ts`, `Speech` on `Observation` and `Draft`, and `HeardWord` times already cover this design; use their shapes. **No extra stored field is needed.** Two unstored additions:
- `levels: number[]` in `recorder.ts`: one microphone level per 0.2 s, in memory only (package B). For the live strokes.
- `src/lib/event-sentences.ts`, `Record<passageId, number[][]>`: which sentences carry each event of a built-in text (package F). For the meaning lens.

## 1. What is flat, and why
| Screen | Problem |
|---|---|
| Result `/records/$id` | It opens with a sentence, a paragraph, a disclaimer and a homework list. The child's reading, the only thing here that nobody else can show, is below the fold on both 1280 and 390. It cannot be touched. This is image 1.png with better type. |
| Class `/$space` | A spreadsheet beside a list of five identical buttons. All 14 pupils look the same until you read numbers. On a phone the first screen is five "Tinglash" buttons and no class. |
| Pupil | A four-point line that is almost flat (23, 21, 26, 24), then the same numbers again as rows. Bekzod read "Akmalning daftari" twice, 39 days apart, and the page never lets you compare the two. |
| Check step | The most valuable moment, evidence meeting judgement, is a form: yes/no buttons, a time field, a grey button. A 52-word text finished in 6 seconds shows "52 so‘zdan 51 tasi to‘g‘ri" with no objection. |
| Reading step | While a child reads aloud, the only thing that moves is the clock. The microphone is a 96px bar. |
| Landing | The passage is good, but it only answers with a changed sentence. Nothing shows time, voice or machine work. The green half of the hero is empty. |
| Texts, settings, auth | Correct and anonymous. |

Root cause: v2 took "no decoration" to mean "no picture". The original image worked because the text itself was the picture, three questions could be asked of the same text, and yellow showed a thing teachers feel but cannot record: hesitation. Its weakness was invented 0-100 scores. We keep the first part and replace the second with measurements.

## 2. Concept
**The page remembers how it was read.** The exercise book stays, and becomes active: the child's voice writes on it. The first thing a child writes in a first-grade exercise book is rows of slanted strokes, *tayoqcha*. Savod360 writes one stroke for every fifth of a second of the child's voice, under the word being read. A quick word gets two strokes, a hard word gets twelve. When the voice stops, the pen lifts and the page turns marker yellow. In the Rhythm lens the text itself stretches, so a hesitation is a hole in the sentence that anyone can see.

**Signature element: the strokes (`tayoqcha`).** Five strokes are one second, everywhere, always: replay, live recording, comparison, landing. Every fifth stroke is taller, so seconds can be counted. Nothing else may be drawn as a row of slanted strokes.

**Supporting element: the page miniature.** The same marked passage shrunk to a thumbnail (word bars, red errors, yellow waits). It stands for a reading in the class, on the pupil page and in history, and works for readings with no recording.

This evolves the exercise-book identity: cover green, white page, ballpoint ink, red pen, pencil. The only added tool is the yellow marker. All boldness is on the page; the controls around it stay quiet.
### 2.1 Colour
Existing tokens in `styles.css` stay. Three are added. Contrast is computed with the WCAG 2 formula.
| Token | Hex | The one meaning | Contrast |
|---|---|---|---|
| `--color-marker` | #FFE06B | The reader waited here. Never a warning, never "look at this" | ink on it 9.46, pen 4.68, pencil 5.04, ink-soft 5.30. On paper 1.30, so it never carries meaning alone |
| `--color-marker-ink` | #7A5900 | Edge, dots and seconds of a wait | on marker 4.95, on paper 6.45, on leaf 5.86 |
| `--color-told` | #CFEED8 | The child told this part of the story | ink 9.90, ink-soft 5.55, cover-deep 6.26. On paper 1.24, so always with a `cover-deep` edge |

| Kept | Hex | Meaning and contrast |
|---|---|---|
| paper / ink | #FFFFFF / #272783 | Page / text, strokes, primary action. 12.32 |
| cover | #8ECFA4 | The desk under a page. ink on it 6.81. Never ink-soft or pen on it |
| cover-deep | #215D3B | Page edge, target line. 7.80 on paper |
| leaf | #EBF7EE | Second surface: dock, notes. ink-soft 6.27, pen 5.54 |
| ink-soft | #51587D | Not yet read, not told, secondary text. 6.90 on paper |
| pen | #C4111A | An error the teacher made or confirmed. 6.10 on paper |
| pencil / pencil-wash | #5B5D65 / #EDEEF1 | A machine proposal, unconfirmed. 5.66 |

No gradients, no dark theme, no traffic-light pupils, no purple for AI. The machine is pencil.
### 2.2 Type
Commissioner (UI, display, with its FLAR and VOLM axes) and Andika (anything a child reads) stay: both are self-hosted and specific to this product.
| Token | Value | Use |
|---|---|---|
| `text-display` | clamp(2.5rem, 1.5rem + 4vw, 4.5rem) / 1.0, wght 680, FLAR 100, VOLM 80, -0.03em | Landing h1 and close only |
| `text-title` | clamp(1.75rem, 1.4rem + 1.4vw, 2.75rem) / 1.12, 640, FLAR 100, VOLM 50 | One h1 per page |
| `text-heading` | 1.25rem / 1.3, 620 | h2 |
| `text-insight` (new) | 1.375rem / 1.35, 520, FLAR 40 | An insight sentence |
| `text-lead`, `body`, `small`, `said` | 1.1875 / 1 / 0.875 / 0.8125rem | as now |
| `text-reading` | clamp(1.375rem, 1.2rem + 0.9vw, 1.875rem) | Passage |
| `text-reading-hero` (new) | clamp(1.375rem, 1rem + 1.7vw, 2.375rem) | Landing passage only |

Numbers are tabular. Sentence case. No all-caps labels, no monospace, no middle dots between facts, no arrows on buttons.
### 2.3 Space and shape
- 4px scale; gutters 16 / 24 / 32. Widths: register 70rem; new `--container-desk: 76rem` for a page lying on cover.
- **Desk and page:** on landing, result, pupil and class the top zone is `cover`, and a white page (2px radius, 1px `cover-deep` edge, no shadow) lies on it and hangs 48px over its lower edge onto white. This overlap is the layout device of the product. One per screen.
- Radius by role stays (sheet 2, mark 4, field 6, action 10, pen 999, dock 16). Lens tabs: 8px top corners, 0 bottom, like index tabs cut into a book.
- Targets 44px, session buttons 56px. Alignment is left; only the timer is centred.
### 2.4 Motion
`--ease-pen: cubic-bezier(.3,0,.2,1)`; `--ease-page: cubic-bezier(.2,.8,.2,1)`. Use WAAPI or CSS. Animate only `transform`, `opacity`, `clip-path`.
| What | Trigger | Duration | Reduced motion |
|---|---|---|---|
| Pen mark drawn | Tap or confirm | 140ms ease-pen | Instant |
| Strokes written | Replay: true time. Reveal: 6x speed, at most 3.5s in total | `steps(n)` clip-path per word | All strokes present at once |
| Text stretches between lenses | Lens change | 420ms ease-page, FLIP translate on words in the viewport | Instant swap |
| Yellow moves from word to gap | Same change | 420ms, starts at 80ms | Instant |
| Pencil becomes pen | "Yes" on a proposal | Dashes fade 120ms, pen draws 180ms | Instant |
| Rejected proposal | "No" | Fades 120ms | Instant |
| Miniature opens into the page | Link to a pupil or result | View Transition, 320ms ease-page, only the tapped miniature is named | Plain navigation |
| Insight points at its words | Tap or focus on an insight | Other words fade to ink-soft in 160ms | Instant fade state |
| Live stroke | Every 0.2 s of recording | Appears, no easing. The row shifts by whole strokes | Same: it is data, not decoration |

Rules: nothing moves on scroll or hover; no counting numbers. Exactly one automatic motion per screen, once: the reveal on landing, on the first result after saving, and when an analysis arrives. Anything over 5 s has a visible stop button. Replay under reduced motion still advances the current-word highlight, because the person asked for it, but nothing slides.

## 3. The replay and the three lenses
### 3.1 Anatomy
```
1280 (page on the desk)
      ____________  _______________  ______________
     | So‘zlar    || Ritm          || Ma’no        |   <- LensTabs, on the page's top edge
     | 27 / 31    || 62 so‘z/daq.  || 3 / 9        |
 ____|            |________________________________________________________
|                                                                          |
|  Akmal maktabga [ketayotganda] daftarini -uyda- qoldirganini esladi.     |
|                                avtobusni                                 |
|  U tezda ortiga qaytdi. Daftarini olib [chiqquncha] avtobus ketib qoldi. |
|                                                                          |
|  legend: only the marks present on this page                             |
|--------------------------------------------------------------------------|
|  (>) |||||==||||||||x||||======||||||||||==|||||||    0:12 / 0:30   1x   |  <- RhythmBar
|__________________________________________________________________________|

Rhythm lens, same line:
  Akmal   maktabga  [ 3,1 s ............... ]  ketayotganda  daftarini
  ||      ||||                                 ||||||        ||||

360 (page is full width, tabs share the row)
| So‘zlar | Ritm   | Ma’no  |     | So‘zlar | Ritm   | Ma’no  |
| 27/31   | 62     | 3/9    |     | 27/31   | 62     | 3/9    |
| Akmal maktabga           |     | Akmal    maktabga         |
| [ketayotganda] daftarini |     | ||       ||||             |
| -uyda- qoldirganini      |     | [3,1 s ...............]   |
| esladi. U tezda ortiga   |     | ketayotganda              |
|--------------------------|     | ||||||                    |
| (>) ||==|||x||====||  1x |     | daftarini   uyda          |
```
- Tabs replace the original's 0-100 scores with the measurement itself. No value: `–`, with `o‘lchanmagan | not measured` for screen readers. The value never includes unconfirmed proposals. `role="tablist"`, Left/Right moves, and the panel is the same DOM passage. On a result the first lens is the one that matches `score.focus`: decoding words, fluency rhythm, comprehension meaning; otherwise words.
- Each lens has one question above the text, `text-small ink-soft`:

| Lens | Tab | Question |
|---|---|---|
| words | So‘zlar \| Words | Qaysi so‘zlar boshqacha o‘qildi? \| Which words were read differently? |
| rhythm | Ritm \| Rhythm | Qayerda tez, qayerda to‘xtab o‘qidi? \| Where did the reading flow, and where did it stop? |
| meaning | Ma’no \| Meaning | Hikoyaning qaysi qismini aytib berdi? \| Which parts of the story were retold? |
### 3.2 What each thing looks like
| Data | Words lens | Rhythm lens | Meaning lens |
|---|---|---|---|
| Word duration | Not shown | Strokes under the word: n = max(1, round(seconds / 0.2)) | Not shown |
| Wait (`pauses`) | Marker behind the word that follows it, 4px radius, 1px marker-ink bottom edge | Marker gap *before* the word: width n x pitch, one 2px marker-ink dot per 0.2 s, seconds written in it | Not shown |
| Repeat | A small loop arrow before the word, ink, 1.5px | The repeated part gets its own strokes on a second row under the word, joined by the loop. A false start that shares its word's times gets only the loop | Not shown |
| Misread, confirmed | Solid pen underline and `said` above. In `said`, letters that differ are weight 700; shared letters 450 | Pen underline, no `said` | Not shown |
| Skipped, confirmed | Pen strike | Strike, no strokes | Not shown |
| Self-corrected | Pen hook | Hook | Not shown |
| Proposal, open | Pencil dashes on pencil-wash, `said?` above | Same, no `said` | Not shown |
| Stopped here | Pen bracket, following words ink-soft | Same | Same |
| Event told | - | - | Its sentences on `told` with a 2px cover-deep left edge |
| Event not told | - | - | Its sentences ink-soft with a dotted ink-soft underline |
- Wait and misread can share a word: marker behind, pen in front (4.68). Precedence on one word: selection outline, pen, pencil, marker.
- A word without a time (`null`) has no strokes and, on tap, says so. Never interpolate.
- **Legend** under the passage lists only what is present, with a drawn sample: `Kutib qoldi | Waited`, `Boshqacha o‘qidi | Read differently`, `Tashlab ketdi | Skipped`, `O‘zi tuzatdi | Self-corrected`, `Qaytardi | Repeated`, `Taklif, tasdiqlanmagan | Suggested, not confirmed`. In rhythm it starts with five strokes and `5 ta tayoqcha = 1 soniya | 5 strokes = 1 second`.
### 3.3 Geometry
- Words lens: as in `design.md` 3.1, line-height max(2.2em, 48px). Words never move when marked.
- Rhythm lens: line-height max(2.9em, 68px). Each word is `inline-block` with `min-width = n x pitch`, text left-aligned, strokes from 0.42em below the baseline. Pitch 4px and stroke 1.5px below 640px; 5px and 1.75px above. Stroke height 11px, every fifth 16px, leaning 15deg right. One SVG `<path>` per word, `aria-hidden`.
- A gap is an `inline-block`, 1.5em high, glued to nothing: a line may break on either side of it. Minimum 28px, so its seconds fit; label `3,1 s`, 13px.
- Caps, so nothing exceeds a 328px line: a word draws at most 40 strokes (8 s), a wait at most 30 dots (6 s). Beyond that the row ends in a double slash and the exact seconds are written. The number is always the true one.
- At 360px "qoldirganini" (22px Andika) is about 130px, so 32 strokes (6.4 s) fit before the word widens the line.
- Text over 150 words: FLIP only for words in the viewport; the rest swap.
- FLIP: read all rects, change `data-lens`, read again, animate each word from its old position. Width changes are not animated.
### 3.4 Replay
`useReplay` is one clock. With sound its time is `audio.currentTime`; without, `performance.now()`. It publishes through a subscription and sets a `data-now` attribute imperatively; React does not render 60 times a second.
- Before the current word: ink. Current: ink-wash background and a 2px ink bar on its left. After: ink-soft. Strokes are written with `steps(n)` as the word lasts. In a wait the dots fill one by one and nothing else moves: the viewer waits as long as the child did. That is the wow, so waits are never shortened.
- Pressing play in the words lens moves to rhythm once; if the person goes back, stay there. The page scrolls only if the current line leaves the viewport, and stops doing so for this replay after a manual scroll.
- `RhythmBar` is the overview and the scrubber: words are ink segments, waits marker blocks with a marker-ink edge, confirmed errors pen ticks. 44px high, `role="slider"`, arrows move one word, value text `{t} soniya, “{word}” | {t} seconds, “{word}”`.
- **Key places** (`Muhim joylar | Key places`): plays only open proposals and waits, each from 0.6 s before to 0.4 s after. A teacher hears a two-minute reading in about fifteen seconds.

| State | What happens |
|---|---|
| Recording in memory | Sound and page together. Speed 1x, 0.75x. A word tap offers `Eshitish \| Hear it` |
| Timings stored, no sound | Same replay, silent, 1x or 2x. Under the bar: `Ovoz saqlanmagan, ritmi saqlangan. \| The voice was not kept, only its rhythm.` |
| Reload during a session | As above if `draft.speech` exists, otherwise as below |
| No recording, reading time trusted | Section 3.6 |
| Time implausible or missing | No replay, rate or strokes. `Vaqt ishonchli emas, ritmni ko‘rsatib bo‘lmaydi. \| The time is not reliable, so there is no rhythm to show.` with `Vaqtni tuzatish \| Correct the time` |

Sound slices: decode the blob once with `decodeAudioData` and play slices with `AudioBufferSourceNode`. Seeking inside a MediaRecorder webm through `<audio>` is unreliable. If decoding fails, hide the word sound, keep the full player.
### 3.5 Tap and keyboard
- In `view` the words are now buttons. Tap opens **WordNote**: a card under the word on desktop, a bottom sheet on a phone (at most 40% high, the passage scrolls so the word stays visible). It holds the word at 1.75rem, `said` stacked beneath it with equal letters aligned, its strokes, one sentence per fact, and `Eshitish`. In `check` the same facts appear in the dock above the pens.

| Fact | uz | en |
|---|---|---|
| Time | Bu so‘zga {s} soniya ketdi. | This word took {s} seconds. |
| Wait | Undan oldin {s} soniya to‘xtadi. | There was a {s} second stop before it. |
| Said | “{said}” deb o‘qidi. | Read as “{said}”. |
| Repeat | “{said}” deb boshlab, qaytadan o‘qidi. / Bu so‘zni ikki marta aytdi. | Started “{said}”, then began again. / Said this word twice. |
| Proposal | Yozuvda “{said}” eshitildi. Siz tasdiqlamaguncha hisoblanmaydi. | The recording sounds like “{said}”. It does not count until you confirm it. |
| Nothing known | Bu so‘zda belgi yo‘q. | There is no mark on this word. |
| No time | Bu so‘zning vaqti aniqlanmadi. | The time of this word is not known. |
- "Belgi yo‘q" is deliberate: never "to‘g‘ri o‘qidi".
- Passage is one tab stop with the existing arrows, Home and End. Enter opens the note, Escape closes it and returns focus. `P` plays or pauses while focus is inside the page. Existing keys in `check` stay. No hover-only information.
- Screen reader, rhythm lens: a visually hidden list of waits and repeats follows the text. Replay is not announced word by word.
### 3.6 No recording: still rich
Teacher marks alone give the words lens in full (marks, said letters, pattern, legend), the meaning lens in full, the miniature and comparison. Rhythm has one honest thing to show, the average:
```
| Yozuv yo‘q, shuning uchun to‘xtashlar o‘lchanmagan.      |
| Bir so‘zga o‘rtacha   |||||||||||     2,1 soniya          |
| Sizning maqsadingiz   ||||||          1,2 soniya          |
| (>) Shu sur’atda ko‘rish                                  |
```
- Average = seconds / wordsRead; target = 60 / targetWcpm (row absent without a target). Play moves an even highlight through the passage at the average pace, so an adult feels what 2.1 seconds a word means. No strokes under words, no yellow, no waits.
- Copy: `Yozuv yo‘q, shuning uchun to‘xtashlar o‘lchanmagan. | There is no recording, so stops were not measured.` `Bir so‘zga o‘rtacha | Average per word`, `Sizning maqsadingiz | Your target`, `Shu sur’atda ko‘rish | See this pace`, caption during play `Bu o‘rtacha sur’at, haqiqiy ritm emas. | This is the average pace, not the real rhythm.`
- Nothing told or asked in the meaning lens: `Hikoya so‘ralmagan. | The retelling was not asked for.` and, on a result, `Tahrirlash | Edit`.
### 3.7 Meaning lens
Sentences light up in `told` when their event is ticked. In the listening session this happens live: a tick on "Avtobus ketib qoldi" colours that sentence. Under the text the events are listed in order with `aytdi | told` or `aytmadi | not told`, then the questions with the answer point. Tapping an event points at its sentences. The map for "akmal" is `[[1],[2,3],[4],[5],[6],[7]]` (zero-based sentences); package F writes the other eleven by reading each text. Use the map only when the saved body equals the current built-in body. The teacher's own texts show the event list and plain text with no colouring; do not guess a match.

## 4. Insights
An insight is one fact in plain words, tied to its words. Shape: `{ id, kind, words: number[], text: [uz, en], teacherOnly?: boolean }`. Tapping it switches to its lens, dims other words and scrolls to the first. At most three are shown, in the order below; the rest under `Yana {n} ta kuzatuv | {n} more observations`. Marks passed to `readingInsights` are confirmed marks only. "Timed" means `speech` exists and `insights.span` is not null.

| Kind | Shown only when | uz | en |
|---|---|---|---|
| Ending changed | `errorPattern` kind `ending-changed`, 2+ examples | So‘zning boshini to‘g‘ri o‘qiydi, qo‘shimchasini o‘zgartiradi: {m} ta xatodan {n} tasi shunday. | Reads the start of the word and changes the ending: {n} of {m} misread words. |
| Ending dropped | `ending-dropped`, 2+ | So‘zning oxirini tashlab ketadi: {m} ta xatodan {n} tasi shunday. | Drops the end of the word: {n} of {m} misread words. |
| Middle dropped | `middle-dropped`, 2+ | Uzun so‘zning o‘rtasini tashlab ketadi: {m} ta xatodan {n} tasi shunday. | Drops the middle of the word: {n} of {m} misread words. |
| Different word | `different-word`, 2+ | O‘xshamagan boshqa so‘z aytadi: {m} ta xatodan {n} tasi shunday. | Says a quite different word: {n} of {m} misread words. |
| Letter pair | `o‘/u/o`, `q/k`, `x/h`, `g‘/g`, 2+ | “{a}” va “{b}” harflari {n} ta so‘zda almashgan. | The letters “{a}” and “{b}” were swapped in {n} words. |
| Waits before long words | Timed; 2+ waits; words of 9+ letters follow at least half of them, and at least twice their share of the words read | {m} marta to‘xtadi, shundan {n} tasi uzun so‘z oldida. | Stopped {m} times, {n} of them before a long word. |
| Longest wait | Timed; 1+ wait; previous row not shown | Eng uzun to‘xtash “{word}” so‘zi oldida: {s} soniya. | The longest stop was before “{word}”: {s} seconds. |
| Slowing down | Timed; 30+ words read; all thirds have a rate; the last is at least 20% below the first | Matn oxiriga borib sekinlashdi: boshida bir daqiqada {a}, oxirida {b} so‘z. | Slowed towards the end: {a} words a minute at the start, {b} at the end. |
| Speeding up | Same, 20% above | Boshida ehtiyotkor, keyin tezlashdi: bir daqiqada {a}, keyin {b} so‘z. | Started slowly, then sped up: {a} words a minute, then {b}. |
| Repeats | Timed; 2+ repeats | {n} ta so‘zni qaytarib o‘qidi. Bu xato hisoblanmaydi. | Went back over {n} words. This is not counted as an error. |
| Slow words | Timed; `insights.slowest` has a word of 4+ letters | Eng ko‘p vaqt ketgan so‘zlar: {words}. | Words that took the longest: {words}. |
| Self-correction | 1+ confirmed | {n} ta xatosini o‘zi sezib tuzatdi. | Noticed and corrected {n} of their own errors. |
| Text but not reasons | All literal questions asked and full; 1+ inference asked and `no` | Matnda yozilganini aytdi, “nega?” degan savolga javob bermadi. | Answered what the text says, but not the “why” question. |
| No waits | Timed; 0 waits; 30+ words | Uzoq to‘xtamasdan o‘qidi. | Read without long stops. |
| Clock differs | Span and clock differ by over 20%; teacher only | Soat {c} soniyani, yozuv {s} soniyani ko‘rsatdi. Sur’at yozuv bo‘yicha hisoblandi. | The clock shows {c} seconds and the recording {s}. The pace uses the recording. |

"So‘zning boshini to‘g‘ri o‘qiydi" is allowed because the teacher confirmed each example. The Letter pair row uses `{a}`, `{b}` from the kind; for `o‘/u/o` write “o‘”, “u” va “o”.

Never written: a cause ("charchadi"), a diagnosis, a comparison with other children, "yaxshilandi" (improved), or "correct" for an unmarked word. With no proposals: `Dastur mos kelmagan so‘z topmadi. Bu xatosiz o‘qidi degani emas. | The program found no mismatches. That does not mean there were no errors.` With no insight at all, the section is absent.

**PatternCard**, the second memorable thing, shown for the first three kinds. Words are aligned where they part, so the habit is visible before the sentence is read:
```
      sumka | sini            shared part: ink, right-aligned to the line
      sumka | ni              expected ending: ink-soft; said ending: pen, 700
    avtobus |
    avtobus | ni
```
Split at the longest common prefix, Andika 1.5rem. On a phone the same, at 1.25rem. For `middle-dropped`, mark the lost letters in the expected word with a pen strike instead of splitting.

## 5. Screens
### 5.1 Landing `/`
Purpose: the visitor operates real machine output within ten seconds.
```
1280                                                   360
|############ cover ################################|  |### cover ############|
|# Savod360                 English  Kirish  [Hisob]#|  |# Savod360  EN  Kirish#|
|# Bola qayerda qoqilganini ko‘ring    lead + CTA   #|  |# Bola qayerda       #|
|# (To‘xtab)(Qo‘shimchada adashib)(Ravon)(Jimlik)   #|  |# qoqilganini ko‘ring#|
|#  _tabs____________________________________       #|  |# chips, scroll in x #|
|# | page: passage at hero size, full desk width|   #|  | tabs                 |
|##| RhythmBar                                  |####|  | page, full width     |
|  |___________________________________________ |    |  | bar                  |
|    insight or question        label               |  | insight, CTA         |
```
- The four chips are four real responses from `speech-real.json`: `hesitant`, `errors`, `perfect`, `silence`, run through `alignReading` in the browser. Nothing is typed by hand. First: `hesitant`, Rhythm lens, reveal once at 6x, then rest with the play button ready.
- `errors`: four pencil proposals. The visitor acts as the teacher: `Yozuvda “ketganda” eshitildi. Shundaymi?` Yes turns pencil into pen. After the second confirmed ending the PatternCard appears. When all are answered, `score()` supplies the finding; before that `{n} ta taklif sizning qaroringizni kutyapti. | {n} suggestions are waiting for your decision.`
- `silence`: the page stays blank under the text and says so. **This is the trust moment.**
- Meaning lens: a computer voice did not retell anything, so the visitor ticks events and sentences light up.
- **Memorable:** the page waits 4.2 seconds of real silence before "chiqquncha".

| | uz | en |
|---|---|---|
| h1 | Bola qayerda qoqilganini ko‘ring | See where a child stumbles |
| Lead | Savod360 bolaning o‘qishini tinglab, uni matnning o‘zida ko‘rsatadi: qaysi so‘z boshqacha o‘qildi, qayerda to‘xtadi, hikoyadan nima esda qoldi. Xulosani o‘qituvchi chiqaradi. | Savod360 listens to a child read and shows it on the text itself: which words changed, where the reading stopped, what was remembered. The teacher decides what it means. |
| Chips | To‘xtab o‘qish / Qo‘shimchada adashish / Ravon o‘qish / Jimlik | Stopping often / Changing endings / Reading smoothly / Silence |
| Label | Bu sinov yozuvi: matnni bola emas, kompyuter ovozi o‘qigan. Tahlil haqiqiy, natija qo‘lda yozilmagan. | A test recording: the reader is a computer voice, not a child. The analysis is real; no result was typed in. |
| Play / stop | O‘qilishini ko‘rish / To‘xtatish | Watch it being read / Stop |
| Silence | 8 soniya jimlik yuborildi. Xizmat birorta so‘z qaytarmadi, shuning uchun natija ham yo‘q. | We sent 8 seconds of silence. The service returned no words, so there is no result. |
| Meaning | Kompyuter ovozi hikoyani aytib bermagan. Voqealarni o‘zingiz belgilab ko‘ring. | The computer voice did not retell the story. Tick the events yourself. |
| CTA | Hisob ochish / Namuna sinfni ko‘rish | Create an account / See the sample class |

Below, on paper, five sections, not equal cards:
1. **Same pace, different reading.** `perfect` and `errors` as two pages side by side, both near 99 words a minute from `wordsPerMinute`. h2 `Tezligi deyarli bir xil. O‘qishi esa boshqa. | Almost the same speed. Not the same reading.` Text `Birinchisi bir daqiqada {a}, ikkinchisi {b} so‘z sur’atida o‘qildi. Faqat tezlik yozilsa, ikkinchisidagi {n} ta farq ko‘rinmay qoladi. | One was read at {a} words a minute, the other at {b}. If only speed is written down, the {n} differences in the second stay hidden.`
2. **What the machine cannot do.** Uses `nonsense_word`: h2 `Dastur nimani eshitmaydi | What the program does not hear`. Text `Sinovda “avtobus” o‘rniga “avtokus” deyildi. Xizmat uni “avtobus” deb yozdi va xatoni sezmadi. Shuning uchun dastur taklif qiladi, siz tasdiqlaysiz. | In a test the reader said “avtokus” instead of “avtobus”. The service wrote “avtobus” and missed the error. That is why the program suggests and you confirm.`
3. **A session**, the existing four-step list, with a live miniature of each step instead of the inert pen bar.
4. **Why here, and what we do not know**, existing copy, plus `Bolalar ovozida hali sinalmagan. | It has not yet been tested with children’s voices.`
5. **Close** on cover, existing copy.

Error: if the fixture fails to align, render the passage without marks; never a picture of a result.
### 5.2 Class `/$space`
Purpose: see the class, choose whom to hear. The table becomes a wall of open exercise books in register order.
```
1280                                                      360
|### cover:  2-B sinf v    11 tasi tinglangan  [Qo‘shish]#| | 2-B sinf v           |
|### Bugun: Dilnoza [Tinglash]  keyin Otabek, Ulug‘bek   #| | Bugun: Dilnoza       |
|  _______   _______   _______   _______   _______        | | [ Tinglash ]         |
| |== = ==| |= x== =| |       | |= == ==| |== = ==|       | | ____  ____  ____     |
| |= == = | |x= x ==| |       | |== = = | |= ==   |       | ||=x =||    ||== =|    |
| 1 Aziza   2 Bekzod  3 Dilnoza 4 Jasur   5 Madina        | | 1 Aziza 2 Bek 3 Dil  |
| Mustaqil  So‘zlar   Tinglang  Tushunish Ravonlik        | |                      |
| Sinf qoqilgan so‘zlar:  to‘nkarib 2   qavatli 2         | | Daftarlar / Ro‘yxat  |
```
- Tile: `PageThumb`, 5 columns on desktop, 4 at 768, 3 at 360 (104px), then number and name (two lines allowed), then the focus tag. Never heard: a blank ruled page. Heard over 14 days ago: the date under the tag; pages do not fade or yellow with age.
- Focus filter: chosen names stay, the others drop to 35% opacity in place, are skipped by Tab, and the group activity opens above. The wall never reshuffles, so a teacher learns where each child is.
- **Memorable:** tap a class word and the pages where it was missed light up at once. Rule: same word missed by 2+ pupils in their latest readings, at most 6 words. A tapped page opens with the view transition.
- Up next shrinks to one line: the first name with the button, then up to four names as links. `Bugun yo‘q` is in the menu beside the name.
- `Ro‘yxat | List` switches to the existing Register table, remembered on the device. Screen readers get the list semantics in both.

| | uz | en |
|---|---|---|
| Up next | Bugun {name}ni tinglaysizmi? / Keyin: {names} | Listen to {name} today? / Then: {names} |
| Views | Daftarlar / Ro‘yxat | Pages / List |
| Class words | Sinfda bir necha bola qoqilgan so‘zlar | Words several pupils stumbled on |
| Word chosen | “{word}”: {names} | “{word}”: {names} |
| Blank page | Hali tinglanmagan | Not heard yet |
| Day one | Har bir o‘quvchining sahifasi birinchi tinglashdan keyin to‘ladi. | Each pupil’s page fills in after their first reading. |

Empty class, load error, unfinished session: existing copy. Class words absent when none qualify.
### 5.3 Pupil `/$space/students/$id`
Purpose: what changed, what is still hard. The page on the desk is **the comparison**, not the chart.
```
| Nigora                          [ Tinglash ]  Yana   |   360: same order, one column
| [mini 1]   [mini 2]   readings, scroll in x            |
|  ___________________________________________________  |
| | maktabga  [3,1 s .........]  ketayotganda  daftarini | |   then: ink-soft row
| | ||||                         ||||||        ||||      | |
| | |||||                        |||||         ||||      | |   now: ink row
| | (>) Birga boshlash          Oldin 30, hozir 20 soniya| |
| Endi belgisiz / Hali qiyin / Faqat bu safar              |
| chart, hard words, note                               |
```
- Default pair: the two most recent readings with an identical body; if there are none, the last two readings. Choosing two miniatures sets the pair; `aria-pressed`.
- **Both timed:** two stroke rows under each word. `Birga boshlash` starts both at zero, each at true speed; the shorter finishes and rests while the other goes on. **This is the memorable moment.**
- **Marks only (Bekzod in the demo):** one passage with a `Oldin / Hozir` switch; pen marks draw and vanish as you switch. Three lists below: marked then and not now; marked both times; marked only now (never hidden, so growth is not flattered). In the demo: piyoda, yana / daftarlarini, Kechqurun, tekshirdi, orqasiga / esa, chiqishdan.
- **One timed:** marks comparison, with `Ritmni solishtirish uchun ikkala o‘qish ham yozilgan bo‘lishi kerak. | Both readings need a recording to compare rhythm.`
- **Different texts:** no word comparison. Two miniatures and the two rates, with `Matnlar har xil, so‘zma-so‘z solishtirib bo‘lmaydi. | The texts differ, so they cannot be compared word by word.`
- Same text always carries `Bu matn tanish edi, shuning uchun natija biroz yuqoriroq chiqishi mumkin. | The text was familiar, which can raise the result a little.`
- The rate chart stays, smaller, below. History rows become the miniature strip. Recurring words stay, and each opens the reading where it was last missed.

| | uz | en |
|---|---|---|
| Heading | Ikki o‘qish yonma-yon | Two readings side by side |
| Lists | Endi belgisiz / Hali qiyin / Faqat bu safar | Not marked this time / Still hard / Only this time |
| Race | Birga boshlash | Start together |
| Result | Oldin {a} soniya, hozir {b} soniya. | {a} seconds then, {b} seconds now. |
| One reading | Ikkinchi tinglashdan keyin shu yerda ikki o‘qishni solishtirasiz. | After the second reading you can compare the two here. |
### 5.4 Listening session
Four steps and all safety behaviour stay. What changes:

**Text.** Each choice is a miniature of the page with the title, word count and longest word. Recording stays off until the teacher chooses it (then remembered), but it becomes a full choice beside "without recording", not a small checkbox. Copy: `Yozib olsangiz, qayerda to‘xtaganini ham ko‘rasiz. | With a recording you also see where the reading stopped.`

**Reading, live.** Above the pens runs the live row: one stroke per 0.2 s, height from the real microphone level (4 to 20px), newest on the right, about 14 seconds visible at 360px. Silence is a row of dots. A tap on a word drops a pen tick at that moment. It shows sound, not words, and never claims to understand:
```
| Akmal maktabga ketayotganda ...            |
|--------------------------------------------|
| ||||.|||||......||||x|||.||||||       0:23 |   strokes, silence, a teacher's tap
| (Xato) (Tashladi) (Tuzatdi)                |
| [undo]  [Pauza]            [ Tugatdi ]     |
```
- Copy: `Yozilyapti | Recording`. No sound for 4 s: `Ovoz eshitilmayapti. Telefonni bolaga yaqinroq qo‘ying. | No sound. Move the phone closer to the child.` It goes when sound returns.
- Without a microphone the row is absent and the clock takes its place. On the child's own screen nothing moves.
- The current word is **not** highlighted live. We do not know it, and pretending would be a fake.

**Analysing.** Starts when the teacher presses `Yozuvni tahlil qilish | Analyse the recording`. Shows only what is true: the strokes just recorded, still, and one line with a counting clock.

| State | uz | en |
|---|---|---|
| Sending, waiting | Yozuv yuborildi, javob kutilmoqda: {n} soniya. Belgilashda davom etishingiz mumkin. | The recording was sent; waiting for the answer: {n} seconds. You can keep marking. |
| Arrived | {m} so‘zdan {n} tasining vaqti aniqlandi. {p} joyda to‘xtagan. {q} ta so‘zni siz ko‘rib chiqing. | The time of {n} of {m} words was found. {p} stops. {q} words for you to look at. |
| Nothing heard | Yozuvda matnga o‘xshash nutq topilmadi. Natija chiqarilmadi. Qayta eshitib, o‘zingiz belgilang. | No speech matching the text was found. No result was made. Listen again and mark it yourself. |
| Failed, timeout | Tahlil ishlamadi, natija yo‘q. Belgilaringiz joyida, qo‘lda davom eting. | The analysis failed, so there is no result from it. Your marks are safe; carry on by hand. |

No percentage, no invented stages, no "AI is thinking". On arrival the strokes write themselves under the text once. In the demo space: the existing line that no audio is sent.

**Check.** The page is a guided review. The dock walks through proposals one at a time: `{i} / {n}`, the word and what was heard, the sound of that place played once on arrival at each, then `Ha, xato` / `Yo‘q, to‘g‘ri o‘qidi`. The pencil turns to pen or fades. `Muhim joylar` is beside the player. **Memorable:** at the second confirmed ending, the PatternCard appears in front of the teacher.
- Implausible time, checked here and not only on the result: `{n} ta so‘z {s} soniyada o‘qilgan bo‘lib chiqyapti. Bunday bo‘lishi mumkin emas. Vaqtni tuzating yoki qaytadan tinglang. | This says {n} words were read in {s} seconds, which is not possible. Correct the time or listen again.` The running total is hidden meanwhile. The teacher may continue; the result then has no rate, accuracy or focus.
- No marks and no analysis: before the story, a dialog. `Birorta belgi yo‘q. Bola haqiqatan ham xatosiz o‘qidimi? | There are no marks. Did the child really read without errors?` `Ha, xatosiz o‘qidi | Yes, no errors` / `Qayta ko‘raman | Let me check`.

**Story.** Meaning lens on the left (above on a phone, collapsible), events and questions on the right; ticks colour the page. Existing copy.
### 5.5 Result `/$space/records/$id`
Purpose: show, conclude, act, in that order.
```
1280                                                     360
|### cover  < Bekzod           10-dekabr               #| | < Bekzod   10-dek. |
|### h1: finding sentence                              #| | h1 finding         |
|###  _tabs_________________________   ______________  #| | tabs               |
|### | page with replay             | | 1-3 insights | #| | page               |
|    |                              | | PatternCard  |  | | bar                |
|    | bar                          | |              |  | | insights, pattern  |
|    |______________________________| |______________|  | | activity           |
|  Nega shunday xulosa   |  Shu hafta: activity + words  | | why, measures      |
|  note, edit, delete                 [Ota-onaga ko‘rsatish] | parent, next     |
```
- h1 is the existing finding sentence. "Why", thresholds and measures move into one block, `Nega shunday xulosa? | Why this conclusion?`, open on desktop, closed on a phone. `Measures` becomes sentences inside it.
- **Memorable:** arriving from the session, the reading writes itself once; then every insight can be tapped and the page answers.
- No focus: h1 `Xulosa uchun ma’lumot yetmadi`, the page and marks still shown, and the one thing to fix as a button. Implausible time: tabs show `–` for words and rhythm.
- Provenance under the page: `{n} ta belgi yozuvdan taklif qilingan, siz tasdiqlagansiz. To‘xtashlar yozuvdan o‘lchangan. | {n} marks were suggested by the recording and confirmed by you. Stops were measured from the recording.` Only the sentences that apply.
### 5.6 Parent view `/$space/records/$id?view=parent`
Purpose: at the school door the teacher turns the phone round. Full screen, always Uzbek, no navigation except `Yopish`. No public link: that needs consent and access rules we do not have.
```
| Bekzod bugun shunday o‘qidi              [Yopish] |
| page, rhythm lens, no pencil, no pen, no numbers   |
| (>) Ko‘rish                                        |
| Sariq joylarda to‘xtab, keyin davom etdi.          |
| 2 ta xatosini o‘zi sezib tuzatdi.                  |
| Bugun kechqurun: one task                          |
| Chop etish                                         |
```
- **Memorable:** the parent waits through their own child's silence. No red marks, percentages, targets or comparison. Without a recording the page shows the text with practice words underlined in ink and no play button.
- Facts, each only if true: `Sariq joylarda to‘xtab, keyin davom etdi.`, `{n} ta xatosini o‘zi sezib tuzatdi.`, `Hikoyadan {k} ta voqeani aytib berdi.` (1 or more).

| Focus | Tonight (Uzbek only) | Gloss for reviewers |
|---|---|---|
| decoding | Mana shu so‘zlarni birga o‘qing: avval siz, keyin {name}. Shoshirmang. (at most 5 words) | Read these words together, you first. Do not hurry. |
| fluency | Shu matnni avval siz o‘qib bering, keyin {name} o‘qisin. | You read the text first, then the child. |
| comprehension | Kechki ovqatda so‘rang: “Hikoyada nima bo‘ldi? Nega shunday bo‘ldi?” | Ask at dinner what happened and why. |
| independent | {name}dan yoqtirgan kitobidan bir bet o‘qib berishini so‘rang. | Ask for a page from a favourite book. |
| none | Bugun xulosa chiqarishga ma’lumot yetmadi. Matnni birga yana bir marta o‘qing. | Not enough to conclude; read it together again. |

Print keeps `ParentSheet`, with this wording and the page in rhythm view.
### 5.7 Texts `/$space/texts`
Purpose: choose and prepare a text. A shelf of miniatures by grade; the open text lies on the desk. **Memorable:** `Sinf shu matnda qayerda qoqildi? | Where did the class stumble in this text?` lays the class's latest readings of this text over it: each word missed by 1+ pupils gets one pen dot per pupil above it, tap for names. Rule: 2+ pupils have this text as their latest reading, and the caption says `{n} o‘quvchining oxirgi o‘qishi bo‘yicha. | From the latest readings of {n} pupils.` Otherwise absent. A second switch, `Uzun so‘zlar | Long words`, sets words of 9+ letters to weight 700. Empty and error copy: existing.
### 5.8 Settings and privacy
Layout stays; each section keeps its own save. **Memorable:** the Recordings section shows a real stored rhythm, strokes without a voice, with `Mana shu saqlanadi: so‘zlarning vaqti. Ovozning o‘zi saqlanmaydi. | This is what is kept: the timing of words. The voice itself is not.` Demo: existing line.

Privacy must change with the data. Q1 answer, add: `Yozuv tahlil qilingan bo‘lsa, so‘zlarning vaqti, to‘xtashlar va qaytarilgan so‘zlar ham saqlanadi. | If a recording was analysed, the timing of words, stops and repeated words are also kept.` Q2 answer, add the settings sentence.
### 5.9 Auth
The label stays on the cover. On screens of 1024px and up a second page lies to its right: the `hesitant` reading in rhythm lens, silent, resting, with the landing label and its own play button. On a phone it is absent. That is the memorable moment; the form gains no other motion. Copy and errors: existing.
### 5.10 Demo class
Replace Nigora's two sessions with readings of the landing passage, 36 and 10 days ago (same dates, retelling and answers as now, so up-next and the focus do not change): `hesitant`, then `repeats`, built from the fixture through `alignReading` and `speechOf`. Label on every timed reading in the demo: `Namuna: ritm kompyuter ovozining sinov yozuvidan olingan. | Sample: the rhythm comes from a test recording of a computer voice.` No timing is invented for other pupils; they show the no-recording state.

## 6. Build
### 6.1 Package F, foundation (first, alone)
Owns: `styles.css`, `components/MarkedPassage.tsx`, `marks.ts`, `Finding.tsx`, `finding-copy.ts`, `ActivitySteps.tsx`, `PenBar.tsx`, `Cover.tsx`, `ProductHeader.tsx`, `components/ui/*`, `lib/demo-data.ts` and its tests, new `lib/event-sentences.ts`, new `lib/test-reading.ts` (the landing passage with its events and questions, moved from `exhibit-data.ts`, and the fixture run through `alignReading`), and the new folders below. After F these are frozen; a later package that needs a change asks the lead.

| New file | Props |
|---|---|
| `passage/Strokes.tsx` | `{ count: number; capped?: boolean; writeMs?: number; tone?: "ink" \| "soft" }` |
| `passage/letters.ts` | `splitSaid(word, said) → { shared; expected; said }`, `strokeCount(seconds)`, `sentenceOf(tokens)` |
| `passage/useReplay.ts` | `useReplay({ timings, pauses, audioUrl?, even?: { seconds; words } }) → { playing, rate, play(), pause(), seek(t), setRate(r), playParts(ranges), subscribe(fn) }` |
| `passage/useFlip.ts` | `useFlip(rootRef, key: string)` |
| `passage/LensTabs.tsx` | `{ lens; onLens; values: Record<Lens, string \| null> }` |
| `passage/RhythmBar.tsx` | `{ replay; timings; pauses; marks; tokens }` |
| `passage/WordNote.tsx` | `{ word; tokens; mark?; proposal?; speech?; onHear?; onClose }` |
| `passage/Legend.tsx` | `{ lens; marks; proposals?; speech? }` |
| `passage/AveragePace.tsx` | `{ seconds; wordsRead; targetWcpm; replay }` |
| `passage/ReadingSheet.tsx` | `{ observation; proposals?; audioUrl?; lens?; onLens?; reveal?; pointAt?: number[] \| null; plain?: boolean; label?; size?: "normal" \| "hero" }`. The whole page: tabs, question, passage, legend, bar. `plain` is the parent version |
| `passage/PageThumb.tsx` | `{ observation \| null; highlight?: number[]; transitionName? }`. Bars proportional to letter count, wrapped like text, at most 8 lines, then cut |
| `insight/insights.ts` | `selectInsights(observation, clockSeconds?) → Insight[]`, pure, tested |
| `insight/InsightList.tsx` | `{ insights; active; onPoint(words \| null) }` |
| `insight/PatternCard.tsx` | `{ pattern }` |

`MarkedPassage` gains optional `lens` (default `words`), `speech`, `told: number[]` (sentence indexes), `pointAt`, `onWord`; every existing caller must keep working unchanged.
Tests: stroke counts; each row of section 4 at its limit and just below; `splitSaid` on the three fixture errors. **Verify visually** at 360, 390 and 1280: all fixture readings in all lenses, no horizontal scroll, words not moving when marked, lens change mid-replay, reduced motion, a 4.2 s wait, a 12 s wait, a word of 10 s, 1 and 14 letter words. Use a temporary route and delete it.
### 6.2 Parallel packages (no shared files)
| Package | Files | Changes and deletions | Must verify visually |
|---|---|---|---|
| **A. Evidence**: result, parent, pupil | `routes/$space.records.$id.tsx`, `routes/$space.students.$id.tsx`, `components/record/*`, `components/student/*`, `Measures.tsx` | New `record/ParentView.tsx`, `record/WhyBlock.tsx`, `student/Compare.tsx` `{ earlier; later }`, `student/ReadingStrip.tsx` `{ assessments; pair; onPair }`. Delete `Measures.tsx`, `student/History.tsx`, `record/Evidence.tsx` once absorbed | Bekzod (marks only), Nigora (both timed), Shahlo (stopped early), Jasur (meaning first), an implausible time, one reading; race start and finish; parent view at 390 contains no red and no percentage; print |
| **B. Listening** | `components/listen/*`, `routes/$space.listen.$studentId.tsx`, `lib/recorder.ts` and test, `WordStrip.tsx`, `lib/draft.ts` once the timing work is merged | New `listen/LiveRow.tsx` `{ levels; taps; recording }`, `listen/Analysis.tsx`, `listen/Review.tsx`, `listen/slices.ts`. Delete `LevelBar.tsx`, `ErrorSearch.tsx` after moving consent and messages to `Analysis.tsx`. `CheckStep` props stay compatible: `EditRecord` (A) uses it | Live row with a real voice, silence and a refused microphone; every analysis state by stubbing `transcribe`; proposals by keyboard alone; 52 words in 6 s; dock never over 45% of a 360x640 screen; refresh in each step |
| **C. Class and rooms** | `components/class/*`, `components/texts/*`, `components/settings/*`, `components/auth/*`, `routes/$space.index.tsx`, `$space.texts.tsx`, `$space.settings.tsx`, `privacy.tsx`, `login`, `signup`, `forgot-password`, `reset-password`, `confirm` | New `class/PageWall.tsx` `{ rows; focus; word }`, `class/ClassWords.tsx`, `texts/ClassTrace.tsx`. `Register.tsx` stays as the list. Exports used by A stay: `PAGE`, `QueryStates`, `Failure`, `SaveError`, `ListenButton`, `useAway`, `focusName`, `PrintSheet` | 14 and 35 pupils at 360; long names; day one; filter and class word together; list view; view transition and a browser without it; auth at 390 and 1280 |
| **D. Landing** | `routes/index.tsx`, `components/landing/*` | New `landing/Stage.tsx`, reading `lib/test-reading.ts`. Delete `Exhibit.tsx`, `exhibit-data.ts` and its test; test the stage instead: 3 waits, 4 proposals, silence gives nothing | First view at 390x844 shows h1, chips and at least two lines of text; all four chips in all lenses; every proposal answered yes, no and mixed; English; no JavaScript: text readable; load the fixture without the raw file blocking first paint |

Order: F, then A to D in parallel, then one joint pass on the path landing, demo class, Bekzod, Nigora, result, parent view, in both languages, at 360 and 1280. Every package: `npx tsc --noEmit`, `npm run lint`, `npm test`, no console errors, keyboard only, reduced motion.

## 7. Cut, and why
| Cut | Why |
|---|---|
| 0-100 skill scores from the original | No evidence stands behind them. The tabs carry real measurements |
| Highlighting the word being read, live | Needs live recognition we do not have. A timer-driven version would be a fake |
| Voice playback on the landing page | We hold no recording cleared for publishing. The silent replay says enough, and the label is honest |
| Tap to hear a correct model voice | No verified Uzbek voice for teaching children |
| Automatic syllable or suffix breakdown | Only a real error shows where a word parts. A general splitter would be wrong too often in front of a teacher |
| Class rhythm averages, rankings, leaderboards, badges | Children are not compared; most readings have no timing |
| Shareable parent link | Needs consent, expiry and access rules. The turned phone and paper work today |
| Matching a retelling to the story by machine | Not tested; the teacher's tick is better evidence |
| Dark theme, sound effects, mascot, confetti, 3D, chart library | None explains a reading |
| Yellow for slow words as well as waits | One colour, one meaning. Slow words are already long rows |

**For a native teacher to check:** *tayoqcha* for the strokes, "Kutib qoldi" in the legend, "Endi belgisiz", "Qo‘shimchada adashish", and the parent sentences.
