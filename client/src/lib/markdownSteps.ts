/**
 * Splits answerMarkdown into readable study chunks at `##` headings,
 * bold section starters (`**Heading**`), or blank-line block boundaries,
 * while keeping fenced code blocks and markdown tables intact and never altering text.
 */
export function splitMarkdownIntoSteps(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: string[] = [];
  let current: string[] = [];
  let inFence = false;

  const flush = () => {
    const joined = current.join('\n').trim();
    if (joined) blocks.push(joined);
    current = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      inFence = !inFence;
      current.push(line);
      continue;
    }

    if (inFence) {
      current.push(line);
      continue;
    }

    if (trimmed === '') {
      flush();
      continue;
    }

    // Start a new chunk on markdown headings or bold section headers
    const isHeading = /^#{1,4}\s+/.test(trimmed);
    const isBoldSection = /^\*\*[^*]+\*\*/.test(trimmed);
    if ((isHeading || isBoldSection) && current.length > 0) {
      flush();
    }

    current.push(line);
  }
  flush();

  // Merge tiny heading-only chunks with their immediate body block so every step feels substantive
  const merged: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    const isStandaloneShortHeader =
      blk.length < 70 && !blk.includes('\n') && (/^#{1,4}\s+/.test(blk) || /^\*\*[^*]+\*\*\.?$/.test(blk));

    if (isStandaloneShortHeader && i + 1 < blocks.length) {
      merged.push(`${blk}\n\n${blocks[i + 1]}`);
      i += 1;
    } else {
      merged.push(blk);
    }
  }

  return merged.length > 0 ? merged : [markdown];
}
