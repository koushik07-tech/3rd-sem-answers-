export interface SampleCase {
  label: string;
  input: string;
  expectedOutput: string;
}

/**
 * Extracts static sample inputs & expected outputs from the question text
 * (and Dry run / Sample output sections if needed) without modifying source content.
 */
export function extractSampleCases(questionText: string, answerMarkdown = ''): SampleCase[] {
  const cases: SampleCase[] = [];

  // Pattern 1: Example: `input` → `output` (supports multiple semicolon/comma separated pairs)
  const exampleMatch = questionText.match(/Examples?:\s*(.+)$/i);
  if (exampleMatch) {
    const segment = exampleMatch[1].replace(/\.$/, '').trim();
    const parts = segment.split(/\s*;\s*|\s*,\s*(?=`)/);

    parts.forEach((part, idx) => {
      const arrowSplit = part.split(/\s*→\s*/);
      if (arrowSplit.length === 2) {
        const clean = (s: string) => s.trim().replace(/^`|`$/g, '');
        cases.push({
          label: `Sample ${idx + 1}`,
          input: clean(arrowSplit[0]),
          expectedOutput: clean(arrowSplit[1]),
        });
      }
    });
  }

  // Fallback for Node.js fs coding question (`node-06`) or questions with Sample output block
  if (cases.length === 0) {
    const sampleOutMatch = answerMarkdown.match(/\*\*Sample output\*\*\s*```[^\n]*\n([\s\S]*?)```/i);
    if (sampleOutMatch) {
      cases.push({
        label: 'Expected Console Output',
        input: 'file1.txt & file2.txt in workspace root',
        expectedOutput: sampleOutMatch[1].trim(),
      });
    }
  }

  return cases;
}
