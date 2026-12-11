# Margin of Error — Finals

A finals roguelite. You solve real exam-format problems on paper, **bet your confidence** before you answer, and every recognised mistake becomes a **nemesis** that comes back after 3 hours in a new form.

## Play

| Where | How |
|---|---|
| Laptop, quickest | Double-click `index.html`. Everything works except offline caching. |
| Laptop, full PWA | Run `python -m http.server 8765`, then open <http://localhost:8765>. In Chrome or Edge, click Install in the address bar. |
| Live (any device) | <https://crunchybrunch.github.io/margin-of-error/>. On a phone: open it, then **Add to Home Screen** (iOS Share menu) or **Install app** (Android Chrome menu). |

Progress is stored in each browser's local storage. Use **Stats → Export save** and **Paste save** to move it between devices.

## Courses and content

| Course | Exam | Skills | Instructor items reproduced (tests) |
|---|---|---|---|
| AE 309 Acoustics | Mon 12/14 10:10 | 29 | Review Q1a/1b/6, Topic 1 concert + AHU sum, Topic 4 Ex. 2, STC-52, door gaps, NC Room 1, opera RT |
| AE 310 HVAC (Exam 4) | Tue 12/15 14:30 | 12 | Lecture 4.1 example, 40 ton/55 kW, Practicum 10.1 Q1–Q5, bin rows 17 °F/62 °F, balance point |
| AE 311 Lighting | Wed 12/16 08:00 | 15 | HW 7 #2, #6–#11, #13–#16; HW 8 #6–#8 |
| MATH 220 Matrices | Wed 12/16 10:10 | 28 | Midterm 1 Q1, Q2, Q10, Q12 |
| MATH 231 Multivariable | Thu 12/17 08:00 | 23 | HW 8 13.5 #16/#30/#40; HW 9 14.2 #6/#20/#22/#28 |

Every generator is randomised. A run never repeats the same numbers, and novel variants count toward mastery.

## How it plays

- **Run (~25 min, 15 items).** The scheduler picks items by exam weight, weakness, decay and nemeses that are due. It balances conceptual, short and long problems to each exam's blueprint.
- **Triage.** Name the principle on paper first, then reveal it.
- **Bet.** Hunch +30/−30, Sure +70/−130, Certain +90/−330. This is a proper scoring rule: honest bets maximise Insight.
- **Nemeses.** Each numeric step stores the answers that common errors produce. If your answer matches one, that error becomes a named nemesis. Beat it twice to defeat it: once after ≥ 3 h, then again on a different kind of problem.
- **Gauntlets.** Three look-alike problems with feedback held until all three are in.
- **Second looks.** A missed problem returns a few items later with new numbers. Confident misses can win back most of their chips there.
- **Mock exam.** Blueprint-weighted and timed. Answers are sealed: no Insight, hints or marking until pencils-down. When time runs out, unanswered items score zero. You then self-mark written answers and review every item against the key.
- **Coach.** The home screen names the best next session across all five exams: exam proximity × share of grade × readiness gap, plus nemeses due. Late at night before an exam it tells you to sleep.
- **Pre-exam brief.** A printable page per course: the errors you actually made with their fixes, your weakest skills weighted by exam value, how your unexplained errors happen (you tag them in one tap), and your calibration. **Last call** queues one item per active nemesis.
- **Map.** Each skill tile moves fog → seen → fragile → solid → proven. Proven needs a delayed win, a novel-surface win and your latest attempt correct.

## Sound and motion

- **Music** is generated live with Web Audio, in a different key for each course. There are no audio files, so it works offline.
- **While you solve**, the music drops to a steady pad with no melody. Changing background sound competes with working memory (the irrelevant-sound effect). Melody comes back between problems.
- **Mock exams** stay near-silent, like the exam room. A chime sounds at 5 min and 1 min left.
- **Effects** are tuned to the chord that is playing: chip clinks scale with your bet, wins arpeggiate, confident misses and nemesis spawns hit harder.
- **Controls:** the speaker button opens Sound, Music and Effects settings. Press `M` to mute or unmute music. Stats → Settings has the same controls and a Motion switch.
- Motion respects the system "reduce motion" setting.

## Verify

```
node tests/verify.js
node tests/e2e.js
```

`verify.js` does three things:

- Checks the 46 instructor-sourced items against their worked answers.
- Fuzzes every skill: each generated item must grade its own key as correct, and each common-error answer must be detected as that error.
- Checks the hand-written derivatives and chain-rule answers numerically.

`e2e.js` drives headless Chrome or Edge over the DevTools protocol (no dependencies; set `CHROME_PATH` if neither is found). It plays mock exams and checks that nothing leaks before pencils-down, checks time-up scoring, second looks, the brief, old-save import and offline play, and checks that the service worker leaves other apps' caches alone.

## Hosting

GitHub Pages serves the `main` branch of this repository. The repository is public for now. On a free account, making it private turns Pages off.

Pushing to `main` updates the site. The service worker is network-first, so changes reach installed copies the next time you are online.

## Known limits

- AE 311: EXAM-TOPICS-F26 was not in Drive. Coverage follows L3, L5, HW 7, HW 8 and the in-class problems.
- AE 310: check Canvas for whether a note sheet is allowed on Exam 4.
- The readiness percentages are an unvalidated model estimate. Compare them with your real scores after each exam.
- iPhone: the ring/silent switch mutes web audio. Flip it to hear sound.
- Concept answers are self-marked against key ideas. The game flags an idea you tick if your answer does not contain words for it.
