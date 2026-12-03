import {
  DopamineHabit,
  HabitAnchor,
  HabitCompletionTier,
} from '../types/override';

export const HABIT_ANCHORS: HabitAnchor[] = [
  'Morning Boot-Up',
  'Midday Lunch Break',
  'Afternoon Boredom Slump',
  'End of Workday',
];

export const FLOOR_XP = 15;
export const FULL_XP = 35;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return getLocalDateKey(dt);
}

export function createStarterHabits(
  now: Date = new Date(),
  seedSampleStreak: boolean = false
): DopamineHabit[] {
  const iso = now.toISOString();
  const yesterdayKey = getLocalDateKey(new Date(now.getTime() - 86_400_000));
  const twoDaysAgoKey = getLocalDateKey(
    new Date(now.getTime() - 2 * 86_400_000)
  );

  return [
    {
      id: 'habit-sunlight-walk',
      title: 'Morning Sunlight & Walk',
      anchor: 'Morning Boot-Up',
      floorDescription: '3 mins outside',
      fullDescription: '20-min walk',
      completions: seedSampleStreak
        ? { [twoDaysAgoKey]: 'full', [yesterdayKey]: 'floor' }
        : {},
      createdAt: iso,
    },
    {
      id: 'habit-desk-mobility',
      title: 'Desk Mobility / Strength',
      anchor: 'Afternoon Boredom Slump',
      floorDescription: '10 squats or pushups',
      fullDescription: '30-min lifting/workout',
      completions: seedSampleStreak ? { [yesterdayKey]: 'full' } : {},
      createdAt: iso,
    },
    {
      id: 'habit-hydration-flush',
      title: 'Hydration Flush (Detox)',
      anchor: 'Midday Lunch Break',
      floorDescription: '1 full glass after waking',
      fullDescription: '2.5L across the day',
      completions: seedSampleStreak
        ? { [twoDaysAgoKey]: 'floor', [yesterdayKey]: 'full' }
        : {},
      createdAt: iso,
    },
    {
      id: 'habit-evening-shutdown',
      title: 'Evening Screen Shutdown',
      anchor: 'End of Workday',
      floorDescription: 'Step away from laptop 30 mins before bed',
      fullDescription: 'Full wind-down routine',
      completions: seedSampleStreak ? { [yesterdayKey]: 'floor' } : {},
      createdAt: iso,
    },
  ];
}

export function getTierXp(tier?: HabitCompletionTier): number {
  if (tier === 'full') return FULL_XP;
  if (tier === 'floor') return FLOOR_XP;
  return 0;
}

export function getHabitStreak(
  habit: DopamineHabit,
  referenceDate: Date = new Date()
): number {
  const todayKey = getLocalDateKey(referenceDate);
  const yesterdayKey = shiftDateKey(todayKey, -1);

  let cursor = habit.completions[todayKey]
    ? todayKey
    : habit.completions[yesterdayKey]
    ? yesterdayKey
    : null;

  if (!cursor) return 0;

  let streak = 0;
  while (cursor && habit.completions[cursor]) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export interface HabitDashboardSummary {
  todayKey: string;
  dailyXp: number;
  maxDailyXp: number;
  lifetimeXp: number;
  dailyStreak: number;
  floorCompletedToday: number;
  fullCompletedToday: number;
  totalCompletedToday: number;
  totalHabits: number;
}

export function computeHabitSummary(
  habits: DopamineHabit[],
  referenceDate: Date = new Date()
): HabitDashboardSummary {
  const todayKey = getLocalDateKey(referenceDate);
  const yesterdayKey = shiftDateKey(todayKey, -1);

  let dailyXp = 0;
  let lifetimeXp = 0;
  let floorCompletedToday = 0;
  let fullCompletedToday = 0;

  const activeDaysSet = new Set<string>();

  for (const habit of habits) {
    const todayTier = habit.completions[todayKey];
    if (todayTier === 'floor') {
      floorCompletedToday += 1;
      dailyXp += FLOOR_XP;
    } else if (todayTier === 'full') {
      fullCompletedToday += 1;
      dailyXp += FULL_XP;
    }

    for (const [dateKey, tier] of Object.entries(habit.completions)) {
      lifetimeXp += getTierXp(tier);
      activeDaysSet.add(dateKey);
    }
  }

  let cursor: string | null = activeDaysSet.has(todayKey)
    ? todayKey
    : activeDaysSet.has(yesterdayKey)
    ? yesterdayKey
    : null;

  let dailyStreak = 0;
  while (cursor && activeDaysSet.has(cursor)) {
    dailyStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return {
    todayKey,
    dailyXp,
    maxDailyXp: habits.length * FULL_XP,
    lifetimeXp,
    dailyStreak,
    floorCompletedToday,
    fullCompletedToday,
    totalCompletedToday: floorCompletedToday + fullCompletedToday,
    totalHabits: habits.length,
  };
}
