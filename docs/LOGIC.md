# Logic and data
## Rules
| Feature | Rule |
|---|---|
| Autosave | Changes are sent every 3 seconds |
| Active time | Counts while the tab is visible and you gave input in the last 90 seconds |
| Activity "Read" | A page open for 10 seconds |
| Revision due | 1 day, 7 days, and from 30 days after marking done |
| Prelims score | +2 right, −2/3 wrong, blank 0; only questions with a key count |
| Streak | Consecutive days with active study time |

## Note file
`content/<paper>/<subject>/NNNN-title.md`. The number sets the order.
```
---
id: GS 2|Polity and Constitution|Preamble
paper: GS 2
subject: Polity and Constitution
unit: Constitution and rights
title: Preamble
---
Markdown or HTML
```
`id` must be unique and should never change.

## Data bank rows
| File | Row |
|---|---|
| `mains.json` | `[paper, year, marks, question, topic, subject]` |
| `prelims.json` | `[year, number, question, [4 options], answer 0–3 or -1, explanation, subject]` |
| `answers.json` | `[start of question, intro, body, conclusion, "step>step"]` |
| `syllabus.json` | `[[heading, [lines]]]` |
| `books.json` | `[[group, "book|book"]]` |

Syllabus ticks are stored by heading and line position, so add new lines at the end.

## Progress file
`done, notes, syl, ver, read, time, day, tests, hist, log, last, date, hl, theme, fs`
