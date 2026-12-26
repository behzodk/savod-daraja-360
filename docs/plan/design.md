# Savod360 v2: design
Status: final. Build what is written here. `uz | en` copy is exact; pass both strings to `t()`. `{x}` is a value. Copy tables are packed two entries to a row where short: key, uz, en, then the next key, uz, en. Row order in a copy table is not layout order. Types, thresholds, storage and scoring belong to `docs/plan/architecture.md`, `src/lib/types.ts`, `src/lib/score.ts` and `src/lib/store.ts`. Texts and activities belong to `src/lib/content.ts`.

## 1. Critique of the brief, and decisions
| Weakness | Decision |
|---|---|
| **Choosing a pen for every error is too slow.** At 60-90 words a minute there is about one word a second. The teacher is looking at the child, not at a toolbar. | "Misread" is the active pen when reading starts and stays active until changed. One tap marks, the same tap again unmarks. No dialog, text field or question may open while the timer runs. What the child said is typed later, in the check step. |
| **Fingers miss.** A one-letter word such as "U" is narrower than a fingertip. | The passage takes the tap and gives it to the nearest word on that line (section 3). An "Undo" button removes the last action. |
| **Live marks will be incomplete.** | Live marking is a first pass. The check step always follows, with replay if a recording exists. The live screen says so: "Miss one? You can fix it afterwards." |
| **A skipped line would need eight taps.** | In the check step the word strip has "Skipped to the end of the sentence". |
| **Interruptions are certain:** a knock, a fight, a phone call. | "Pause" stops the clock. Resume continues from the same time. Each resume writes "O‘qish {n} marta to‘xtatildi. | The reading was paused {n} times." into `draft.note` (updating {n}), so the figure can be doubted later. A refresh or phone call restores the session paused. We never offer "start again" for the same text as the default: the child has now seen it. |
| **"Child reads from this device" leaves no evidence if recording fails.** | That set-up requires a working microphone before the child's page opens. If the microphone is refused, the teacher is moved to the paper set-up with an explanation. |
| **The teacher holds the phone and also needs the story text.** | Paper is the default set-up. The text card has a "Print" link. The device set-up is the second choice. |
| **When does the reading end?** The brief is silent on a one-minute cut-off. | The child reads to the end, because retelling half a story measures nothing. No bell. After 3:00 a quiet line tells the teacher they may stop. |
| **Last word reached is an extra task for the common case.** | The check step first asks one yes/no question: did they read to the end? Only "No" switches on the last-word tool. |
| **Machine proposals could become scores by inertia.** | Proposals look like pencil, never like pen. They do not count. "Accept all" does not exist. Continuing with unreviewed proposals discards them, after saying how many. |
| **"AI" as a label explains nothing.** | The feature is called "Yozuvdan xatolarni qidirish / Look for errors in the recording". The first-use text names the company that receives the audio. |
| **Day 1 has no results.** A table of 30 dashes is a rebuke. | With zero results the three measure columns and the filters are absent. The page shows the names and one instruction naming pupil 1. Columns appear after the first result. |
| **30 pupils at 5 minutes each is 2.5 hours.** Nobody does that in one sitting. | The class page asks for at most 5 pupils at a time ("Navbatda / Up next"). After saving, the record offers the next name. |
| **Nothing brings the teacher back.** | Three things: (1) "Up next" refills: never heard first, then a pupil with a focus last heard 14 or more days ago, then an independent reader last heard 42 or more days ago; (2) from the second session, the record opens with the change since last time; (3) the focus filter prints one activity for the whole group. We send no emails. The 14 and 42 days are our schedule, not a research norm, and the page never calls a pupil "late". |
| **An absent child blocks the queue.** | "Bugun yo‘q / Away today" moves the pupil out of the queue until tomorrow. Kept in localStorage by class and date, not in the store. |
| **Two readings of different texts are not strictly comparable.** | The student chart names the text at each point. A change is stated as a fact ("8 more words a minute"), never as "improved". |
| **The first target number could be mistaken for a state norm.** | The target field always carries the hint in 5.4. If the target is empty, fluency is not judged and the record says so. |
| **A focus tag can become a label on a child.** | Interface wording is about the next activity ("Work on: reading words"), never about the child ("weak reader"). No red, amber or green pupils. |
| **Printing a result for parents can shame.** | The parent sheet has the finding, one activity and the practice words. No percentages, no class comparison. |

Up-next order: (1) no assessment, in register order; (2) focus not independent, or focus null, and 14+ days since; (3) independent and 42+ days since; within 2 and 3 oldest first. Take 5.

## 2. Tokens
### 2.1 Colour
One theme, light. No dark mode in this version: the metaphor is paper and phones are used in lit classrooms. Declare in `@theme` in `src/styles.css`. All values are inside sRGB.

| Tailwind name | oklch | Hex approx. | Role |
|---|---|---|---|
| `--color-paper` | `oklch(1 0 0)` | #ffffff | Page background, sheets, fields |
| `--color-cover` | `oklch(0.80 0.09 155)` | #8ecfa4 | Exercise-book cover: large fields only (landing hero and close, auth pages, class header) |
| `--color-leaf` | `oklch(0.965 0.018 155)` | #ebf7ee | Second surface: up-next block, dock, notices |
| `--color-cover-deep` | `oklch(0.43 0.085 155)` | #215d3b | Target line on the chart, border of a sheet lying on cover |
| `--color-ink` | `oklch(0.34 0.15 275)` | #272783 | All text, primary button fill, icons, focus ring |
| `--color-ink-hover` | `oklch(0.27 0.13 275)` | #191664 | Hover and pressed of ink fills |
| `--color-ink-soft` | `oklch(0.47 0.06 275)` | #51587d | Secondary text, words after the last word |
| `--color-ink-wash` | `oklch(0.945 0.022 275)` | #e8ecfc | Row hover, selected word, selected segment |
| `--color-rule` | `oklch(0.87 0.03 265)` | #cbd4e9 | Row separators. Never the only boundary of a control |
| `--color-control` | `oklch(0.60 0.07 275)` | #747daa | Borders of fields, checkboxes, secondary buttons |
| `--color-pen` | `oklch(0.52 0.205 27)` | #c4111a | Reading marks, and field errors. Nothing else |
| `--color-pen-wash` | `oklch(0.96 0.016 20)` | #fdeeed | Background of an error notice |
| `--color-pencil` | `oklch(0.48 0.012 275)` | #5b5d65 | Machine proposals only |
| `--color-pencil-wash` | `oklch(0.95 0.004 275)` | #edeef1 | Background of a proposed word |

Contrast, computed from these values with the WCAG 2 formula:
- ink: paper 12.37, leaf 11.24, cover 6.86, ink-wash 10.51. ink-soft: paper 6.90, leaf 6.27, ink-wash 5.86. pen: paper 6.13, leaf 5.57, pen-wash 5.43, ink-wash 5.21. pencil: paper 6.55, pencil-wash 5.66. paper on ink 12.37, on ink-hover 15.65. cover-deep on paper 7.77. Non-text: control on paper 3.99, on leaf 3.63.
- Forbidden pairs: ink-soft on cover (3.83), pen on cover (3.40), rule as a control border (1.48). Red marks therefore always sit on a paper sheet, never directly on green.
- Deleting is not a mark and is not red. A delete button is a secondary button with an explicit verb; its confirmation uses the ink fill.

### 2.2 Type
Import `@fontsource-variable/commissioner/full.css` (family `Commissioner Variable`) and `@fontsource/andika/400.css`, `700.css`.
- `--font-sans: "Commissioner Variable", system-ui, sans-serif`
- `--font-reading: "Andika", "Commissioner Variable", sans-serif`: passages, practice words, the child's screen, printed texts. Nowhere else.

| Token | Size / line | wght | FLAR | VOLM | Tracking | Use |
|---|---|---|---|---|---|---|
| `--text-display` | `clamp(2.25rem, up to 3rem)` / 1.06 | 650 | 100 | 60 | -0.02em | Landing h1 and closing line |
| `--text-title` | `clamp(1.75rem, 1.5rem + 1vw, 2.375rem)` / 1.15 | 620 | 100 | 40 | -0.012em | One h1 per product page, landing h2 |
| `--text-heading` | 1.25rem / 1.3 | 620 | 60 | 0 | 0 | h2 in product |
| `--text-lead` | 1.1875rem / 1.55 | 400 | 0 | 0 | 0 | Landing paragraphs, the finding's explanation |
| `--text-body` | 1rem / 1.5 | 400 | 0 | 0 | 0 | Default; fields are never smaller (iOS zoom) |
| `--text-small` | 0.875rem / 1.45 | 450 | 0 | 0 | 0 | Hints, table heads, dates. The smallest size, except `said` |
| `--text-said` | 0.8125rem / 1 | 560 | 0 | 0 | 0 | The word written above a misread word |
| `--text-reading` | `clamp(1.375rem, 1.25rem + 0.6vw, 1.625rem)` | 400 | n/a | n/a | 0.005em | Marked passage |
| `--text-reading-child` | `clamp(1.625rem, 1.3rem + 1.6vw, 2.25rem)` / 1.75 | 400 | n/a | n/a | 0.01em | Child's screen |

Set axes with `font-variation-settings: "FLAR" 100, "VOLM" 60` in utilities `type-display`, `type-title`, `type-heading`; use `font-weight` for weight. Body sets `"FLAR" 0, "VOLM" 0`. Columns of numbers use `font-variant-numeric: tabular-nums`. Prose is at most 62ch, passages 58ch. Sentence case everywhere; no all-caps, no monospace, no italics.

