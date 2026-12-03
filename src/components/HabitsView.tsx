import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  DopamineHabit,
  HabitAnchor,
  HabitCompletionTier,
} from '../types/override';
import {
  computeHabitSummary,
  FLOOR_XP,
  FULL_XP,
  getHabitStreak,
  HABIT_ANCHORS,
} from '../engine/habits';

interface HabitsViewProps {
  habits: DopamineHabit[];
  onSetHabitCompletion: (
    habitId: string,
    tier: HabitCompletionTier | null
  ) => void;
  onAddHabit: (habit: {
    title: string;
    anchor: HabitAnchor;
    floorDescription: string;
    fullDescription: string;
  }) => void;
  onUpdateHabit: (
    habitId: string,
    updates: {
      title: string;
      anchor: HabitAnchor;
      floorDescription: string;
      fullDescription: string;
    }
  ) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsView({
  habits,
  onSetHabitCompletion,
  onAddHabit,
  onUpdateHabit,
  onDeleteHabit,
}: HabitsViewProps) {
  const [anchorFilter, setAnchorFilter] = useState<HabitAnchor | 'All'>('All');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [anchor, setAnchor] = useState<HabitAnchor>('Morning Boot-Up');
  const [floorDesc, setFloorDesc] = useState('');
  const [fullDesc, setFullDesc] = useState('');

  const summary = computeHabitSummary(habits);
  const filteredHabits =
    anchorFilter === 'All'
      ? habits
      : habits.filter((h) => h.anchor === anchorFilter);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAnchor('Morning Boot-Up');
    setFloorDesc('');
    setFullDesc('');
  };

  const startEdit = (habit: DopamineHabit) => {
    setEditingId(habit.id);
    setTitle(habit.title);
    setAnchor(habit.anchor);
    setFloorDesc(habit.floorDescription);
    setFullDesc(habit.fullDescription);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !floorDesc.trim() || !fullDesc.trim()) return;
    if (editingId) {
      onUpdateHabit(editingId, {
        title: title.trim(),
        anchor,
        floorDescription: floorDesc.trim(),
        fullDescription: fullDesc.trim(),
      });
    } else {
      onAddHabit({
        title: title.trim(),
        anchor,
        floorDescription: floorDesc.trim(),
        fullDescription: fullDesc.trim(),
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-8">
      {/* Dopamine Rebuilder KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Daily Dopamine Score</div>
          <div className="mt-2 font-mono text-2xl font-bold text-blue-400 tabular-nums">
            {summary.dailyXp} / {summary.maxDailyXp} XP
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            Floor = +{FLOOR_XP} XP · Full = +{FULL_XP} XP
          </div>
        </div>

        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Daily Habit Streak</div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {summary.dailyStreak} {summary.dailyStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            Floor or Full keeps streak alive
          </div>
        </div>

        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Completed Today</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-50 tabular-nums">
            {summary.totalCompletedToday} / {summary.totalHabits}
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            {summary.floorCompletedToday} floor · {summary.fullCompletedToday} full
          </div>
        </div>

        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Lifetime Dopamine XP</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-50 tabular-nums">
            {summary.lifetimeXp} XP
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            Rebuilding tonic baseline
          </div>
        </div>
      </div>

      {/* WFH Anchor Filter & Two-Tier Habit List */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Two-Tier Zero-Dread Habits
            </h2>
            <p className="text-xs text-slate-400">
              Hit Floor Mode on low-energy detox days to protect momentum, or upgrade to Full Mode for bonus XP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
            {(['All', ...HABIT_ANCHORS] as const).map((tab) => {
              const active = anchorFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAnchorFilter(tab)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab === 'All' ? 'All Anchors' : tab}
                </button>
              );
            })}
          </div>
        </div>

        {filteredHabits.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No habits assigned to this anchor yet. Add one below.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredHabits.map((habit) => {
              const todayTier = habit.completions[summary.todayKey];
              const streak = getHabitStreak(habit);

              return (
                <div key={habit.id} className="p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {habit.anchor} · Streak: {streak}d
                        {todayTier && (
                          <span className="text-emerald-400">
                            {' '}
                            · +{todayTier === 'full' ? FULL_XP : FLOOR_XP} XP today
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
                        {habit.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(habit)}
                        aria-label={`Edit ${habit.title}`}
                        className="p-2 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        aria-label={`Delete ${habit.title}`}
                        className="p-2 text-slate-500 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Two-Tier Action Buttons */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onSetHabitCompletion(
                          habit.id,
                          todayTier === 'floor' ? null : 'floor'
                        )
                      }
                      className={`text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        todayTier === 'floor'
                          ? 'bg-emerald-950/40 border-emerald-700/70 text-emerald-100'
                          : todayTier === 'full'
                          ? 'bg-[#0E1420] border-slate-800 text-slate-400'
                          : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-400">
                          Floor Mode (2-Min Minimum) · +{FLOOR_XP} XP
                        </div>
                        <div className="mt-0.5 text-sm font-medium truncate">
                          {habit.floorDescription}
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                          todayTier === 'floor'
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'border-slate-700 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSetHabitCompletion(
                          habit.id,
                          todayTier === 'full' ? null : 'full'
                        )
                      }
                      className={`text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        todayTier === 'full'
                          ? 'bg-blue-950/40 border-blue-600/80 text-blue-50'
                          : 'bg-[#0B0F17] border-slate-800 hover:border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-blue-400">
                          Full Mode (Target Goal) · +{FULL_XP} XP
                        </div>
                        <div className="mt-0.5 text-sm font-medium truncate">
                          {habit.fullDescription}
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                          todayTier === 'full'
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'border-slate-700 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Habit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-slate-50">
            {editingId ? 'Edit Habit Stack' : 'Add Zero-Dread Habit'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="habit-title"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Habit Name
            </label>
            <input
              id="habit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cold Shower Reset"
              className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="habit-anchor"
              className="block text-xs text-slate-400 mb-1.5"
            >
              WFH Timing Anchor
            </label>
            <select
              id="habit-anchor"
              value={anchor}
              onChange={(e) => setAnchor(e.target.value as HabitAnchor)}
              className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {HABIT_ANCHORS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="habit-floor"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Floor Mode (2-Min Minimum / Anti-Drag)
            </label>
            <input
              id="habit-floor"
              type="text"
              required
              value={floorDesc}
              onChange={(e) => setFloorDesc(e.target.value)}
              placeholder="e.g. 20s cold water on face & wrists"
              className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="habit-full"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Full Mode (Target Goal)
            </label>
            <input
              id="habit-full"
              type="text"
              required
              value={fullDesc}
              onChange={(e) => setFullDesc(e.target.value)}
              placeholder="e.g. 3-min cold exposure + breathwork"
              className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {editingId ? 'Save Habit Changes' : 'Add Habit'}
        </button>
      </form>
    </div>
  );
}
