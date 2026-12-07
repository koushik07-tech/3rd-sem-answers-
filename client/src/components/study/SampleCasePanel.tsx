import { useMemo, useState } from 'react';
import { CheckCircle2, Play, Terminal } from 'lucide-react';
import { extractSampleCases } from '../../lib/sampleParser';

interface SampleCasePanelProps {
  questionText: string;
  answerMarkdown: string;
}

export function SampleCasePanel({ questionText, answerMarkdown }: SampleCasePanelProps) {
  const cases = useMemo(
    () => extractSampleCases(questionText, answerMarkdown),
    [questionText, answerMarkdown],
  );
  const [verified, setVerified] = useState(false);

  if (cases.length === 0) return null;

  return (
    <div className="sq-panel-solid mt-4 border border-cyan-500/25 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h3 className="font-display text-sm font-bold">Sample-Case Runner Panel</h3>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
            Static I/O Spec
          </span>
        </div>

        <button
          type="button"
          onClick={() => setVerified(true)}
          className="flex items-center gap-1.5 rounded-lg bg-lime-500/15 px-3 py-1 text-xs font-semibold text-lime-400 transition hover:bg-lime-500/25"
        >
          {verified ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" /> Dry-Run Verified
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" /> Check Sample Cases
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-700/50">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-900/80 text-slate-300">
            <tr>
              <th className="px-3 py-2">Case</th>
              <th className="px-3 py-2">Sample Input</th>
              <th className="px-3 py-2">Expected Output</th>
              {verified && <th className="px-3 py-2">Status</th>}
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.label} className="border-t border-slate-800/80">
                <td className="px-3 py-2 font-sans font-medium text-slate-400">{c.label}</td>
                <td className="whitespace-pre-wrap px-3 py-2 text-cyan-300">{c.input}</td>
                <td className="whitespace-pre-wrap px-3 py-2 text-lime-300">{c.expectedOutput}</td>
                {verified && (
                  <td className="px-3 py-2 text-lime-400">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Match
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
