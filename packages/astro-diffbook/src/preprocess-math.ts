/**
 * Preprocess raw Markdown/MDX source so LaTeX math written with the backslash
 * delimiters `\( … \)` (inline) and `\[ … \]` (display) becomes the `$ … $` /
 * `$$ … $$` that stock `remark-math` understands.
 *
 * ## Why preprocess the RAW source (not a remark plugin)
 *
 * MDX tokenizes a `{` as a JavaScript expression at PARSE time. Math like
 * `\sqrt{x}` therefore hands `{x}` to acorn and 500s with
 * "Could not parse expression with acorn" — long before any remark transform
 * runs. Converting the delimiters in the raw string, BEFORE `@astrojs/mdx`
 * parses it, means the braces live inside a `$…$` span that remark-math claims
 * as math (never JS). This module is invoked from a Vite `transform` hook with
 * `enforce:'pre'` (see vite-plugin.ts) so it runs ahead of the MDX plugin.
 *
 * ## Never touch code
 *
 * Fenced code blocks (``` / ~~~) and inline code spans (`…`) are masked to
 * opaque placeholders before conversion and restored afterwards, so a fence or
 * span containing `\(x\)` renders literally.
 */

/** A run of placeholders substituted for masked code, restored after conversion. */
interface Mask {
  readonly token: string;
  readonly value: string;
}

const PLACEHOLDER_PREFIX = ' diffbook-math-mask-';
const PLACEHOLDER_SUFFIX = ' ';

/**
 * Replace every fenced code block and inline code span with a unique placeholder
 * token, returning the masked text plus the list of masks (in insertion order).
 */
function maskCode(input: string): { masked: string; masks: Mask[] } {
  const masks: Mask[] = [];
  let out = '';
  let i = 0;
  const n = input.length;

  const push = (value: string): string => {
    const token = `${PLACEHOLDER_PREFIX}${masks.length}${PLACEHOLDER_SUFFIX}`;
    masks.push({ token, value });
    return token;
  };

  const atLineStart = (idx: number): boolean => {
    let j = idx - 1;
    while (j >= 0 && (input[j] === ' ' || input[j] === '\t')) j--;
    return j < 0 || input[j] === '\n';
  };

  while (i < n) {
    const ch = input[i];

    // Fenced code block: a line beginning (after optional indent) with >=3 of ` or ~.
    if ((ch === '`' || ch === '~') && atLineStart(i)) {
      const fenceChar = ch;
      let run = 0;
      while (i + run < n && input[i + run] === fenceChar) run++;
      if (run >= 3) {
        const start = i;
        i += run;
        // Consume the rest of the opening line (info string).
        while (i < n && input[i] !== '\n') i++;
        // Consume the body up to a closing fence line of >= `run` fence chars.
        while (i < n) {
          // At a line start?
          if (input[i] === '\n') {
            i++;
            let k = i;
            while (k < n && (input[k] === ' ' || input[k] === '\t')) k++;
            let closeRun = 0;
            while (k + closeRun < n && input[k + closeRun] === fenceChar) closeRun++;
            if (closeRun >= run) {
              i = k + closeRun;
              // Consume rest of the closing line.
              while (i < n && input[i] !== '\n') i++;
              break;
            }
          } else {
            i++;
          }
        }
        out += push(input.slice(start, i));
        continue;
      }
    }

    // Inline code span: a run of N backticks closed by the next run of exactly N.
    if (ch === '`') {
      let run = 0;
      while (i + run < n && input[i + run] === '`') run++;
      const open = '`'.repeat(run);
      const closeIdx = input.indexOf(open, i + run);
      // Ensure the closer is exactly `run` backticks (not part of a longer run).
      if (closeIdx !== -1 && input[closeIdx + run] !== '`') {
        const end = closeIdx + run;
        out += push(input.slice(i, end));
        i = end;
        continue;
      }
    }

    out += ch;
    i++;
  }

  return { masked: out, masks };
}

const DISPLAY_MASK_PREFIX = ' diffbook-math-display-';
const DISPLAY_MASK_SUFFIX = ' ';

/** Convert `\[ … \]` → `$$ … $$` and `\( … \)` → `$ … $` on already code-masked text. */
function convertDelimiters(text: string): string {
  // Delimiter matching uses a zero-width negative lookbehind `(?<!\\)`: it asserts
  // the opener is NOT preceded by a backslash (so an escaped `\\[` / `\\(` stays
  // literal) WITHOUT consuming the preceding character. Consuming it — as an
  // `(^|[^\\])` capture would — eats the char before the next opener, so
  // directly-adjacent spans (`\(a\)\(b\)`, `\[a\]\[b\]`) would only convert the
  // first. The lookbehind leaves that char in place, so every span in an adjacent
  // run converts.
  //
  // Display is handled FIRST, and each converted display span is stashed behind an
  // opaque placeholder before the inline pass runs. That way an inline `\(…\)`
  // nested inside a display span (`\[ x \(y\) \]`) is NOT re-processed by the
  // inline pass — it stays part of the display body — so there is no
  // double-conversion. Placeholders are swapped back in after the inline pass.
  const displays: string[] = [];
  let out = text.replace(/(?<!\\)\\\[([\s\S]*?)\\\]/g, (_m, body: string) => {
    const token = `${DISPLAY_MASK_PREFIX}${displays.length}${DISPLAY_MASK_SUFFIX}`;
    displays.push(`$$${body}$$`);
    return token;
  });
  // Inline: \( ... \)  →  $ ... $  (display spans are masked, so their bodies are safe).
  out = out.replace(/(?<!\\)\\\(([\s\S]*?)\\\)/g, (_m, body: string) => `$${body}$`);
  // Restore the masked display spans.
  displays.forEach((value, idx) => {
    out = out.replace(`${DISPLAY_MASK_PREFIX}${idx}${DISPLAY_MASK_SUFFIX}`, () => value);
  });
  return out;
}

/** Restore masked code placeholders (in reverse so nested-safe, though masks never nest). */
function restoreCode(text: string, masks: Mask[]): string {
  let out = text;
  for (const { token, value } of masks) {
    out = out.replace(token, () => value);
  }
  return out;
}

/**
 * Convert backslash-delimited LaTeX math to `$`/`$$` in Markdown/MDX source,
 * leaving fenced code blocks and inline code spans untouched. Idempotent on
 * source containing no backslash delimiters (returns it unchanged).
 */
export function preprocessMath(source: string): string {
  // Fast path: nothing to do.
  if (!source.includes('\\(') && !source.includes('\\[')) return source;
  const { masked, masks } = maskCode(source);
  const converted = convertDelimiters(masked);
  return restoreCode(converted, masks);
}

export default preprocessMath;
