interface Mask {
  token: string;
  value: string;
}

function isLineStart(source: string, position: number): boolean {
  let cursor = position - 1;
  while (cursor >= 0 && (source[cursor] === ' ' || source[cursor] === '\t')) cursor--;
  return cursor < 0 || source[cursor] === '\n';
}

function countRepeat(source: string, start: number, character: string): number {
  let count = 0;
  while (source[start + count] === character) count++;
  return count;
}

function skipToLineEnd(source: string, index: number): number {
  while (index < source.length && source[index] !== '\n') index++;
  return index;
}

function findFencedBlockEnd(source: string, start: number, character: string): number | null {
  if ((character !== '`' && character !== '~') || !isLineStart(source, start)) return null;
  const count = countRepeat(source, start, character);
  if (count < 3) return null;

  let index = skipToLineEnd(source, start + count);
  while (index < source.length) {
    if (source[index] !== '\n') {
      index++;
      continue;
    }
    index++;
    let cursor = index;
    while (source[cursor] === ' ' || source[cursor] === '\t') cursor++;
    const closing = countRepeat(source, cursor, character);
    if (closing >= count) return skipToLineEnd(source, cursor + closing);
  }
  return index;
}

function findInlineCodeEnd(source: string, start: number): number | null {
  if (source[start] !== '`') return null;
  const count = countRepeat(source, start, '`');
  const close = source.indexOf('`'.repeat(count), start + count);
  return close !== -1 && source[close + count] !== '`' ? close + count : null;
}

function maskCode(source: string): { masked: string; masks: Mask[] } {
  const masks: Mask[] = [];
  let output = '';
  let index = 0;
  const mask = (value: string): string => {
    const token = ` diffbook-math-mask-${masks.length} `;
    masks.push({ token, value });
    return token;
  };

  while (index < source.length) {
    const end = findFencedBlockEnd(source, index, source[index]) ?? findInlineCodeEnd(source, index);
    if (end !== null) {
      output += mask(source.slice(index, end));
      index = end;
      continue;
    }
    output += source[index];
    index++;
  }
  return { masked: output, masks };
}

export function preprocessMath(source: string): string {
  if (!source.includes('\\(') && !source.includes('\\[')) return source;
  const { masked, masks } = maskCode(source);
  const displays: string[] = [];
  let output = masked.replace(/(?<!\\)\\\[([\s\S]*?)\\\]/g, (_match, body: string) => {
    const token = ` diffbook-math-display-${displays.length} `;
    displays.push(`$$${body}$$`);
    return token;
  });
  output = output.replace(/(?<!\\)\\\(([\s\S]*?)\\\)/g, (_match, body: string) => `$${body}$`);
  displays.forEach((value, index) => {
    output = output.replace(` diffbook-math-display-${index} `, value);
  });
  for (const { token, value } of masks) output = output.replace(token, value);
  return output;
}
