# Requirements

## Screens
| Screen | Must do |
|---|---|
| Today | Goal rings, top 3 priorities, due and overdue items, today's habits, next exams and deadlines |
| All | Grid of categories; search |
| Category | Tracks, trackers, this week's summary, charts |
| Tracker | Add, edit, delete, history, filters, chart |
| Track | Topics with status, target dates, linked entries, progress |
| Add (+) | Pick tracker (current one preselected), enter values, save, undo |
| Goals | Create and edit goals, progress, expected pace |
| Review | Weekly and monthly: completed, missed, totals, comparison, wins and blockers |
| Settings | Account, sync status, categories, accent, reminders, export, import, delete data |

## Customisation
- Create, rename, reorder, hide and delete categories and trackers
- Add fields: text, long text, number, money, date, time, checkbox, choice, rating, link, image (allowed on all 9 tracker kinds; image fields hold one photo each in v1)
- A removed field is hidden, so old data is kept
- A field's type cannot change once it has data

## Tracks and topics
- A track belongs to a category (CSE211, DSA, Philosophy)
- Topics can nest one level and have status (todo, doing, done, revise), target date and estimated hours
- Entries can optionally link to a track and topic
- CSV import: `topic,subtopic,target_date,hours`, with preview and row errors
- A track can be moved to another category, keeping history

## Calculations
- **Streak:** counts scheduled days only; show current and best; a miss never deletes history
- **Attendance:** `p = present / (present + absent)`; cancelled classes are ignored. Minimum `m` is set per subject (default 75%).
  - Can miss: `floor(present / m - total)` when `p >= m`
  - Must attend in a row: `ceil((m * total - present) / (1 - m))` when `p < m`
  - No classes yet: show nothing
- **Goal:** metric is count, sum or days met, over day, week, month or year
- **Expected pace:** target × fraction of the period elapsed
- **Week:** starts Monday, changeable in Settings
- **Money:** stored as whole paise, shown in ₹ (INR only in v1)

## Quality
- Open to usable in about 2 seconds on a mid-range phone after first visit
- Saving feels instant
- Smooth with 50,000 entries
- Keyboard usable, visible focus, readable contrast
- Every screen has loading, empty and error states
