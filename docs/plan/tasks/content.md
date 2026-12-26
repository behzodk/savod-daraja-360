You are an Uzbek primary-literacy specialist and native-level writer. Read /Users/behzod/codes/savod_360/savod-v2/docs/plan/brief.md and obey its isolation rules. The existing three texts are in /Users/behzod/codes/savod_360/savod-v2/src/lib/savod/data.ts.

Write ONE file: /Users/behzod/codes/savod_360/savod-v2/src/lib/content.ts. Import types from "./types" (another agent is creating that file now; code against exactly these shapes):
Passage = { id: string; title: string; grade: 1|2|3|4; body: string; events: string[]; questions: { ask: string; answer: string; kind: "literal"|"inference"|"vocabulary" }[] }
Activity = { id: string; focus: "decoding"|"fluency"|"comprehension"|"independent"; title: {uz: string; en: string}; minutes: number; steps: {uz: string[]; en: string[]}; usesMissedWords: boolean }

Export `builtinPassages: Passage[]` and `activities: Activity[]`.

Passages: 12, three per grade, ids stable kebab-case. Word counts: grade 1 25-35, grade 2 45-60, grade 3 75-95, grade 4 105-130. Keep "Akmalning daftari", "Niholning soyasi" and "Yo‘qolgan kalit" (ids akmal, nihol, kalit), editing them to fit the grade that suits their difficulty and fixing any awkward Uzbek. All others original (do not reproduce textbook or folk texts). Real settings for children in Uzbekistan, real narrative with cause and effect or an informative topic; varied names, girls and boys, city and village; no moralising, no brands, no religion or politics. Grade 1: short sentences, common words, mostly open syllables, no long suffix chains. The three texts in a grade must be of comparable difficulty so that repeated measurement is fair. Same-grade texts should not reuse characters.
Each: 4-6 key events (short, in story order, phrased so a teacher can tick them while a child retells) and 3-4 questions mixing literal, inference and at most one vocabulary, each with a short expected answer. Questions must not be answerable without the text and must not give away another answer.
Orthography: Uzbek Latin, ‘ (U+2018) in o‘ and g‘, ’ (U+2019) for tutuq belgisi, proper capitals, ordinary full stops and commas, no semicolons in grades 1-2, no quotation dialogue in grade 1.

Activities: 10 (3 decoding, 3 fluency, 3 comprehension, 1 independent), 5-10 minutes, needing only paper and pencil, concrete enough that a teacher or parent can do them today, steps of one sentence each, 3-5 steps. Base them on established practice (repeated reading, echo reading, phrase marking, syllable work, retelling chains, why-questions); claim no effect sizes. Mark usesMissedWords where the child's own missed words are the material.

Then verify with a throwaway script outside the repo (the system temp dir): word counts in range, only correct apostrophe characters, unique ids, shapes valid. Re-read every Uzbek sentence critically for grammar and naturalness and fix it. Do not commit.

Final message: under 200 words: table of id, grade, word count, and the specific sentences you are least sure are natural and that a native teacher should check.