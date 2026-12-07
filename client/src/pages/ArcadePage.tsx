import { useState } from 'react';
import { motion } from 'framer-motion';
import { Gamepad2 } from 'lucide-react';
import { ArcadeContent } from '../components/games/BreakArcadeModal';
import type { GameId } from '../types';

export default function ArcadePage() {
  const [tab, setTab] = useState<GameId | 'hub' | 'leaderboard'>('hub');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="flex items-center gap-2.5">
        <Gamepad2 className="h-6 w-6 text-cyan-400" />
        <div>
          <h1 className="font-display text-2xl font-bold">Break Arcade</h1>
          <p className="text-xs text-slate-400">
            6 scratch-built mini-games + Quiz Blitz. Earn up to 60 bonus XP/day!
          </p>
        </div>
      </div>

      <ArcadeContent activeTab={tab} onSelectTab={setTab} />
    </motion.div>
  );
}