### 2.3 Space, radius, border, elevation
- Tailwind's 4px scale. Allowed steps: 1, 2, 3, 4, 6, 8, 12, 16, 24. Page gutter 16px below 640px, 24px below 1024px, 32px above. Max widths: `--container-register: 70rem`, `--container-sheet: 46rem`, `--container-form: 26rem`. Content is left-aligned inside them. Nothing is centred except the timer digits.
- Radius by role: `--radius-sheet: 2px` (paper has corners), `--radius-mark: 4px` (word selection), `--radius-field: 6px`, `--radius-action: 10px` (buttons, dialog), `--radius-pen: 999px` (pen buttons, shaped like a barrel), `--radius-dock: 16px` (top corners of the bottom dock).
- Borders: 1px. Fields and secondary buttons `control`; rows `rule`; a sheet on cover has 1px `cover-deep`. A sheet on paper has no border: it is the page. Elevation: `--shadow-over: 0 8px 28px oklch(0.27 0.13 275 / 0.22)` for dialog and menu only. Everything else is flat. The dock is separated by a 1px `control` top border.
- Targets: 44px minimum height for buttons, links in navigation, rows and checkboxes. Primary buttons in the listen session are 56px high.

### 2.4 Motion
- `--ease-pen: cubic-bezier(0.3, 0, 0.2, 1)`.
- A mark is drawn left to right in 140ms (`clip-path` on the mark, not the word). Removal is immediate. Dialog and menu: 120ms opacity. A changed finding: 160ms cross-fade. No entrance animations on scroll, no hover lifts, no count-up numbers, no animated waveform. Recording is shown by a level bar that reflects the real microphone level. `prefers-reduced-motion: reduce`: every duration is 0.
- Focus: `outline: 3px solid ink; outline-offset: 2px`. On ink fills the outline stays outside, so it is always seen against paper, leaf or cover.

## 3. The marked passage
`MarkedPassage` is the one bold element. Everything around it stays quiet.

### 3.1 Geometry
- Font `--text-reading`, line-height `max(2.2em, 48px)`, `letter-spacing` 0.005em, `word-spacing` 0.12em, `touch-action: manipulation`, `user-select: none`. Paragraphs are separated by 0.6em. Each token is an `inline-block`, `position: relative`, containing the text with its punctuation. Marks cover the letters only, not the punctuation.
- Words never move when marked. All annotations are absolutely positioned in the space of the line. Tokens come from `tokenize()` in `score.ts`. Never split text in the component.

### 3.2 Marks
| State | Drawing | Text colour |
|---|---|---|
| Unmarked | Nothing | ink |
| Misread (`misread`) | A 2px pen line under the letters, 0.18em below the baseline, tilted -1deg. `said`, if present, is above the word in `--text-said`, pen, left-aligned with the word, bottom edge 2px above cap height. Without `said` only the line is drawn | ink |
| Skipped (`skipped`) | A 2px pen line through the x-height middle, from 3px before the first letter to 3px after the last, tilted -2deg | ink |
| Self-corrected (`self-corrected`) | A 9 x 12px hook at the top right of the last letter: an SVG path, down then curling left, 2px pen stroke, round caps (`M7 1 V7 C7 11 2 11 2 7`). `said`, if present, above as for misread, without an underline | ink |
| Last word | A closing bracket after the word, 2px pen stroke, 1.3em high with 5px arms pointing left. Drawn only if the child stopped before the end | ink |
| After the last word | No marks, even if stored | ink-soft |
| Proposed (`ProposedMark`) | Same shapes as misread or skipped, in pencil, 1.5px dashed (4 on, 3 off), on `pencil-wash` with `radius-mark`; `said` in pencil followed by `?` | ink |
| Selected | `ink-wash` background, 2px ink outline, `radius-mark` | unchanged |
| Pressed | `ink-wash` background while the finger is down | unchanged |

Shape carries the meaning; red alone never does. In print, marks are solid black if the printer has no colour and remain readable. If `said` is wider than the word it may extend to the right over the space of the line; clip at 14 characters with `…` in the drawing. The full text is in the strip and in the accessible name.

### 3.3 Modes
| Mode | Where | Tap on an unmarked word | Tap on a marked word |
|---|---|---|---|
| `live` | Landing, while reading | Apply the active pen | Same pen: remove. Other pen: replace |
| `check` | Check step, editing a record | Apply the active pen and select the word | Select only. Change or remove in the strip |
| `last` | "Show the last word" | Set the last word, then return to `check` | Same |
| `view` | Record, print | Nothing; words are plain text | Nothing |
- In `check`, a proposed word is selected by a tap, never accepted by it. Use one `click` listener on the passage, not `pointerdown`, so scrolling never marks. If the click is not on a word, choose the word on the same line whose box is nearest, up to 24px away; otherwise do nothing. There is no long-press, double-tap, swipe or hover-only action anywhere.
- The page never scrolls by itself during reading. The passage has `padding-bottom: 40vh` in `live` so the final lines can be brought to a comfortable height.

### 3.4 Keyboard and screen reader
- The passage is `role="group"` named "Matn, {n} so‘z | Passage, {n} words", with a hint through `aria-describedby`: "Strelkalar bilan so‘z tanlang, Enter bilan belgilang. | Choose a word with the arrow keys, mark it with Enter." Each word is a `<button>` in `live`, `check` and `last`. Roving tabindex: the passage is one tab stop.
- Left and Right: previous and next word. Up and Down: nearest word in the line above or below. Home and End: first and last word. Enter or Space: same as a tap. `1` `2` `3`: choose misread, skipped, self-corrected. Delete or Backspace: remove the mark. In `check`, `E` moves focus to the "what did they say" field.
- Keys act only when focus is inside the passage or pen bar. While reading, Space on the "Finished" button works normally; there is no global shortcut.
- Accessible name: "{word}" when unmarked; "{word}, xato o‘qidi | misread"; add ", “{said}” dedi | , said “{said}”"; "{word}, tashlab ketdi | skipped"; "{word}, o‘zi tuzatdi | self-corrected"; "{word}, taklif: {mark}, tasdiqlanmagan | suggested: {mark}, not confirmed"; add ", shu yerda to‘xtadi | , stopped here".
- A polite live region announces only the result of an action: "{word}: {mark}" or "{word}: belgi olib tashlandi | mark removed". In `view`, render one paragraph of plain text, `aria-hidden` on the drawn marks, followed by the list of missed words. A screen reader hears the story whole, then the evidence.

### 3.5 Pen bar
Three pen buttons and Undo. Each pen is a 48px-high pill with its mark drawn on a short sample stroke, then the label. `role="radiogroup"` named "Qalam | Pen". Selected: ink fill, paper text, sample stroke in paper, `aria-checked`. Unselected: paper fill, `control` border.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| Misread | Xato o‘qidi | Misread | Skipped | Tashlab ketdi | Skipped |
| Self-corrected | O‘zi tuzatdi | Self-corrected | Undo | Bekor qilish | Undo |

Below 480px the three pens share one row in equal columns, sample stroke above a 14px label, 60px high; Undo is a 44px icon button with an accessible name, placed beside Finished.

### 3.6 Word strip
Appears in the dock in `check` when a word is selected. One row on desktop, two on a phone.
```
"ketayotganda"            [Belgini olib tashlash]
Bola nima dedi?  [ketganda________]
(Xato o‘qidi) (Tashlab ketdi) (O‘zi tuzatdi)
Gap oxirigacha tashlab ketdi
```
- The field saves on every change. It is optional and hidden for "skipped". On phones it calls `scrollIntoView({block: "center"})` on focus. With a word selected the pen bar shows and changes that word's mark, and stays the active pen. There are not two sets of buttons: the strip uses the pen bar itself. "Skipped to the end of the sentence" marks from this word to the next `.`, `!` or `?`. It is one Undo step.
- For a proposed word the strip shows "Yozuvda “{said}” eshitildi. Shundaymi? | The recording sounds like “{said}”. Is that right?" with "Ha, xato | Yes, an error" and "Yo‘q, to‘g‘ri o‘qidi | No, read correctly". For a proposed skip: "Yozuvda bu so‘z eshitilmadi. Tashlab ketdimi? | This word was not heard in the recording. Was it skipped?" with "Ha, tashlab ketdi | Yes, skipped" and the same "No". Answering moves to the next proposal.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| Field | Bola nima dedi? | What did the child say? | Field hint | Yozmasangiz ham bo‘ladi | Optional |
| Remove | Belgini olib tashlash | Remove mark | Sentence | Gap oxirigacha tashlab ketdi | Skipped to the end of the sentence |

## 4. Components
Keep from `components/ui`: `button`, `input`, `textarea`, `label`, `dialog`, `alert-dialog`, `dropdown-menu`, `checkbox`, `radio-group`. Restyle them with the tokens. Delete the rest. No icon library decoration: lucide icons appear only for undo, play, pause, microphone, print and close.

| Component | Purpose | Props in words | States |
|---|---|---|---|
| `Button` | Any action | Kind: primary, secondary, text; size: normal 44px, large 56px; busy | rest, hover, pressed, focus, disabled, busy (label changes to the "-ing" form; width stays) |
| `Field` | Label, control, hint, error | label, hint, error, control | rest, focus, error (pen border 2px, message below starting with "!" icon), disabled |
| `Cover` | Green field with a paper label, as on an exercise book | title, content | none |
| `ProductHeader` | Wordmark and three links | space, current page | current link has a 3px ink underline |
| `DemoBanner` | Says the data is invented (5.0) | none | none |
| `LangToggle` | "O‘zbekcha / English" | current language | current one is plain text, the other a link-styled button |
| `MarkedPassage` | Section 3 | passage, marks, proposals, last word, mode, pen, selected word, on change | section 3 |
| `PenBar` | Section 3.5 | pen, on pick, can undo | section 3.5 |
| `WordStrip` | Section 3.6 | word, mark or proposal, on change | mark, proposal |
| `StepLine`, `Dock` | Top line ("2 / 4 O‘qish", leave) and bottom bar of the session | step, pupil name, on leave; content | dock is sticky, `leaf`, respects the safe-area inset |
| `Recorder` | Microphone level and state | state, level | off, asking, on, refused, unsupported |
| `Player` | Replay | audio, duration | ready, playing, speed 1 or 0.75 |
| `Register` | The class table | pupils with latest result, filter | no results, results, filtered to none |
| `UpNext` | At most five names | pupils, reason, on away | names, all done |
| `Finding` | What to work on, and why | score, activity, compact or full | focus, no focus |
| `Measures` | Three measures with their evidence | score, thresholds | each may be "not measured" |
| `ProgressChart` | Rate over time against the target | results, target | two or more points; otherwise not rendered |
| `ActivitySteps` | A practice activity | activity, missed words | with or without words |
| `Notice` | Inline message | kind: information, error; text; action | `leaf` or `pen-wash`. Errors use `role="alert"` |
| `ConfirmDialog` | Before deletion or leaving | title, text, verb | rest, busy, error |

