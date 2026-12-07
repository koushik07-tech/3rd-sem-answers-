import { Suspense, lazy, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { ToastContainer } from '../common/ToastContainer';

const HeroPlanet = lazy(() => import('../three/HeroPlanet'));

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b1020] px-4 py-10 text-slate-100">
      {/* 3D animated background */}
      <div className="pointer-events-none fixed inset-0 opacity-60">
        <Suspense fallback={null}>
          <HeroPlanet />
        </Suspense>
      </div>
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0b1020]/55 via-[#0b1020]/75 to-[#0b1020]/95" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-md rounded-2xl border border-violet-500/35 bg-[#111830]/80 p-6 shadow-glow backdrop-blur-xl sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-glow">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
              StudyQuest · Sem 3
            </p>
            <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
          </div>
        </div>
        <p className="mb-5 text-sm text-slate-300">{subtitle}</p>

        {children}
      </motion.div>

      <ToastContainer />
    </div>
  );
}
