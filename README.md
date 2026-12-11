# Margin of Error — Finals

A finals roguelite. You solve real exam-format problems on paper, **bet your confidence** before you answer, and every recognised mistake becomes a **nemesis** that comes back after 3 hours in a new form.

## Play

| Where | How |
|---|---|
| Laptop, quickest | Double-click `index.html`. Everything works except offline caching. |
| Laptop, full PWA | Run `python -m http.server 8765`, then open <http://localhost:8765>. In Chrome or Edge, click Install in the address bar. |
| Phone | The game needs an HTTPS host. See "Phone / PWA" below. |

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
- **Mock exam.** Blueprint-weighted and timed, with no feedback until the end.
- **Map.** Each skill tile moves fog → seen → fragile → solid → proven. Proven needs a delayed win, a novel-surface win and your latest attempt correct.

## Verify

```
node tests/verify.js
```

The test does three things:

- Checks the 46 instructor-sourced items against their worked answers.
- Fuzzes every skill: each generated item must grade its own key as correct, and each common-error answer must be detected as that error.
- Checks the hand-written derivatives and chain-rule answers numerically.

## Phone / PWA

Installing a service worker needs HTTPS. Options:

1. **GitHub Pages** (free). On a free account the repository must be public. That would publish the problems and your exam schedule.
2. **Netlify Drop / Cloudflare Pages.** Drag the folder in. This needs your account.
3. **Same Wi-Fi.** Run `python -m http.server 8765 --bind 0.0.0.0` and open `http://<laptop-ip>:8765` on the phone, then use Add to Home Screen. There is no offline cache over plain HTTP.

## Known limits

- AE 311: EXAM-TOPICS-F26 was not in Drive. Coverage follows L3, L5, HW 7, HW 8 and the in-class problems.
- AE 310: check Canvas for whether a note sheet is allowed on Exam 4.
- The readiness percentages are an unvalidated model estimate. Compare them with your real scores after each exam.
- Concept answers are self-marked against key ideas. The game flags an idea you tick if your answer does not contain words for it.