No toasts: a message appears next to the thing it concerns. No skeleton shimmer: for the first 300ms show nothing, then "Yuklanmoqda… | Loading…" in place of the content, with the header already drawn.

Names of the focus, used identically everywhere, as plain ink text of weight 560, never a coloured pill:

| Focus | Tag uz | Tag en |
|---|---|---|
| decoding | So‘zlarni o‘qish | Reading words |
| fluency | Ravon o‘qish | Reading smoothly |
| comprehension | Tushunish | Understanding |
| independent | Mustaqil o‘qish | Independent reading |
| null | Xulosa uchun ma’lumot yetmadi | Not enough to say |

## 5. Screens
### 5.0 Shared
Product header, one row, 56px, paper, `rule` bottom border: `Savod360` left (weight 700, FLAR 100, no symbol), then `Sinf | Class`, `Matnlar | Texts`, `Sozlamalar | Settings`. It fits 360px with 14px links and 8px side padding. The header is absent in the listen session.

Demo banner, above the header, `leaf`, all product pages in demo:
- `Namuna sinf. Ismlar va natijalar o‘ylab topilgan, o‘zgarishlar saqlanmaydi. | Sample class. Names and results are invented, and changes are not saved.`
- Link: `O‘z sinfingizni oching | Set up your own class` to `/signup`. Then `LangToggle`.

| Situation | uz | en | Situation | uz | en |
|---|---|---|---|---|---|
| Loading | Yuklanmoqda… | Loading… | Could not load | Ma’lumotlarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring. | Could not load the data. Check your connection and try again. |
| Retry | Qayta urinish | Try again | Could not save | Saqlanmadi. Yozganlaringiz shu sahifada turibdi. Qayta urinib ko‘ring. | Not saved. What you entered is still on this page. Try again. |
| Session expired | Hisobdan chiqib qolgansiz. Qayta kiring, tugallanmagan ish shu brauzer oynasida saqlangan. | You have been signed out. Log in again; your unfinished work is kept in this browser tab. | | | |
| Cancel | Bekor qilish | Cancel | Save | Saqlash | Save |
| Saving | Saqlanmoqda… | Saving… | Saved | Saqlandi | Saved |

### 5.1 Landing `/`
See section 6.

### 5.2 Log in, sign up, forgot, reset
Purpose: get in. The whole page is `cover`; the form is the white label of the exercise book: one paper sheet, `cover-deep` border, `radius-sheet`.
```
375px                          1280px
| Savod360       English    |  | Savod360                            English  |
| +-----------------------+ |  |      +--------------------------+            |
| | Hisobingizga kiring   | |  |      | Hisobingizga kiring      |            |
| | Elektron pochta  [__] | |  |      | Elektron pochta  [_____] |            |
| | Parol [__] Ko‘rsatish | |  |      | Parol [____]  Ko‘rsatish |            |
| | [      Kirish       ] | |  |      | [ Kirish ]               |            |
| | Parolni unutdingizmi? | |  |      | Parolni unutdingizmi?    |            |
| +-----------------------+ |  |      +--------------------------+            |
| Hisobingiz yo‘qmi? Oching |  |      Hisobingiz yo‘qmi? Hisob oching         |
```
Labels sit above full-width fields. The sheet is 26rem wide; at 1280px its left edge is at one third of the page. Validate on submit, then on change. Focus moves to the first field with an error. Fields use the correct `autocomplete`. Logged-in visitors are sent to `/app`.

| Element | uz | en | Element | uz | en |
|---|---|---|---|---|---|
| Login h1 | Hisobingizga kiring | Log in | Sign-up h1 | O‘qituvchi hisobini oching | Create a teacher account |
| Forgot h1 | Parolni tiklash | Reset your password | Reset h1 | Yangi parol qo‘ying | Set a new password |
| Name | Ismingiz va familiyangiz | Your full name | Email | Elektron pochta | Email |
| Password | Parol | Password | Password hint | Kamida 8 ta belgi | At least 8 characters |
| Show / hide | Ko‘rsatish / Yashirish | Show / Hide | Login button, busy | Kirish, Kirilmoqda… | Log in, Logging in… |
| Sign-up button, busy | Hisob ochish, Ochilmoqda… | Create account, Creating… | Forgot link | Parolni unutdingizmi? | Forgot your password? |
| Sign-up note | Hisob ochish orqali siz bolalar ma’lumoti qanday saqlanishi bilan tanishganingizni bildirasiz. Link: Maxfiylik | By creating an account you confirm you have read how children’s data is kept. Link: Privacy | | | |
| Forgot text | Pochtangizni yozing. Yangi parol qo‘yish uchun havola yuboramiz. | Enter your email. We will send a link to set a new password. | Forgot button | Havolani yuborish | Send the link |
| Forgot done | Agar bu pochta bilan hisob ochilgan bo‘lsa, havola yuborildi. Spam jildini ham tekshiring. | If an account uses this email, the link has been sent. Check the spam folder too. | | | |
| Confirm email | Pochtangizni oching. {email} manziliga tasdiqlash havolasini yubordik. | Check your email. We sent a confirmation link to {email}. | Reset button | Parolni saqlash | Save password |
| To sign-up | Hisobingiz yo‘qmi? Hisob oching | No account? Create one | To login | Hisobingiz bormi? Kiring | Have an account? Log in |

| Error | uz | en | Error | uz | en |
|---|---|---|---|---|---|
| Empty name | Ismingizni yozing. | Enter your name. | Bad email | Pochta manzilini to‘liq yozing, masalan ism@mail.uz. | Enter a full email address, such as name@mail.uz. |
| Short password | Parol kamida 8 ta belgidan iborat bo‘lsin. | Use at least 8 characters. | Wrong login | Pochta yoki parol noto‘g‘ri. | The email or password is wrong. |
| Email not confirmed | Avval pochtangizga kelgan havola orqali hisobni tasdiqlang. | First confirm your account with the link we emailed. | Too many tries | Urinishlar ko‘payib ketdi. Bir necha daqiqadan keyin qayta urining. | Too many attempts. Try again in a few minutes. |
| Dead reset link | Bu havolaning muddati o‘tgan. Yangisini so‘rang. | This link has expired. Ask for a new one. | | | |
| Accounts unavailable | Hozircha hisob ochib bo‘lmaydi. Namuna sinf ishlayapti. Link: Namunani ko‘rish | Accounts are not available right now. The sample class works. Link: See the sample | | | |

An already registered email gets the same "Check your email" page, so the form does not reveal who has an account.

### 5.3 Privacy `/privacy`
Purpose: let a teacher answer a parent's question. Paper page, 46rem, public header. Same layout at both widths. h1, then five h2 questions with short answers.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Bolalar ma’lumoti bilan nima qilamiz | What we do with children’s data | Q1 | Bola haqida nima saqlanadi? | What is kept about a child? |
| A1 | Siz yozgan ism, jurnaldagi raqam, o‘qish natijalari va o‘zingizning izohlaringiz. Tug‘ilgan sana, manzil, rasm yoki hujjat raqami so‘ralmaydi. Familiya shart emas. | The name you enter, the register number, reading results and your own notes. We do not ask for a date of birth, address, photo or document number. A surname is not required. | | | |
| Q2 | Ovoz yozuvi qayerda turadi? | Where is the recording kept? | Q3 | Ovoz boshqa xizmatga yuboriladimi? | Is the audio sent to another service? |
| A2 | Yozuv faqat ochiq turgan sahifada turadi va sahifa yopilganda yo‘qoladi. Biz uni saqlamaymiz. | The recording exists only in the open page and is gone when the page closes. We do not store it. | | | |
| A3 | Faqat siz sozlamada ruxsat berib, “Yozuvdan xatolarni qidirish” tugmasini bossangiz. Shunda yozuv matnga aylantirish uchun ElevenLabs xizmatiga yuboriladi. Bolaning ismi yuborilmaydi. Yozuvda ism aytilgan bo‘lsa, u ham eshitiladi. | Only if you allow it in settings and press “Look for errors in the recording”. The recording is then sent to ElevenLabs to be turned into text. The child’s name is not sent. If a name is spoken in the recording, it will be heard. | | | |
| Q4 | Natijalarni kim ko‘radi? | Who sees the results? | Q5 | Hammasini qanday o‘chiraman? | How do I delete everything? |
| A4 | Hisob egasi, ya’ni siz. Boshqa o‘qituvchilar ko‘ra olmaydi. Nosozlikni tuzatish uchun Savod360 texnik xodimi bazaga kirishi mumkin. | The account owner: you. Other teachers cannot see them. Savod360 technical staff can reach the database to fix a fault. | | | |
| A5 | Sozlamalarda “Hisobni o‘chirish” tugmasi bor. U sinflar, o‘quvchilar va natijalarni butunlay o‘chiradi. | Settings has a “Delete account” button. It permanently removes classes, pupils and results. | | | |
| Contact | Savol bo‘lsa: info@savod360.uz | Questions: info@savod360.uz | | | |

