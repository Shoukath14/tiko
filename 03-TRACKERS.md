# Tracker Types and Starter Templates

## Types
| Kind | Entry data | Chart |
|---|---|---|
| check | `done` | Heatmap, streak |
| number | `value`, `unit` | Line with 7-day average, or bars |
| scale | `value` 1–5 | Dot trend |
| duration | `minutes` (typed or timer) | Bars per day, weekly total |
| money | `amount_paise`, `direction`, `category`, `method` | Bars, donut by category |
| progress | `current`, `total` or topic status | Progress bar, burn-up |
| sets | `exercise`, `sets[{reps, weight}]` | Weight and volume lines, records |
| date | `due_date`, `repeat`, `done` | Countdown, timeline |
| list | `title`, `status`, `note`, extra fields | List or board, counts |

Custom fields are allowed on all 9 tracker kinds. Their values are stored in `entry.data.custom` keyed by field ID (so renaming a field is safe and never clashes with built-in keys). Image fields hold one photo each in v1.

## Starter trackers
Format: name (kind). All are editable and can be hidden.

- **Daily core:** Habits (check), Tasks (list), Top 3 (list), Wake time (number), Sleep time (number), Routines (check), Water (number), Screen time (duration), Deep work (duration), Journal (list), Mood (scale), Energy (scale), Day rating (scale), Distractions (number)
- **Academics:** Attendance (list: present, absent, cancelled), Study hours (duration), Syllabus (progress), Assignments (list), Lab records (list), Exams (date), Revision (date), Marks (number), CGPA (number), Timetable (list by weekday), Doubts and weak topics (list), Notes links (list), Projects (list), Previous papers (list)
- **Money:** Expenses (money), Income (money), Freelance payments (money), Savings goal (progress), Wishlist fund (progress), Subscriptions and bills (date), Lent and borrowed (list)
- **Goals and review:** Milestones (list), Vision (list), Reviews (list), Wins and blockers (list)
- **Skills and career:** DSA problems (list: topic, difficulty, link), Courses (progress), Projects (list), GitHub activity (number), Applications (list: stage), Interviews (list), Mock tests (number), Communication practice (duration), Certificates, resumes, hackathons (list), Networking (list)
- **Watch, listen, read:** YouTube playlists (progress), Watch later (list), Podcasts (list), Books (progress), Articles (list), Movies, series, anime, documentaries (list: type, status, rating)
- **Fitness and food:** Gym attendance (check), Workout split (list by weekday), Sets (sets), Meals (list), Protein (number), Body weight (number), Measurements (number), Steps (number), Cardio (duration), Supplements (check), Progress photos (list)
- **Explore and interests:** Inbox (list), Concepts and questions (list), Ideas (list), Interests and tools (list), Places (list)
- **Fashion and grooming:** Skincare (check), Hygiene (check), Haircut, beard, laundry, restock (date), Wardrobe (list with photo), Outfits (list with photo), Fragrance (list), Wishlist and inspiration (list)
- **Work and startup:** NEXORA milestones (list), Client projects (list), Tasks (list), Deadlines (date), Hours (duration), Invoices (money), Leads (list), Feedback and meeting notes (list), Content posts (list)
- **People and life:** Birthdays and events (date), Follow-ups and calls (date), Document renewals (date), Health checkups (date), Travel, gifts, memories (list)
- **Hobbies and extras:** Music and games (duration), Instrument, art, sports (duration), Chores (check), Shopping (list), Bucket list (list)

Personal templates such as "NEXORA milestones" should be easy to rename or remove before an open-source release.
