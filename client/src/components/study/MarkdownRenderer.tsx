import { isValidElement, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  defaultCodeLanguage?: string | null;
  highlightSyllabusWarning?: boolean;
  fontSize?: 'sm' | 'md' | 'lg';
}

function extractPlainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

function CodeBlockWithHeader({
  language,
  rawCode,
  children,
}: {
  language: string;
  rawCode: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const lines = rawCode.replace(/\n$/, '').split('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawCode.replace(/\n$/, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="sq-code-block my-4 overflow-hidden rounded-xl border border-slate-700/60 bg-[#080d1a] text-slate-100 shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-700/60 bg-slate-900/90 px-3.5 py-2 text-xs">
        <span className="font-mono font-semibold uppercase tracking-wider text-cyan-300">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-mono text-[11px] text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-300"
          aria-label="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-lime-400" />
              <span className="text-lime-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="flex overflow-x-auto py-3 font-mono text-xs leading-6 sm:text-[13px]">
        <div
          aria-hidden="true"
          className="select-none border-r border-slate-800 px-3 text-right text-slate-500"
        >
          {lines.map((_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
        <pre className="m-0 flex-1 overflow-x-visible bg-transparent px-4 py-0">
          <code className={`hljs language-${language}`}>{children}</code>
        </pre>
      </div>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  defaultCodeLanguage = null,
  highlightSyllabusWarning = false,
  fontSize = 'md',
}: MarkdownRendererProps) {
  const sizeClass =
    fontSize === 'sm' ? 'text-sm leading-6' : fontSize === 'lg' ? 'text-lg leading-8' : 'text-[15px] leading-7';

  return (
    <div className={`sq-markdown space-y-3 break-words ${sizeClass}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          p({ children }) {
            const text = extractPlainText(children);
            const hasWarning = highlightSyllabusWarning && text.includes('⚠️');
            return (
              <p
                className={
                  hasWarning
                    ? 'rounded-r-xl border-l-4 border-amber-400 bg-amber-500/15 px-3.5 py-2.5 text-amber-100 dark:text-amber-200'
                    : 'text-slate-700 dark:text-slate-200'
                }
              >
                {children}
              </p>
            );
          },
          li({ children }) {
            const text = extractPlainText(children);
            const hasWarning = highlightSyllabusWarning && text.includes('⚠️');
            return (
              <li
                className={
                  hasWarning
                    ? 'rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-amber-200'
                    : 'text-slate-700 dark:text-slate-200'
                }
              >
                {children}
              </li>
            );
          },
          ul({ children }) {
            return <ul className="list-disc space-y-1.5 pl-5">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="list-decimal space-y-1.5 pl-5">{children}</ol>;
          },
          h2({ children }) {
            return (
              <h2 className="mt-4 font-display text-lg font-bold text-violet-500 dark:text-cyan-300">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            return (
              <h3 className="mt-3 font-display text-base font-semibold text-violet-400">
                {children}
              </h3>
            );
          },
          strong({ children }) {
            return (
              <strong className="font-semibold text-slate-900 dark:text-white">
                {children}
              </strong>
            );
          },
          table({ children }) {
            return (
              <div className="my-4 w-full overflow-x-auto rounded-xl border border-slate-400/25 dark:border-slate-700/70">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }) {
            return (
              <thead className="bg-slate-200/70 font-semibold dark:bg-slate-800/90">
                {children}
              </thead>
            );
          },
          th({ children }) {
            return (
              <th className="border-b border-slate-400/25 px-3 py-2 text-slate-900 dark:border-slate-700 dark:text-cyan-300">
                {children}
              </th>
            );
          },
          td({ children }) {
            return (
              <td className="border-t border-slate-400/20 px-3 py-2 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                {children}
              </td>
            );
          },
          pre({ children }) {
            // Unwrap pre when CodeBlockWithHeader already provides the pre wrapper
            return <>{children}</>;
          },
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const rawText = extractPlainText(children);
            const isBlock = Boolean(match) || rawText.includes('\n');

            if (!isBlock) {
              return (
                <code
                  className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono text-[0.86em] text-violet-700 dark:bg-slate-800 dark:text-cyan-300"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            const lang = match?.[1] ?? defaultCodeLanguage ?? 'text';
            return (
              <CodeBlockWithHeader language={lang} rawCode={rawText}>
                {children}
              </CodeBlockWithHeader>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