### 5.4 First run `/app` with no class
Purpose: from an empty account to a list of names in two minutes. One page, one form. Not a wizard.
```
375px                          1280px
| Sinfingizni kiriting      |  | Sinfingizni kiriting                              |
| Sinf nomi  [2-B]          |  | Sinf nomi [2-B]        | O‘quvchilar              |
| Sinf  (1)(2)(3)(4)        |  | Sinf (1)(2)(3)(4)      | [Aliyev Jasur          ] |
| Maqsad [__] so‘z/daq.     |  | Maqsad [__]            | [Dilnoza               ] |
| O‘quvchilar               |  |                        | 28 ta ism                |
| [ textarea, 8 rows      ] |  | [ Sinfni ochish ]                                 |
| 28 ta ism                 |
| [ Sinfni ochish ]         |
```
The names box counts non-empty lines live. Leading numbers, dots, tabs and extra spaces are removed ("1. Aliyev" becomes "Aliyev"). Two identical names are allowed; the count line says so. Names may be left empty. The target is prefilled with the starting number for the grade defined by the architecture plan.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Sinfingizni kiriting | Set up your class | Name | Sinf nomi | Class name |
| Name example | Masalan, 2-B | For example, 2-B | Grade | Nechanchi sinf? | Which grade? |
| Target | Maqsad: bir daqiqada to‘g‘ri o‘qilgan so‘zlar | Target: correct words in a minute | Pupils | O‘quvchilar | Pupils |
| Target hint | Bu davlat me’yori emas, boshlash uchun taxminiy son. Sinfingizga qarab o‘zgartiring. Bo‘sh qoldirsangiz, ravonlik baholanmaydi. | This is not an official norm, only a number to start with. Change it to suit your class. If you leave it empty, smoothness is not judged. | | | |
| Pupils hint | Jurnaldagi tartibda, har qatorga bitta ism. Ro‘yxatni nusxalab qo‘ysangiz ham bo‘ladi. | In register order, one name per line. You can paste a list. | | | |
| Count | {n} ta ism | {n} names | Button, busy | Sinfni ochish, Ochilmoqda… | Create class, Creating… |
| Duplicates | {name} ikki marta yozilgan. Farqlash uchun familiyasining bosh harfini qo‘shing. | {name} appears twice. Add a surname initial to tell them apart. | | | |
| No class name | Sinf nomini yozing. | Enter a class name. | No grade | Sinfni tanlang. | Choose a grade. |
| Bad target | Maqsad 1 dan 250 gacha butun son bo‘lsin. | The target must be a whole number from 1 to 250. | | | |

### 5.5 Class page `/$space`
Purpose: whom do I listen to now, and who needs what. Order: the class name, up next, then the register. The class name sits on a `cover` band, like the name on the front of the book.
```
375px                             1280px
| Savod360  Sinf Matnlar Soz. |   | Savod360   Sinf  Matnlar  Sozlamalar                     |
|#############################|   |##########################################################|
|# 2-B sinf  v               #|   |# 2-B sinf  v                        [O‘quvchi qo‘shish] #|
|# 28 o‘quvchi, 19 tasi      #|   |# 28 o‘quvchi, 19 tasi tinglangan                        #|
|#############################|   |##########################################################|
| Navbatda                    |   | Navbatda             | № Ism      Aniq. So‘z/d Tush. Ish  |
| Dilnoza          [Tinglash] |   | Dilnoza   [Tinglash] | 1 Aziza    96%   52    80%  Must. |
|  hali tinglanmagan          |   |  hali tinglanmagan   | 2 Bekzod   84%   31    60%  So‘z. |
|  Bugun yo‘q                 |   | Jasur     [Tinglash] | 3 Dilnoza  hali tinglanmagan      |
| Jasur            [Tinglash] |   |  16 kun oldin        | 4 Jasur    97%   58    40%  Tush. |
|-----------------------------|   | (18rem, sticky)      | ...                               |
| Hammasi v                   |
| 2 Bekzod                    |
|   So‘zlarni o‘qish, 9-dek.  |
```
- The class name is the switcher: a menu with other classes and "Yangi sinf | New class". With one class it is still a menu. Up next: at most five. "Tinglash" is primary only on the first; the others are secondary. The reason is under the name.
- Phone rows are two lines and show no figures; figures are on the pupil's page. The whole row opens the pupil. Desktop rows are a real `<table>`; the name is the link and the row is clickable. `rule` lines between rows, no vertical lines, no zebra.
- Filter: on desktop a row of text buttons above the table with counts ("So‘zlarni o‘qish 6"); on a phone a native select. When a focus is chosen, a line above the list offers the group activity: title, minutes, "Mashqni ochish | Open the activity", which opens a dialog with `ActivitySteps` and "Chop etish | Print". Measures show "–" when not measured, with the accessible text "o‘lchanmagan | not measured".
- Sort is register order. There is no sorting by score: the page is not a ranking.
- States: day 1 (names, no results): the register shows number and name only; "Navbatda" becomes the instruction below. No names: the "add pupils" form is on the page itself. Unfinished session: a notice above everything.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | {name} sinf | Class {name} | Count | {n} o‘quvchi, {m} tasi tinglangan | {n} pupils, {m} heard |
| Day 1 heading | {name}dan boshlaymizmi? | Shall we start with {name}? | Day 1 button | {name}ni tinglash | Listen to {name} |
| Day 1 text | U bitta qisqa matnni o‘qiydi, siz xatolarni belgilaysiz. Taxminan besh daqiqa ketadi. | They read one short text and you mark the errors. It takes about five minutes. | | | |
| Up next | Navbatda | Up next | Listen | Tinglash | Listen |
| Reason, never | Hali tinglanmagan | Not heard yet | Reason, days | {n} kun oldin tinglangan | Heard {n} days ago |
| Away | Bugun yo‘q | Away today | All done | Hozircha hammasi tinglangan. Keyingi navbat {date} kuni. | Everyone has been heard for now. The next turn is on {date}. |
| All done, extra | Istalgan o‘quvchini ro‘yxatdan tanlab tinglashingiz mumkin. | You can still choose any pupil from the list. | All | Hammasi | All |
| Columns | №, Ism, Aniqlik, To‘g‘ri so‘z/daq., Tushunish, Nima ustida ishlash, Oxirgi marta | No., Name, Accuracy, Correct words/min, Understanding, Work on, Last heard | | | |
| Not heard | Tinglanmagan | Not heard | Filter empty | Bu guruhda hozircha hech kim yo‘q. | Nobody is in this group yet. |
| Add pupils | O‘quvchi qo‘shish | Add pupils | Add button | {n} o‘quvchini qo‘shish | Add {n} pupils |
| No names | Sinfda hali o‘quvchi yo‘q. Ismlarni yozing yoki ro‘yxatni nusxalab qo‘ying. | The class has no pupils yet. Type the names or paste a list. | Draft notice | {name} bilan boshlangan tinglash tugallanmagan. | The session with {name} is unfinished. |
| Draft actions | Davom ettirish / O‘chirib tashlash | Continue / Discard | | | |

In "{name}dan" and "{name}ni" the suffix is joined directly to the name; it is regular after any Uzbek name.

### 5.6 Student `/$space/students/$id`
Purpose: is it changing, and what is still hard. Order: name and listen button, next step, chart, recurring words, history, note.
```
375px                          1280px
| < 2-B sinf                |  | < 2-B sinf                                            |
| Bekzod                    |  | Bekzod                              [ Tinglash ]      |
| [ Tinglash ]              |  | Hozir: so‘zlarni o‘qish            | Qiyin so‘zlar     |
| Hozir: so‘zlarni o‘qish   |  |  activity title, minutes           | ketayotganda  3   |
|  activity title, minutes  |  | Bir daqiqadagi to‘g‘ri so‘zlar     | chiqquncha    2   |
| Bir daqiqadagi so‘zlar    |  |  60 - - - - - - maqsad             |                   |
|  chart 180px              |  |  40    o----o                      | Izoh              |
| Qiyin so‘zlar             |  |  20 o                              | [               ] |
| Tinglashlar               |  | Tinglashlar                        |                   |
| 12-dek. Akmalning daftari |  | 12-dek.  Akmalning daftari  90%  40  33%  Tushunish    |
| Izoh                      |
```
- Chart: hand-written SVG, no library. Rate only. Ink line 2px, 8px round points, target as a dashed `cover-deep` line labelled "maqsad {n} | target {n}". Point labels show the number. The y-axis starts at 0. Focusing or tapping a point shows date and text name below the chart. Under it: "Matnlar har xil, shuning uchun kichik farqlarga ortiqcha ahamiyat bermang. | The texts differ, so do not read much into small changes."
- One result: no chart, only the sentence in the table below. The history table gives the same data to screen readers. Recurring words: words missed two or more times across sessions, most frequent first, at most 12, in Andika, with the count. If none recur, show the last session's missed words with the second heading. The note saves on blur and shows "Saqlandi".
- A menu "Yana | More" has rename, change number, move to archive, delete.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| Next step | Hozir: {focus} | Now: {focus} | Next step, none | Xulosa uchun yana bir marta tinglash kerak. | One more session is needed to say what to work on. |
| Chart | Bir daqiqada to‘g‘ri o‘qilgan so‘zlar | Correct words in a minute | One result | O‘zgarishni ko‘rish uchun yana bir marta tinglang. | Listen once more to see a change. |
| Recurring | Qayta-qayta qiynagan so‘zlar | Words missed more than once | Last words | Oxirgi safar qiynagan so‘zlar | Words missed last time |
| History | Tinglashlar | Sessions | Note | O‘zingiz uchun izoh | Your own note |
| Note hint | Faqat siz ko‘rasiz. Sog‘lig‘i yoki oilasi haqida yozmaslikni maslahat beramiz. | Only you see this. We advise against writing about health or family. | | | |
| No sessions | {name} hali tinglanmagan. | {name} has not been heard yet. | Archive | Arxivga olish | Move to archive |
| Archive text | {name} ro‘yxatdan olinadi. Natijalari saqlanadi, sozlamalardan qaytarish mumkin. | {name} leaves the register. The results are kept, and you can bring them back in settings. | | | |
| Delete title | {name} va barcha natijalari o‘chirilsinmi? | Delete {name} and all their results? | Delete text | Buni qaytarib bo‘lmaydi. | This cannot be undone. |
| Delete verb | O‘chirish | Delete | | | |

### 5.7 Listen session `/$space/listen/$studentId`
Purpose: get trustworthy marks while a child is sitting there. No header, no navigation, one main button per step, always in the bottom dock. `StepLine` at the top: "{name}" and "{i} / 4 {step}". The numbers are honest here: it is a sequence.

