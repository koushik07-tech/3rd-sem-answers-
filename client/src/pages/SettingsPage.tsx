import { motion } from 'framer-motion';
import { Code2, Clock, Moon, Settings, Sparkles, Sun, Type, Volume2 } from 'lucide-react';
import { useStudyStore } from '../store/useStudyStore';

export default function SettingsPage() {
  const settings = useStudyStore((s) => s.settings);
  const updateSettings = useStudyStore((s) => s.updateSettings);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-2xl space-y-6"
    >
      <div className="flex items-center gap-2.5">
        <Settings className="h-6 w-6 text-violet-400" />
        <div>
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <p className="text-xs text-slate-400">
            Customize theme, accessibility, timers, and code contrast.
          </p>
        </div>
      </div>

      <div className="sq-panel divide-y divide-slate-500/20">
        {/* Theme */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="h-5 w-5 text-cyan-400" />
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-semibold">Theme</p>
              <p className="text-xs text-slate-400">Dark Neon default or crisp Light mode</p>
            </div>
          </div>
          <div className="flex gap-1.5 rounded-xl bg-slate-500/15 p-1">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => updateSettings({ theme: t })}
                className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                  settings.theme === t ? 'bg-violet-600 text-white' : 'text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Reduce motion */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-violet-400" />
            <div>
              <p className="text-sm font-semibold">Reduce Motion</p>
              <p className="text-xs text-slate-400">
                Disables 3D tilt/canvases and uses calm 2D fallbacks
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
            aria-label="Reduce Motion"
            className="h-5 w-5 accent-violet-600"
          />
        </div>

        {/* Sound */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-lime-400" />
            <div>
              <p className="text-sm font-semibold">Sound Effects</p>
              <p className="text-xs text-slate-400">Audio cues for timers, XP, and Break Arcade</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
            aria-label="Sound Effects"
            className="h-5 w-5 accent-violet-600"
          />
        </div>

        {/* Font size */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <Type className="h-5 w-5 text-cyan-400" />
            <div>
              <p className="text-sm font-semibold">Answer Reading Size</p>
              <p className="text-xs text-slate-400">Adjust markdown &amp; formula text scale</p>
            </div>
          </div>
          <div className="flex gap-1.5 rounded-xl bg-slate-500/15 p-1">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updateSettings({ fontSize: sz })}
                className={`rounded-lg px-3 py-1 font-mono text-xs font-semibold uppercase ${
                  settings.fontSize === sz ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Break interval */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-sm font-semibold">Focus Break Interval</p>
              <p className="text-xs text-slate-400">Pomodoro cycle duration before Break Arcade</p>
            </div>
          </div>
          <select
            value={settings.breakIntervalMinutes}
            onChange={(e) => updateSettings({ breakIntervalMinutes: Number(e.target.value) })}
            aria-label="Focus Break Interval"
            className="rounded-xl border border-slate-500/30 bg-slate-100/80 px-3 py-1.5 font-mono text-xs dark:bg-slate-900"
          >
            {[15, 25, 35, 45].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </div>

        {/* High contrast code */}
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <Code2 className="h-5 w-5 text-lime-400" />
            <div>
              <p className="text-sm font-semibold">High-Contrast Code Theme</p>
              <p className="text-xs text-slate-400">Pure black background with vivid syntax tokens</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.highContrastCode}
            onChange={(e) => updateSettings({ highContrastCode: e.target.checked })}
            aria-label="High-Contrast Code Theme"
            className="h-5 w-5 accent-violet-600"
          />
        </div>
      </div>
    </motion.div>
  );
}
