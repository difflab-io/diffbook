import { describe, expect, it } from 'vitest';
import { preprocessMath } from '../src/preprocess-math.js';

describe('preprocessMath', () => {
  it('converts inline \\( … \\) to $ … $', () => {
    expect(preprocessMath('the value \\(x + 1\\) here')).toBe('the value $x + 1$ here');
  });

  it('converts display \\[ … \\] to $$ … $$', () => {
    expect(preprocessMath('before \\[a = b\\] after')).toBe('before $$a = b$$ after');
  });

  it('preserves braces inside inline math (the acorn-crash case)', () => {
    expect(preprocessMath('\\(\\sqrt{x}\\)')).toBe('$\\sqrt{x}$');
  });

  it('preserves braces inside display math', () => {
    expect(preprocessMath('\\[\\frac{a}{b}\\]')).toBe('$$\\frac{a}{b}$$');
  });

  it('does NOT convert delimiters inside a fenced code block', () => {
    const src = ['```', 'literal \\(x\\) and \\[y\\]', '```'].join('\n');
    expect(preprocessMath(src)).toBe(src);
  });

  it('does NOT convert delimiters inside a tilde fenced block', () => {
    const src = ['~~~', '\\(x\\)', '~~~'].join('\n');
    expect(preprocessMath(src)).toBe(src);
  });

  it('does NOT convert delimiters inside an inline code span', () => {
    expect(preprocessMath('use `\\(x\\)` inline')).toBe('use `\\(x\\)` inline');
  });

  it('converts math outside code but not inside it in the same document', () => {
    const src = ['\\(a\\)', '```', '\\(b\\)', '```', '\\(c\\)'].join('\n');
    const out = ['$a$', '```', '\\(b\\)', '```', '$c$'].join('\n');
    expect(preprocessMath(src)).toBe(out);
  });

  it('leaves source with no backslash delimiters unchanged (fast path)', () => {
    const src = 'plain text with $keep$ untouched and {jsx}';
    expect(preprocessMath(src)).toBe(src);
  });

  it('handles both inline and display in one document', () => {
    expect(preprocessMath('\\(\\alpha\\) then \\[\\beta = \\gamma\\]')).toBe('$\\alpha$ then $$\\beta = \\gamma$$');
  });

  it('converts BOTH of two directly-adjacent inline spans \\(a\\)\\(b\\)', () => {
    expect(preprocessMath('\\(a\\)\\(b\\)')).toBe('$a$$b$');
  });

  it('converts BOTH of two directly-adjacent display spans \\[a\\]\\[b\\]', () => {
    expect(preprocessMath('\\[a\\]\\[b\\]')).toBe('$$a$$$$b$$');
  });

  it('converts adjacent spans with no separator embedded in prose', () => {
    expect(preprocessMath('x\\(a\\)\\(b\\)y')).toBe('x$a$$b$y');
  });

  it('leaves an escaped \\\\( literal (not converted)', () => {
    expect(preprocessMath('an escaped \\\\(x\\\\) stays literal')).toBe('an escaped \\\\(x\\\\) stays literal');
  });

  it('leaves an escaped \\\\[ literal (not converted)', () => {
    expect(preprocessMath('escaped \\\\[y\\\\] stays literal')).toBe('escaped \\\\[y\\\\] stays literal');
  });

  it('does not double-process an inline span nested in a display span', () => {
    // The inner \(y\) stays part of the display body — it is NOT turned into $y$.
    expect(preprocessMath('\\[ x \\(y\\) \\]')).toBe('$$ x \\(y\\) $$');
  });
});