Steps: `Matn | Text`, `O‘qish | Reading`, `Tekshirish | Check`, `Hikoya | Story`. Leaving: "Chiqish | Leave" at the top right. With anything recorded it asks: "Tinglashni to‘xtatasizmi? | Leave this session?", "Belgilar shu brauzer oynasida saqlanadi, ovoz yozuvi esa yo‘qoladi. | The marks are kept in this browser tab, but the recording will be lost.", buttons "Chiqish | Leave" and "Davom etish | Continue".

**Step 1, text**
```
375px                             1280px
| Bekzod              Chiqish |   | Bekzod   1 / 4 Matn                       Chiqish |
| 1 / 4 Matn                  |   | Bekzod nimani o‘qiydi?                            |
| Bekzod nimani o‘qiydi?      |   | (o) Akmalning daftari     | Bola qayerdan o‘qiydi?|
| (o) Akmalning daftari       |   |     2-sinf, 31 so‘z       | (o) Qog‘ozdan         |
|     2-sinf, 31 so‘z         |   | ( ) Niholning soyasi      | ( ) Shu ekrandan      |
| ( ) Niholning soyasi        |   |     O‘qigan: 9-dekabr     |                       |
| Boshqa matnlar              |   | Boshqa matnlar            | [ ] Ovozini yozib olish|
| Bola qayerdan o‘qiydi?      |   |                                                   |
| (o) Qog‘ozdan ( ) Ekrandan  |   |                                                   |
|-----------------------------|   |---------------------------------------------------|
| [ O‘qishga o‘tish ]         |   |                              [ O‘qishga o‘tish ]  |
```
- Offer three texts: the class grade, unread ones first. If the last accuracy was below the decoding threshold in `score.ts`, include one from the grade below, with the reason. The first unread text is preselected. "Boshqa matnlar" expands the full list by grade, own texts first. The set-up choice is remembered on this device.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | {name} nimani o‘qiydi? | What will {name} read? | Text facts | {g}-sinf, {n} so‘z | Grade {g}, {n} words |
| Already read | O‘qigan: {date}. Tanish matn natijani oshirib ko‘rsatishi mumkin. | Read on {date}. A familiar text can raise the result. | Easier | O‘tgan safar matn og‘irlik qildi, bu yengilroq. | Last time the text was too hard. This one is easier. |
| Other texts | Boshqa matnlar | Other texts | Print | Matnni chop etish | Print the text |
| Set-up | Bola qayerdan o‘qiydi? | Where will the child read from? | Paper | Qog‘ozdan | From paper |
| Paper hint | Siz shu ekranda xatolarni belgilab borasiz. | You mark errors on this screen as they read. | Device | Shu ekrandan | From this screen |
| Device hint | Ovozi yozib olinadi, xatolarni keyin qayta eshitib belgilaysiz. | The voice is recorded, and you mark errors afterwards while listening again. | | | |
| Record | Ovozini ham yozib olish | Also record the voice | Record hint | Yozuv shu sahifadan tashqariga chiqmaydi va sahifa yopilganda yo‘qoladi. | The recording stays in this page and is gone when it closes. |
| Next | O‘qishga o‘tish | Go to reading | | | |

**Step 2, reading from paper**
```
375px                             1280px
| Bekzod        0:23   Chiqish|   | Bekzod  2 / 4 O‘qish        0:23        Chiqish |
| Akmal maktabga ketayotganda |   |   Akmal maktabga ketayotganda daftarini uyda    |
|                ------------ |   |                  ------------                   |
| daftarini uyda qoldirganini |   |   qoldirganini esladi. U tezda ortiga qaytdi.   |
| esladi. U tezda ortiga      |   |                                                 |
|-----------------------------|   |-------------------------------------------------|
| (Xato) (Tashladi) (Tuzatdi) |   | (Xato o‘qidi)(Tashlab ketdi)(O‘zi tuzatdi) Bekor |
| [undo] [Pauza] [ Tugatdi ]  |   |                          [Pauza]   [ Tugatdi ]  |
```
- Before start: the passage is visible, pens are disabled, and the dock has one button. Pressing it starts the clock at once. No countdown: the teacher starts it when the child says the first word. "Tugatdi" stops the clock and goes to step 3. No confirmation. If pressed by mistake, step 3 has "O‘qishga qaytish".
- The clock is `--text-heading`, tabular, always visible, never flashing. Paused: the passage stays visible and taps still mark. Microphone, if chosen: ask when "Boshlash" is pressed, before the clock starts. If refused in the paper set-up, continue without it and show the notice. Keep the screen awake with the Wake Lock API where it exists.
- Refresh, phone call, tab hidden for more than 5 seconds: the clock pauses at the moment the page was hidden.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| Before | Bola birinchi so‘zni aytishi bilan “Boshlash”ni bosing. Keyin xato o‘qilgan so‘zga teging. | Press “Start” as the child says the first word. Then tap each word they misread. | | | |
| Reassure | Biror xatoni o‘tkazib yuborsangiz, keyin tuzatasiz. | Miss one? You can fix it afterwards. | Start | Boshlash | Start |
| Pause / resume | Pauza / Davom etish | Pause / Resume | Finish | Tugatdi | Finished |
| Long | Uch daqiqa bo‘ldi. Bola charchagan bo‘lsa, shu yerda to‘xtating. | Three minutes have passed. If the child is tired, stop here. | Recording on | Yozilyapti | Recording |
| Paused after return | Sahifa yopilgani uchun vaqt to‘xtatildi. Bola qolgan joyidan davom etsin. | The clock was paused because the page was closed. Let the child continue from the same place. | | | |
| Recording lost | Sahifa yangilangani uchun ovoz yozuvi yo‘qoldi. Belgilaringiz joyida. | The page was reloaded, so the recording is gone. Your marks are still here. | | | |
| Microphone refused, paper | Mikrofonga ruxsat berilmadi. Yozuvsiz davom etyapmiz, belgilash ishlaydi. | The microphone was not allowed. We are continuing without a recording; marking works. | | | |

**Step 2, reading from this device**
The teacher sees one preparation page, then hands over the device. The child's page has the title, the text in `--text-reading-child`, and one button. No marks, no clock, no pupil name, no "Leave".
```
Teacher: Qurilmani bolaga bering          Child: Akmalning daftari
         [level bar] Mikrofon eshityapti         Akmal maktabga ketayotganda
         [ Bolaning sahifasini ochish ]          daftarini uyda qoldirganini...
                                                 [ Boshladim ]  ->  [ O‘qib bo‘ldim ]
```
- "Boshladim" starts the clock and recording. "O‘qib bo‘ldim" becomes active after 5 seconds, so a double tap cannot end the reading. The text is dimmed to ink-soft before the start. After finishing, a neutral page asks the child to hand the device back. The teacher's button goes to step 3. The text is no longer visible, so the child cannot reread it before retelling.
- Refresh here loses the recording: return to the preparation page and say so.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| Prepare h1 | Qurilmani bolaga bering | Hand the device to the child | Mic good | Mikrofon eshityapti | The microphone can hear you |
| Prepare text | Ekranda faqat matn turadi. Bola o‘qib bo‘lgach, qurilmani qaytarib oling. | The screen will show only the text. Take the device back when the child has finished. | | | |
| Mic quiet | Ovoz eshitilmayapti. Biror so‘z ayting yoki mikrofonni tekshiring. | No sound yet. Say something, or check the microphone. | Open | Bolaning sahifasini ochish | Open the child’s page |
| Mic refused | Bu usul mikrofonsiz ishlamaydi. Brauzer sozlamasidan ruxsat bering yoki bola qog‘ozdan o‘qisin. | This way of listening needs the microphone. Allow it in the browser settings, or let the child read from paper. | | | |
| Switch | Qog‘ozdan o‘qiydi | Use paper instead | Child start | Boshladim | I’m starting |
| Child finish | O‘qib bo‘ldim | I’ve finished | Child thanks | Rahmat! Endi qurilmani o‘qituvchingga ber. | Thank you! Now give the device to your teacher. |
| Teacher | Men o‘qituvchiman | I am the teacher | | | |

