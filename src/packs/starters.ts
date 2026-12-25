import type { TrackerKind } from '../core/schema';

export interface StarterTrackerTemplate {
  key: string;
  name: string;
  kind: TrackerKind;
  config?: Record<string, unknown>;
}

export interface StarterCategoryTemplate {
  key: string;
  name: string;
  icon: string;
  sort: number;
  trackers: StarterTrackerTemplate[];
}

export const STARTER_CATEGORIES: StarterCategoryTemplate[] = [
  {
    key: 'daily-core',
    name: 'Daily core',
    icon: 'sun',
    sort: 0,
    trackers: [
      { key: 'habits', name: 'Habits', kind: 'check' },
      { key: 'tasks', name: 'Tasks', kind: 'list' },
      { key: 'top-3', name: 'Top 3', kind: 'list' },
      { key: 'wake-time', name: 'Wake time', kind: 'number', config: { unit: 'hr' } },
      { key: 'sleep-time', name: 'Sleep time', kind: 'number', config: { unit: 'hr' } },
      { key: 'routines', name: 'Routines', kind: 'check' },
      { key: 'water', name: 'Water', kind: 'number', config: { unit: 'L' } },
      { key: 'screen-time', name: 'Screen time', kind: 'duration' },
      { key: 'deep-work', name: 'Deep work', kind: 'duration' },
      { key: 'journal', name: 'Journal', kind: 'list' },
      { key: 'mood', name: 'Mood', kind: 'scale' },
      { key: 'energy', name: 'Energy', kind: 'scale' },
      { key: 'day-rating', name: 'Day rating', kind: 'scale' },
      { key: 'distractions', name: 'Distractions', kind: 'number' },
    ],
  },
  {
    key: 'academics',
    name: 'Academics',
    icon: 'graduation-cap',
    sort: 1,
    trackers: [
      { key: 'attendance', name: 'Attendance', kind: 'list', config: { statuses: ['present', 'absent', 'cancelled'] } },
      { key: 'study-hours', name: 'Study hours', kind: 'duration' },
      { key: 'syllabus', name: 'Syllabus', kind: 'progress' },
      { key: 'assignments', name: 'Assignments', kind: 'list' },
      { key: 'lab-records', name: 'Lab records', kind: 'list' },
      { key: 'exams', name: 'Exams', kind: 'date' },
      { key: 'revision', name: 'Revision', kind: 'date' },
      { key: 'marks', name: 'Marks', kind: 'number' },
      { key: 'cgpa', name: 'CGPA', kind: 'number' },
      { key: 'timetable', name: 'Timetable', kind: 'list' },
      { key: 'doubts-and-weak-topics', name: 'Doubts and weak topics', kind: 'list' },
      { key: 'notes-links', name: 'Notes links', kind: 'list' },
      { key: 'projects', name: 'Projects', kind: 'list' },
      { key: 'previous-papers', name: 'Previous papers', kind: 'list' },
    ],
  },
  {
    key: 'money',
    name: 'Money',
    icon: 'indian-rupee',
    sort: 2,
    trackers: [
      { key: 'expenses', name: 'Expenses', kind: 'money', config: { direction: 'out' } },
      { key: 'income', name: 'Income', kind: 'money', config: { direction: 'in' } },
      { key: 'freelance-payments', name: 'Freelance payments', kind: 'money', config: { direction: 'in' } },
      { key: 'savings-goal', name: 'Savings goal', kind: 'progress' },
      { key: 'wishlist-fund', name: 'Wishlist fund', kind: 'progress' },
      { key: 'subscriptions-and-bills', name: 'Subscriptions and bills', kind: 'date' },
      { key: 'lent-and-borrowed', name: 'Lent and borrowed', kind: 'list' },
    ],
  },
  {
    key: 'goals-and-review',
    name: 'Goals and review',
    icon: 'target',
    sort: 3,
    trackers: [
      { key: 'milestones', name: 'Milestones', kind: 'list' },
      { key: 'vision', name: 'Vision', kind: 'list' },
      { key: 'reviews', name: 'Reviews', kind: 'list' },
      { key: 'wins-and-blockers', name: 'Wins and blockers', kind: 'list' },
    ],
  },
  {
    key: 'skills-and-career',
    name: 'Skills and career',
    icon: 'briefcase',
    sort: 4,
    trackers: [
      { key: 'dsa-problems', name: 'DSA problems', kind: 'list' },
      { key: 'courses', name: 'Courses', kind: 'progress' },
      { key: 'projects', name: 'Projects', kind: 'list' },
      { key: 'github-activity', name: 'GitHub activity', kind: 'number' },
      { key: 'applications', name: 'Applications', kind: 'list' },
      { key: 'interviews', name: 'Interviews', kind: 'list' },
      { key: 'mock-tests', name: 'Mock tests', kind: 'number' },
      { key: 'communication-practice', name: 'Communication practice', kind: 'duration' },
      { key: 'certificates-resumes-hackathons', name: 'Certificates, resumes, hackathons', kind: 'list' },
      { key: 'networking', name: 'Networking', kind: 'list' },
    ],
  },
  {
    key: 'watch-listen-read',
    name: 'Watch, listen, read',
    icon: 'book-open',
    sort: 5,
    trackers: [
      { key: 'youtube-playlists', name: 'YouTube playlists', kind: 'progress' },
      { key: 'watch-later', name: 'Watch later', kind: 'list' },
      { key: 'podcasts', name: 'Podcasts', kind: 'list' },
      { key: 'books', name: 'Books', kind: 'progress' },
      { key: 'articles', name: 'Articles', kind: 'list' },
      { key: 'movies-series-anime-docs', name: 'Movies, series, anime, documentaries', kind: 'list' },
    ],
  },
  {
    key: 'fitness-and-food',
    name: 'Fitness and food',
    icon: 'dumbbell',
    sort: 6,
    trackers: [
      { key: 'gym-attendance', name: 'Gym attendance', kind: 'check' },
      { key: 'workout-split', name: 'Workout split', kind: 'list' },
      { key: 'sets', name: 'Sets', kind: 'sets' },
      { key: 'meals', name: 'Meals', kind: 'list' },
      { key: 'protein', name: 'Protein', kind: 'number', config: { unit: 'g' } },
      { key: 'body-weight', name: 'Body weight', kind: 'number', config: { unit: 'kg' } },
      { key: 'measurements', name: 'Measurements', kind: 'number', config: { unit: 'cm' } },
      { key: 'steps', name: 'Steps', kind: 'number' },
      { key: 'cardio', name: 'Cardio', kind: 'duration' },
      { key: 'supplements', name: 'Supplements', kind: 'check' },
      { key: 'progress-photos', name: 'Progress photos', kind: 'list' },
    ],
  },
  {
    key: 'explore-and-interests',
    name: 'Explore and interests',
    icon: 'compass',
    sort: 7,
    trackers: [
      { key: 'inbox', name: 'Inbox', kind: 'list' },
      { key: 'concepts-and-questions', name: 'Concepts and questions', kind: 'list' },
      { key: 'ideas', name: 'Ideas', kind: 'list' },
      { key: 'interests-and-tools', name: 'Interests and tools', kind: 'list' },
      { key: 'places', name: 'Places', kind: 'list' },
    ],
  },
  {
    key: 'fashion-and-grooming',
    name: 'Fashion and grooming',
    icon: 'sparkles',
    sort: 8,
    trackers: [
      { key: 'skincare', name: 'Skincare', kind: 'check' },
      { key: 'hygiene', name: 'Hygiene', kind: 'check' },
      { key: 'haircut-beard-laundry-restock', name: 'Haircut, beard, laundry, restock', kind: 'date' },
      { key: 'wardrobe', name: 'Wardrobe', kind: 'list' },
      { key: 'outfits', name: 'Outfits', kind: 'list' },
      { key: 'fragrance', name: 'Fragrance', kind: 'list' },
      { key: 'wishlist-and-inspiration', name: 'Wishlist and inspiration', kind: 'list' },
    ],
  },
  {
    key: 'work-and-startup',
    name: 'Work and startup',
    icon: 'rocket',
    sort: 9,
    trackers: [
      { key: 'nexora-milestones', name: 'NEXORA milestones', kind: 'list' },
      { key: 'client-projects', name: 'Client projects', kind: 'list' },
      { key: 'tasks', name: 'Tasks', kind: 'list' },
      { key: 'deadlines', name: 'Deadlines', kind: 'date' },
      { key: 'hours', name: 'Hours', kind: 'duration' },
      { key: 'invoices', name: 'Invoices', kind: 'money' },
      { key: 'leads', name: 'Leads', kind: 'list' },
      { key: 'feedback-and-meeting-notes', name: 'Feedback and meeting notes', kind: 'list' },
      { key: 'content-posts', name: 'Content posts', kind: 'list' },
    ],
  },
  {
    key: 'people-and-life',
    name: 'People and life',
    icon: 'users',
    sort: 10,
    trackers: [
      { key: 'birthdays-and-events', name: 'Birthdays and events', kind: 'date' },
      { key: 'follow-ups-and-calls', name: 'Follow-ups and calls', kind: 'date' },
      { key: 'document-renewals', name: 'Document renewals', kind: 'date' },
      { key: 'health-checkups', name: 'Health checkups', kind: 'date' },
      { key: 'travel-gifts-memories', name: 'Travel, gifts, memories', kind: 'list' },
    ],
  },
  {
    key: 'hobbies-and-extras',
    name: 'Hobbies and extras',
    icon: 'music',
    sort: 11,
    trackers: [
      { key: 'music-and-games', name: 'Music and games', kind: 'duration' },
      { key: 'instrument-art-sports', name: 'Instrument, art, sports', kind: 'duration' },
      { key: 'chores', name: 'Chores', kind: 'check' },
      { key: 'shopping', name: 'Shopping', kind: 'list' },
      { key: 'bucket-list', name: 'Bucket list', kind: 'list' },
    ],
  },
];
