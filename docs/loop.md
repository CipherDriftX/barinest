# The build loop

Date: 2026-12-16. This file tells Claude Code how to build Hamkhooneh. Its purpose is to end the answer "you're right, it doesn't solve the problem yet". The build always knows where the finish line is, and how far away it is, before Aryan has to ask.

## 1. The finish line

The finish line for this stage is the Definition of Done table in `PLAN.md` (D1 to D9). Nothing else counts as done: not a demo, not "the code works", not a feeling.

## 2. One iteration

1. **Read** `PLAN.md` (goal, scenarios, want and don't-want lists, Definition of Done) and the last entry in `docs/loop-log.md`.
2. **Measure.** Run the scenario browser tests (Sara, Ali, Reza and Mina, empty app) and the checks for D1 to D8. Record the numbers, not opinions.
3. **Ask "is it there yet?"** using the questions in section 3, and write the answers down.
4. **Choose** the one change that turns the most red lines green, or the one that removes the biggest reason a real user gives up.
5. **Research** first if the gap is a knowledge gap. Add what was found, with sources, to `docs/research.md`.
6. **Build** the smallest change that does it. No mocks or fake data in the product. Tests use their own fixtures, never the production database.
7. **Measure again.** The same tests as step 2.
8. **Ship** through an issue, a branch, a PR with a real review, and a rebase merge (`mindsuit tool ship`).
9. **Log** the iteration in `docs/loop-log.md` (format in section 5).
10. **Repeat** until every line is green. Then run the real-user check (D9).

## 3. "Is it there yet?" Ask these every iteration

1. Which Definition of Done lines fail right now? Answer from the test output.
2. For each failing line: what exactly is the cause? Give evidence (a test, a measurement, a user quote).
3. Walk Sara's scenario on a 360 px phone screen with slow 4G. Where would she give up, hesitate, or feel unsafe? Then do Ali's, then Reza and Mina's.
4. Is there a page, field or feature that moves no Definition of Done line and no scenario need? **Cut it.**
5. Is anything here only needed by a future app with 5,000 users? Ask: "Would a student notice if this were missing this semester?" If no, don't build it.
6. Did anything we learned change the plan? If yes, update `PLAN.md` (the want and don't-want lists, or the Definition of Done) in its own PR, with the evidence.
7. Is there a decision only Aryan can make (money, brand, accounts, legal, launch timing)? Ask him in one short question. Decide everything else, and record why.

## 4. Hard rules

- **No "not there yet" without a plan.** Any status report names the failing lines, their causes, and the next change, which is already in progress.
- **No "done" with a red line.** Even one red line means not done.
- **The don't-want list is a wall.** Building anything on it needs evidence and a `PLAN.md` PR first.
- **No fake data in the product.** No seeded listings, fake profiles or invented counts (`PLAN.md` section 2.5).
- **Headless Claude runs** go through `mindsuit run`, never raw `claude -p`.
- **Every step is shipped**: commit, push, PR, review, merge. Author `CipherDriftX <aryan.haghighinew@gmail.com>`.
- When code exists, D1 to D8 become softsuit contracts (the browser stage for the scenario tests). The softsuit Stop lock then blocks "done" while any gate is red.

## 5. Loop log format (`docs/loop-log.md`)

Each entry:

```
## <date> iteration <n>

| D | Pass line | Now | Status |
|---|---|---|---|
| D1 | 6 taps, 90 s | 9 taps, 140 s | red |
...

Gave-up points found: <scenario: where and why>
Changed: <what, PR link>
Cut: <what and why, or "nothing">
Learned: <fact + source, or "nothing">
Next: <the one change for the next iteration>
```

## 6. Real users (weekly, from the first listing on)

- Every week, talk to 3 real people: one host, one seeker, one team-up member.
- Ask the same 5 questions:
  1. What were you trying to do?
  2. Where did you get stuck?
  3. What almost made you go back to the groups?
  4. What would you tell a friend about it?
  5. What did you wish it did?
- Write their answers in the loop log, in their own words. A quote beats a guess.

## 7. Stages (grow only when the numbers say so)

| Stage | Who | Move on when |
|---|---|---|
| 1 (now) | Iranian students at 2 or 3 Istanbul universities | D1 to D9 green, and 20 found-it events in one month |
| 2 | Iranian students at all Istanbul universities | 100 found-it events in one month, and first request within 24 h for 80% of listings |
| 3 | Other foreign students, then Turkish students | Set the target when stage 2 is reached |

Nothing from a later stage gets built early.