**Step 3, check**
```
375px                             1280px
| Bekzod  3 / 4 Tekshirish    |   | Bekzod  3 / 4 Tekshirish                  Chiqish |
| Matnni oxirigacha o‘qidimi? |   | Belgilarni tekshiring     | Matn oxirigacha       |
| [ Ha ]  [ Yo‘q ]            |   |  marked passage           |  o‘qidimi? [Ha][Yo‘q] |
| > 0:42  0.75x               |   |                           | > 0:42   0.75x        |
|  marked passage             |   |                           | Xatolarni qidirish    |
| 31 so‘zdan 28 tasi to‘g‘ri  |   |                           | 31 so‘zdan 28 tasi    |
|-----------------------------|   |---------------------------------------------------|
| pens / word strip           |   | pens / word strip                [ Hikoyaga o‘tish ]|
| [ Hikoyaga o‘tish ]         |
```
- The reached-the-end question must be answered before continuing. "Yo‘q" switches to `last`; after the tap it reads "“{word}” so‘zida to‘xtadi" with "O‘zgartirish | Change". The player and the error search appear only when there is a recording. The player continues while words are tapped. The time can be corrected: "0:42 O‘zgartirish" opens minutes and seconds fields.
- Error search appears only in `/app`. If consent is off, pressing it opens the consent dialog first. While it works the teacher can keep marking. A word the teacher has already marked never receives a proposal.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Belgilarni tekshiring | Check the marks | End? | Bola matnni oxirigacha o‘qidimi? | Did the child read to the end? |
| Yes / no | Ha / Yo‘q | Yes / No | Tap last | O‘qigan oxirgi so‘ziga teging. | Tap the last word they read. |
| Stopped | “{word}” so‘zida to‘xtadi | Stopped at “{word}” | End not answered | Avval bola qayergacha o‘qiganini ko‘rsating. | First show how far the child read. |
| Replay / stop | Qayta eshitish / To‘xtatish | Listen again / Stop | Running total | {n} so‘zdan {c} tasi to‘g‘ri | {c} of {n} words correct |
| Search | Yozuvdan xatolarni qidirish | Look for errors in the recording | Searching | Yozuv tekshirilmoqda. Belgilashda davom etishingiz mumkin. | Checking the recording. You can keep marking. |
| Search hint | Dastur mos kelmagan so‘zlarni qalamda belgilaydi. Qaysi biri xato ekanini siz hal qilasiz. | The program marks words that do not match in pencil. You decide which are errors. | | | |
| Found | {n} ta so‘zni ko‘rib chiqing. | {n} words to look at. | Consent title | Yozuvni boshqa xizmatga yuborishga rozimisiz? | Send recordings to another service? |
| None found | Mos kelmagan so‘z topilmadi. Dastur ham adashishi mumkin, shubha bo‘lsa qayta eshiting. | No mismatches were found. The program can be wrong too; listen again if in doubt. | | | |
| Consent text | Bolaning ovozi matnga aylantirish uchun ElevenLabs xizmatiga yuboriladi. Ismi yuborilmaydi. Bu ruxsatni sozlamalardan istalgan payt bekor qilasiz. Maktabingiz yoki ota-ona roziligi kerak bo‘lsa, avval uni oling. | The child’s voice is sent to ElevenLabs to be turned into text. The name is not sent. You can withdraw this in settings at any time. If your school or the parents must agree, ask them first. | | | |
| Consent verb | Roziman, yuborilsin | I agree, send it | Too long | Yozuv juda uzun, uni yuborib bo‘lmaydi. O‘zingiz eshitib belgilang. | The recording is too long to send. Listen and mark it yourself. |
| Service failed | Yozuvni tekshirib bo‘lmadi. Belgilaringiz joyida, o‘zingiz eshitib davom etavering. | The recording could not be checked. Your marks are safe; carry on by listening yourself. | | | |
| Daily limit | Bugungi tekshirishlar tugadi. Ertaga yana ishlaydi. Hozir o‘zingiz eshitib belgilang. | Today’s checks are used up. They return tomorrow. For now, listen and mark yourself. | | | |
| Nothing heard | Yozuvda nutq aniq eshitilmadi. | No clear speech was found in the recording. | Unreviewed title | {n} ta taklif ko‘rilmagan | {n} suggestions not reviewed |
| Unreviewed text | Davom etsangiz, ular xato deb hisoblanmaydi. | If you continue, they will not count as errors. | Unreviewed verbs | Davom etish / Ko‘rib chiqish | Continue / Review them |
| Next | Hikoyaga o‘tish | Go to the story | Back | O‘qishga qaytish | Back to reading |

**Step 4, story**
```
375px                             1280px
| Bekzod  4 / 4 Hikoya        |   | Bekzod  4 / 4 Hikoya                      Chiqish |
| Bola aytib bersin           |   | Bola aytib bersin         | Savollar              |
| “Nima bo‘lganini aytib ber” |   | “Nima bo‘lganini aytib    | Akmal nega qaytdi?    |
| [x] Daftar uyda qoldi       |   |  ber.”                    | Javob: daftari uchun  |
| [ ] Akmal uyga qaytdi       |   | [x] Daftar uyda qoldi     | (To‘liq)(Qisman)(Yo‘q)|
| Aytmadi, o‘tkazish          |   | [ ] Akmal uyga qaytdi     |                       |
| Savollar ...                |   |                           |                       |
|-----------------------------|   |---------------------------------------------------|
| [ Natijani saqlash ]        |   |                              [ Natijani saqlash ] |
```
- Events are full-width checkbox rows. The first tick or "Hech birini aytmadi" makes the retelling count; otherwise it is skipped, and the page says so above the button. Answers are three-part radio groups with no default. Tapping the selected answer clears it. A second attempt to save uses the same id, so nothing is doubled.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Endi bola aytib bersin | Now let the child tell the story | Tick | Aytgan voqealarini belgilang. O‘z so‘zi bilan aytsa ham bo‘ladi. | Tick the events they mention. Their own words are fine. |
| Prompt | Matnni yoping va so‘rang: “Hikoyada nima bo‘ldi? Boshidan aytib ber.” | Cover the text and ask: “What happened in the story? Tell me from the beginning.” | | | |
| None told | Hech birini aytmadi | Told none of them | Skip | Hikoya so‘ralmadi | I did not ask for a retelling |
| Questions | Savollar | Questions | Answer | Kutilgan javob: {answer} | Expected answer: {answer} |
| Choices | To‘liq / Qisman / Yo‘q | Full / Partly / No | Save | Natijani saqlash | Save the result |
| Warning | Hikoya va savollar belgilanmadi. Natijada tushunish haqida xulosa bo‘lmaydi. | The retelling and questions are empty. The result will say nothing about understanding. | | | |

### 5.8 Record `/$space/records/$id`
Purpose: what to do next, and why we say so. Order: finding, next activity, measures, passage, note. The finding is a sentence, not a score.
```
375px                             1280px
| < Bekzod         12-dekabr  |   | < Bekzod                    12-dekabr, Akmalning daftari |
| Matnni o‘qiydi, lekin       |   | Matnni o‘qiydi, lekin mazmuni        | Keyingi: Dilnoza  |
| mazmuni to‘liq yetib        |   | to‘liq yetib bormayapti              | [ Tinglash ]      |
| bormayapti                  |   | why sentence                         |                   |
| why sentence                |   | Shu hafta: activity, steps, words    | Chop etish        |
| Shu hafta: activity         |   |--------------------------------------| Tahrirlash        |
| Aniqlik    31 dan 28   90%  |   | Aniqlik     31 so‘zdan 28 tasi   90% | O‘chirish         |
| Ravonlik   42 soniya   40   |   | Ravonlik    42 soniya, maqsad 35  40 |                   |
| Tushunish  9 dan 3     33%  |   | Tushunish   9 balldan 3 tasi     33% |                   |
|  marked passage             |   |  marked passage                      |                   |
```
The h1 and explanation depend on `score.reason`. Thresholds come from `RULE` in `score.ts` (`{min}` is `accuracyLow`, `{secure}` is `accuracySecure`); do not type numbers in the copy. Round percentages and rates down (`Math.floor`) everywhere, so 89.6% is never shown as 90% beside a 90% threshold.

| `reason` | h1 uz / en | Why uz / en |
|---|---|---|
| `accuracy-low` | Hozir so‘zlarni to‘g‘ri o‘qish ustida ishlash kerak / Reading the words correctly comes first | {n} so‘zdan {e} tasi xato o‘qildi yoki tashlab ketildi. Aniqlik {a}%, chegara esa {min}%. So‘zlar qiynayotganda tezlik va tushunishga xulosa chiqarishga erta. / {e} of {n} words were misread or skipped. Accuracy is {a}% and the threshold is {min}%. While the words are hard, it is too early to judge speed or understanding. |
| `accuracy-borderline-and-slow` | So‘zlarni tanish hali ko‘p kuch olyapti / Recognising words still takes a lot of effort | Aniqlik {a}%, bir daqiqada {w} ta to‘g‘ri so‘z. Xato ham bor, o‘qish ham maqsaddan sekin, shuning uchun avval so‘zlardan boshlang. / Accuracy is {a}% with {w} correct words a minute. There are errors and the pace is below target, so start with the words. |
| `accuracy-borderline` | So‘zlarni aniqroq o‘qish ustida ishlang / Work on reading the words more exactly | Aniqlik {a}%. Mustaqil o‘qish uchun {secure}% kerak. Tezligi va tushunishi hozir asosiy muammo emas. / Accuracy is {a}%; independent reading needs {secure}%. Pace and understanding are not the main problem now. |
| `rate-below-target` | So‘zlarni to‘g‘ri o‘qiydi, endi ravonlik kerak / The words are right; now they need to flow | Bir daqiqada {w} ta to‘g‘ri so‘z o‘qidi. Siz qo‘ygan maqsad {t} ta. / They read {w} correct words in a minute. Your target is {t}. |
| `comprehension-low` | Matnni o‘qiydi, lekin mazmuni to‘liq yetib bormayapti / Reads the text, but the meaning is not getting through | O‘qishi yetarli, ammo hikoya va savollardan {p} balldan {g} ball oldi. / The reading itself is sufficient, but the retelling and questions earned {g} of {p} points. |
| `all-met` | Bu matnni mustaqil o‘qiy oladi / Can read this text independently | To‘g‘ri, ravon va tushunib o‘qidi. Keyingi safar qiyinroq matn bering. / Read correctly, smoothly and with understanding. Give a harder text next time. |
| `nothing-read` | Xulosa uchun ma’lumot yetmadi / Not enough to say | Birorta so‘z o‘qilmadi. Osonroq matn bilan yana urinib ko‘ring. / No words were read. Try again with an easier text. |
| `too-few-words` | same as above | Bola juda oz so‘z o‘qidi. Uzunroq yoki osonroq matn bilan yana tinglang. / Too few words were read. Listen again with a longer or easier text. |
| `no-time` | same | Vaqt o‘lchanmagan, shuning uchun ravonlik haqida aytib bo‘lmaydi. / The reading was not timed, so nothing can be said about pace. |
| `time-implausible` | same | O‘qish vaqti haqiqatga to‘g‘ri kelmaydi. Vaqtni tekshirib, tuzating. / The reading time does not look possible. Check it and correct it. |
| `no-target` | same | Sinf uchun maqsad qo‘yilmagan, shuning uchun ravonlik baholanmadi. / The class has no target, so pace was not judged. |
| `comprehension-skipped` | O‘qishi yaxshi, tushunishi tekshirilmagan / The reading is fine; understanding was not checked | Hikoya va savollar so‘ralmagan. / The retelling and questions were not asked. |
| `comprehension-too-little` | same as skipped | Savollar juda oz so‘ralgan. / Too few questions were asked. |
| `text-unfinished` | same as skipped | Bola matnni oxirigacha o‘qimagan, shuning uchun hikoyani baholab bo‘lmaydi. / The child did not finish the text, so the retelling cannot be judged. |

