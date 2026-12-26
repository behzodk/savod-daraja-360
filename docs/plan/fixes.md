# Lead review: fixes after wave 2
1. Landing, phone: the finding must stay visible while words are tapped (sticky at the bottom of the exhibit sheet below lg). Desktop: finding visible at 1280x720.
2. Landing h1 at 1280px: six lines in English. Lower the display size or widen the column; four lines at most.
3. PenBar: Undo wraps to its own line at 1280px on the landing; "Self-corrected" crowds its pill at 360px.
4. Texts, 1280px: right two thirds empty until a text is chosen. Open the first text of the class's grade by default on desktop. Put "Added by you" after the built-in texts when it is empty.
5. Practice words: sentence-initial capitals ("Uchinchi", "Kechqurun") should be lower case; keep names capitalised.
6. "Away today" link is indented 4px from the name above it.
7. Cover misaligns with the header; D overrides it by className. Fix in Cover itself.
8. Sign-up with email confirmation off reveals registered addresses. Accepted for testing; confirmation must be on at launch.
9. WordStrip fills most of a phone screen in the check step. The selected word and its line must stay visible above it; compact it to at most about 40% of an 812px-high screen.
10. The result shows 17 s where the session showed 0:16. Use one rounding rule everywhere.
11. DemoBanner appears while listening; design 5.0 says the session has no header. Hide the banner there, but keep a short "sample" label in the step line.
12. After one early reload the "clock was paused" notice was missing. Find the cause (likely a reload before the first draft save) and fix it with a test.

# Opus review: fix round 2 (item 1, scoring claims, and 16, 17 are done by the lead)
2. HIGH A typed text is lost. `$space.texts.tsx` (list link `setForm(null)`), `router.tsx`: on desktop, clicking a listed text discards a half-written story without asking; if the login has expired, Save redirects to /login and unmounts the form (also class setup, pupil lists, notes). Use the `useBlocker` guard from EditRecord and confirm in the link. On a failed SAVE show "Log in again" opening a new tab, instead of redirecting; redirect only for failed reads.
3. Offline teachers are sent to login. `$space.tsx`: after token expiry, offline `getSession()` returns null session plus a retryable error. Redirect only when there is no retryable error.
4. Login loop when the device clock is over an hour slow. `router.tsx`, `auth/form.ts`: server 401 while the browser thinks the token is valid. Call `refreshSession()` once on 401, then sign out locally.
5. Repeating a device reading mixes two readings. `draft.ts` `restart` resets time but keeps marks and last word. Clear both and say so in the notice.
6. Two tabs overwrite a result. `draft.ts`: after tab A saves, tab B rewrites the draft when hidden and can replace the result. Close the draft on the `storage` removal event.
7. Recording can stop unnoticed. `recorder.ts`, `DeviceRead.tsx`, `ReadStep.tsx`: a call or the 5-minute limit ends it while the clock continues; resuming after "Finished" is not recorded. Show a notice.
8. iOS below 16.4: regex lookbehind throws at import, page appears but nothing works. Show an unsupported-browser message that itself needs no modern syntax and respects the CSP nonce.
9. `TextStep.tsx` "The recording stays in this page" is untrue if error search is used. Add "unless you ask to look for errors" (and Uzbek).
10. `$space.students.$id.tsx`: with no class target a strong reader always gets "One more session is needed". Show the actual reason.
11. `UpNext.tsx`: "Everyone has been heard" appears when the only unheard pupils are away. Check for them.
12. `Register.tsx`, `History.tsx`: impossible rates appear as normal; the chart hides them. Use `ratePoint` everywhere.
13. `draft.ts`: re-choosing a text whose body was edited keeps marks on shifted words. Compare the body too.
14. `align.ts`: misreading the last two words proposes nothing and says "No mismatches were found". Correct "25", "5-sinf", "asta-sekin" (heard as two words) are proposed as misread. Soften the message; split hyphens; skip digit tokens.
15. `ErrorSearch.tsx`: moving to the story during a search drops the result but uses an attempt. Keep the search in `Session`.
18. Unused dependencies: the lead removes these.