`score.cautions` not already used as the reason appear as plain lines under the measures, using the same "why" sentences.
- From the second session a line sits under the explanation: "O‘tgan safar ({date}): bir daqiqada {w0} ta. Hozir {w1} ta. | Last time ({date}): {w0} a minute. Now {w1}." Choose the activity by focus: the first in `activities` with that focus not shown on the previous record. If `usesMissedWords`, list this child's missed words in Andika below the steps. With no focus, show no activity.
- A mark that came from the recording is listed under the passage: "{n} ta belgi yozuvdan taklif qilingan, siz tasdiqlagansiz. | {n} marks were suggested from the recording and confirmed by you." "Tahrirlash" reopens steps 3 and 4 with the saved data, without audio. Saving recalculates. Next pupil: the first name in Up next other than this one.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| This week | Shu hafta sinab ko‘ring | Try this week | Words | Mashq uchun so‘zlar | Words to practise |
| Accuracy | Aniqlik: {n} so‘zdan {c} tasi to‘g‘ri | Accuracy: {c} of {n} words correct | Self-corrected | {n} ta so‘zni o‘zi tuzatdi, ular to‘g‘ri hisoblandi | {n} words self-corrected, counted as correct |
| Rate | Ravonlik: {s} soniyada {c} ta to‘g‘ri so‘z | Pace: {c} correct words in {s} seconds | Understanding | Tushunish: {k} voqeadan {j} tasi, savollardan {q} ball | Understanding: {j} of {k} events, {q} points from questions |
| Not measured | O‘lchanmadi | Not measured | Passage | Qanday o‘qidi | How it was read |
| Actions | Ota-ona uchun chop etish / Tahrirlash / O‘chirish | Print for parents / Edit / Delete | Next | Keyingi: {name} | Next: {name} |
| Delete title | Bu natija o‘chirilsinmi? | Delete this result? | Not found | Bu natija topilmadi. U o‘chirilgan bo‘lishi mumkin. | This result was not found. It may have been deleted. |

Parent print, A4, black on white, Uzbek regardless of interface language: "{name}ning o‘qishi, {date}"; "Assalomu alaykum! Bugun {name} “{title}” matnini o‘qidi."; the h1 sentence; "Uyda {minutes} daqiqa shunday mashq qiling:"; the steps; the words in Andika 20pt; "O‘qituvchi: {fullName}". For a null focus the parent print is not offered.

### 5.9 Texts `/$space/texts`
Purpose: choose, print or add a text. A list grouped by grade under h2 "1-sinf" to "4-sinf", own texts in a first group. Each row: title in Andika, word count, "Chop etish". Selecting a title opens the text.
```
375px                          1280px
| Matnlar  [Matn qo‘shish]  |  | Matnlar                             [Matn qo‘shish] |
| O‘zingiz qo‘shgan         |  | list (24rem)         | Akmalning daftari             |
| 1-sinf                    |  | 1-sinf               | passage in Andika             |
|  Title          28 so‘z   |  |  Title      28 so‘z  | Voqealar, Savollar            |
| 2-sinf                    |  | 2-sinf               | [Chop etish]                  |
```
On a phone the open text replaces the list, with "Matnlar" as the way back. The printed text has only the title and passage in Andika 20pt, line 1.8; no questions, grade or logo, because the child holds it. Editing or deleting an own text does not change saved results.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Matnlar | Texts | Own | O‘zingiz qo‘shgan | Added by you |
| Own empty | O‘zingiz yozgan yoki foydalanishga ruxsatingiz bor matnni qo‘shishingiz mumkin. | You can add a text you have written or are allowed to use. | Add | Matn qo‘shish | Add a text |
| Title / text | Sarlavha / Matn | Title / Text | Events | Asosiy voqealar | Key events |
| Events hint | Har qatorga bittadan. Bola hikoya qilganda shularni belgilaysiz. | One per line. You tick these as the child retells. | Question / answer | Savol / Kutilgan javob | Question / Expected answer |
| Add question | Savol qo‘shish | Add a question | Short text | Matnda {n} so‘z bor. Xulosa chiqarish uchun bu kam bo‘lishi mumkin. | The text has {n} words. That may be too few to judge. |
| No title / text | Sarlavhani yozing. / Matnni yozing. | Enter a title. / Enter the text. | Edit / delete | Tahrirlash / O‘chirish | Edit / Delete |
| Delete title | “{title}” o‘chirilsinmi? | Delete “{title}”? | Delete text | Avvalgi natijalarda bu matn saqlanib qoladi. | Earlier results keep their copy of this text. |

### 5.10 Settings `/$space/settings`
Purpose: change facts, control data. One column, 46rem, five h2 sections separated by 48px. Each section saves on its own. At 1280px headings sit in a 14rem left column and fields on the right. In demo, sections "Siz" and "Ma’lumotlar" are replaced by the line below.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Sozlamalar | Settings | You | Siz | You |
| Fields | Ism va familiya / Maktab (ixtiyoriy) | Full name / School (optional) | Class | {name} sinf | Class {name} |
| Class fields | the labels and hints of 5.4 | same | Target note | O‘zgarish faqat keyingi tinglashlarga ta’sir qiladi. | The change affects future sessions only. |
| Archived | Arxivdagi o‘quvchilar / Qaytarish | Archived pupils / Bring back | Archive class | Sinfni arxivga olish | Archive the class |
| Language | Til | Language | Recordings | Ovoz yozuvlari | Recordings |
| Consent | Xatolarni qidirish uchun yozuvni ElevenLabs xizmatiga yuborishga ruxsat | Allow recordings to be sent to ElevenLabs to look for errors | Consent hint | Har safar o‘zingiz tugmani bosganda yuboriladi, o‘z-o‘zidan yuborilmaydi. | Sent only when you press the button, never automatically. |
| Data | Ma’lumotlar | Data | Export | Hamma ma’lumotni yuklab olish | Download all data |
| Log out | Hisobdan chiqish | Log out | Delete | Hisobni o‘chirish | Delete account |
| Delete title | Hisob va undagi hamma narsa o‘chirilsinmi? | Delete the account and everything in it? | Delete verb | Butunlay o‘chirish | Delete permanently |
| Delete text | {n} o‘quvchi va {m} natija butunlay o‘chadi. Buni qaytarib bo‘lmaydi. Davom etish uchun pochtangizni yozing. | {n} pupils and {m} results will be permanently deleted. This cannot be undone. Type your email to continue. | | | |
| Demo | Namuna sinfda hisob sozlamalari yo‘q. | The sample class has no account settings. | | | |

### 5.11 Not found and error
Paper page with the wordmark, h1, one sentence and one button, left-aligned at 16px (375) or in the 46rem column (1280). No illustration.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| 404 h1 | Bunday sahifa yo‘q | There is no such page | 404 text | Havola eskirgan yoki noto‘g‘ri yozilgan bo‘lishi mumkin. | The link may be old or mistyped. |
| 404 button | Bosh sahifaga qaytish | Go to the home page | Error h1 | Sahifa ochilmadi | The page did not open |
| Error text | Nosozlik biz tomonda. Tugallanmagan tinglash shu brauzer oynasida saqlangan. | The fault is on our side. An unfinished session is kept in this browser tab. | Error button | Qayta ochish | Open again |

## 6. Landing page
The argument, in order: you already count words; the count hides the reason; here is the reason appearing under your finger; here is what a session takes; here is who decides; here is why it matters here; try it.
```
375px                             1280px
|#############################|   |##############################################################|
|# Savod360   English  Kirish#|   |# Savod360                         English  Kirish  Hisob ochish|
|# Nechta so‘z o‘qigani      #|   |# Nechta so‘z o‘qigani      | +-----------------------------+ #|
|# ma’lum. Nega qoqilgani-   #|   |# ma’lum. Nega              | | marked passage              | #|
|# chi?  lead                #|   |# qoqilgani-chi?            | |                             | #|
|# +-----------------------+ #|   |# lead                      | | pens                        | #|
|# | marked passage        | #|   |#                           | |-----------------------------| #|
|# | pens                  | #|   |# [Hisob ochish]            | | finding, facts              | #|
|# | finding, facts        | #|   |# Namuna sinfni ko‘rish     | +-----------------------------+ #|
|# +-----------------------+ #|   |##############################################################|
|# [Hisob ochish]            #|   grid: 5 columns text, 7 columns sheet, both top-aligned
```
The header is not sticky. There is no in-page navigation. Sections below the hero are paper, 96px apart (64px on a phone), text left-aligned in the same 5 / 7 grid: the heading in the left 5 columns, evidence in the right 7.

### 6.1 The live exhibit
`MarkedPassage` in `live` mode, `PenBar`, then `Finding` in compact form (h1 text only). It uses the real `score()`; no number is typed by hand. The text is a constant in the landing file, not imported from `content.ts`, so later edits to texts cannot shift the word indexes:
"Akmal maktabga ketayotganda daftarini uyda qoldirganini esladi. U tezda ortiga qaytdi. Daftarini olib chiqquncha avtobus ketib qoldi. Akmal maktabga piyoda borishga majbur bo‘ldi. Ertasi kuni u sumkasini uydan chiqishdan oldin tekshirdi."
31 words. Zero-based starting marks: 2 `ketayotganda` misread, said "ketganda"; 13 `chiqquncha` self-corrected; 19 `piyoda` skipped; 26 `sumkasini` misread, said "sumkani". Seconds 42, target 35, last word 30. Retelling: 2 of 6 events. Three questions: full, no, no.

Checked against the current `score.ts`. At the start: 28 of 31 correct, 90%, 40 correct words a minute, 3 of 9 points, focus **comprehension**. One more error gives 27 of 31, 87%, 38 a minute, focus **decoding**. That change is the point of the page. Cover it with a unit test: start is `comprehension`, one more misread is `decoding`. If a later change to `score.ts` breaks the test, adjust the seconds or target here, never the scoring. Below the pens: finding (h2 in `--text-heading`, the h1 text of 5.8), then the three facts as ordinary sentences in a list. `aria-live="polite"` on the finding only. When marks differ from the start, show "Boshidan boshlash | Start over".

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h1 | Nechta so‘z o‘qigani ma’lum. Nega qoqilgani-chi? | You know how many words the child read. Do you know why they stumbled? | Primary | Hisob ochish | Create an account |
| Lead | Savod360 bilan bolani bir necha daqiqa tinglaysiz, xatolarini belgilaysiz va hozir nima ustida ishlash kerakligini ko‘rasiz: so‘zlarni o‘qish, ravonlik yoki tushunish. | With Savod360 a teacher listens to a child for a few minutes, marks the errors, and sees what to work on now: reading the words, reading smoothly, or understanding. | | | |
| Secondary | Namuna sinfni ko‘rish | See the sample class | Login | Kirish | Log in |
| Instruction | Belgilanmagan so‘zlardan yana biriga teging va xulosa qanday o‘zgarishini kuzating. | Tap one more unmarked word and watch the conclusion change. | Label | O‘quvchi o‘ylab topilgan, hisob-kitob haqiqiy. | The pupil is invented. The calculation is real. |
| Gloss | (not shown) | The text is in Uzbek. Akmal forgets his exercise book, goes back for it, misses the bus and has to walk. | Fact 1 | {n} so‘zdan {c} tasini to‘g‘ri o‘qidi: {a}%. | Read {c} of {n} words correctly: {a}%. |
| Fact 2 | Bir daqiqada {w} ta to‘g‘ri so‘z, maqsad {t} ta. | {w} correct words in a minute; the target is {t}. | Fact 3 | Hikoyaning 6 ta voqeasidan 2 tasini aytdi, 3 ta savoldan 1 tasiga javob berdi. | Retold 2 of the 6 events and answered 1 of 3 questions. |

### 6.2 The same count, two needs
Two short passages side by side (stacked on a phone), `view` mode, on paper with no cards; a single `rule` line between them. Each shows the first 11 words of the exhibit, "Akmal" to "qaytdi." Child A: 15 seconds, word 2 misread, 10 correct. Child B: 10.5 seconds, words 1, 2, 5 and 10 misread (zero-based, as is word 2 for child A), 7 correct. Both are exactly 40 correct words a minute. Show the seconds beside each passage: "15 soniya | 15 seconds", "10,5 soniya | 10.5 seconds". Under each, one sentence.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h2 | Ikkalasi ham bir daqiqada 40 ta to‘g‘ri so‘z o‘qidi | Both read 40 correct words in a minute | Text | Jurnalda ikkalasiga bir xil son yoziladi. Yordam esa har xil kerak. | The register shows the same number for both. The help they need is different. |
| A | Birinchisi deyarli xatosiz o‘qidi, lekin nima bo‘lganini aytib bera olmadi. Unga hikoya qilish va “nega?” degan savollar kerak. | The first read almost without errors but could not say what happened. They need retelling and “why” questions. | | | |
| B | Ikkinchisi tez o‘qidi, lekin uzun so‘zlarda adashdi. Unga shu so‘zlarni bo‘g‘inlab o‘qish kerak. | The second read quickly but stumbled on long words. They need to read those words syllable by syllable. | | | |
| Label | Misollar o‘ylab topilgan. | The examples are invented. | | | |

### 6.3 A session
A real sequence, so an ordered list with ordinary numerals. No icons. The right column shows, beside item 2, the pen bar as it appears in the product.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h2 | Bitta bolani tinglash shunday o‘tadi | What listening to one child looks like | 3 | Bola hikoyani aytib beradi, siz aytgan voqealarini belgilaysiz. | The child retells the story and you tick the events they mention. |
| 1 | Matn tanlaysiz. 1-4-sinflar uchun tayyor matnlar bor, o‘zingiznikini ham qo‘shasiz. | Choose a text. There are ready texts for grades 1 to 4, and you can add your own. | | | |
| 2 | Bola qog‘ozdan o‘qiydi, siz telefonda xato so‘zga tegasiz. Vaqtni dastur o‘lchaydi. | The child reads from paper while you tap the errors on your phone. The program keeps time. | | | |
| 4 | Xulosa, sababi va aynan shu bola qiynalgan so‘zlar bilan mashq chiqadi. | You get a conclusion, the reason for it, and an activity using the words this child missed. | | | |

### 6.4 Who decides
| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h2 | Bahoni dastur emas, siz qo‘yasiz | You judge. The program counts. | | | |
| P1 | Har bir son siz qo‘ygan yoki tasdiqlagan belgidan chiqadi. Istalgan natijani ochib, qaysi so‘z sabab bo‘lganini ko‘rasiz. | Every number comes from a mark you made or confirmed. Open any result and see which words caused it. | | | |
| P2 | Xohlasangiz, dastur ovoz yozuvini matn bilan solishtirib, shubhali so‘zlarni qalamda ko‘rsatadi. U adashishi mumkin, shuning uchun siz tasdiqlamaguncha hech narsa hisoblanmaydi. | If you wish, the program compares a recording with the text and shows doubtful words in pencil. It can be wrong, so nothing counts until you confirm it. | | | |
| P3 | Bola haqida faqat ism saqlanadi, ovoz yozuvi saqlanmaydi. Link: Maxfiylik | The only personal detail kept is the child’s name. Recordings are not stored. Link: Privacy | | | |

The right column shows one line of passage with one pen mark and one pencil mark, and captions "Siz belgiladingiz | You marked this" and "Dastur taklif qildi | The program suggested this".

### 6.5 Why here, and what we do not know
The figure was checked in the source, PIRLS 2021 Exhibit 1.3. Link the words "PIRLS 2021" to `https://pirls2021.org/wp-content/uploads/2022/files/1-3_achievement-results-2.pdf`. The numbers stay in the sentence at text size.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h2 | Nega aynan boshlang‘ich sinf | Why the primary years | h3 | Hali bilmaganlarimiz | What we do not know yet |
| P1 | PIRLS 2021 xalqaro tadqiqotida O‘zbekistonning 4-sinf o‘quvchilari o‘qish bo‘yicha o‘rtacha 437 ball oldi. Shkalaning markaziy nuqtasi 500 ball. | In the PIRLS 2021 international study, grade 4 pupils in Uzbekistan averaged 437 points in reading. The centre point of the scale is 500. | | | |
| P2 | Bunday tadqiqot mamlakatni ko‘rsatadi, ertaga qaysi bolaga nima qilish kerakligini esa sinfdagi o‘qituvchi bilishi kerak. | A study like that describes a country. Knowing what to do tomorrow, for which child, is the teacher’s job, and it needs a tool that fits into a lesson. | | | |
| P3 | O‘zbek tilida bir daqiqada nechta so‘z o‘qish kerakligi bo‘yicha rasmiy me’yorni tasdiqlay olmadik, shuning uchun maqsadni siz qo‘yasiz. Xulosa qoidalari o‘zbek sinflarida hali sinovdan o‘tmagan. Bu ishni o‘qituvchilar bilan birga qilmoqchimiz. | We could not verify an official words-per-minute norm for Uzbek, so the teacher sets the target. Our decision rules have not yet been validated in Uzbek classrooms. We want to do that work with teachers. | | | |
| Contact | Sinfingizda sinab ko‘rmoqchimisiz? info@savod360.uz | Want to try it in your class, or help us test it? info@savod360.uz | | | |

### 6.6 Close
A `cover` field. h2 in `--text-display`, one primary button, one text link. Then a paper footer: `Savod360, Jizzax | Savod360, Jizzakh`, `Maxfiylik | Privacy`, `info@savod360.uz`, `LangToggle`.

| | uz | en | | uz | en |
|---|---|---|---|---|---|
| h2 | Ertaga bitta bolani tinglab ko‘ring | Listen to one child tomorrow | Text | Sinf ro‘yxatini kiritsangiz, birinchi tinglashga tayyorsiz. | Enter your class list and you are ready for the first session. |
| Buttons | Hisob ochish / Namuna sinfni ko‘rish | Create an account / See the sample class | | | |

Page title: `Savod360: bola nega qiynalib o‘qiyotganini bilish uchun | Savod360: find out why a child struggles to read`. Description: use the lead. When accounts are unavailable (no Supabase settings), the primary button on the landing page becomes "Namuna sinfni ko‘rish" and "Hisob ochish" is absent.

## 7. Self-review
| Where it would look generated | Change |
|---|---|
| Hero as slogan, subtitle, two buttons and a screenshot | The hero is the working instrument; the first action is a tap on a word |
| Three large numbers with small labels under the finding | Three sentences at body size. The finding is the largest text |
| Three equal cards: decoding, fluency, comprehension | Removed. They appear only as outcomes of a reading |
| "How it works" with icons and 01 / 02 / 03 | An ordinary numbered list, because it is a sequence, beside the real pen bar |
| Traffic-light pupils and coloured pills | Plain ink words. Red belongs to the pen |
| Purple gradient and sparkle for machine features | Pencil: grey, dashed, erasable, and visibly weaker than ink |
| Dashboard tiles ("28 pupils", "82% average") | One sentence under the class name. No averages anywhere |
| One radius and soft shadow on everything | Radius by role; a shadow only on things that float |
| Exercise-book costume: grid paper, margin line, handwriting font, spiral binding | Refused. The book is present in the cover field, the white label, ruled register rows and the pen marks, each doing a job |
| Fade-up on scroll and count-up numbers | Only the drawing of a mark moves, in answer to a tap |
| Testimonials, logos, "trusted by" | Replaced by what we do not know yet, and one checked figure with its source |
| Small caps label above each heading, dot-separated facts, arrows on buttons | None. No coloured word in a headline, no empty-state illustration, no sign-up wizard |

For a native teacher to check: "Nega qoqilgani-chi?", "O‘zi tuzatdi", "bo‘g‘inlab o‘qish", and whether "Navbatda" sounds natural for pupils waiting to read.
