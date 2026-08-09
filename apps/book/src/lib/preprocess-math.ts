interface Mask {
  token: string;
  value: string;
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
  const lineStart = (position: number): boolean => {
    let cursor = position - 1;
    while (cursor >= 0 && (source[cursor] === ' ' || source[cursor] === '\t')) cursor--;
    return cursor < 0 || source[cursor] === '\n';
  };

  while (index < source.length) {
    const character = source[index];
    if ((character === '`' || character === '~') && lineStart(index)) {
      let count = 0;
      while (source[index + count] === character) count++;
      if (count >= 3) {
        const start = index;
        index += count;
        while (index < source.length && source[index] !== '\n') index++;
        while (index < source.length) {
          if (source[index] === '\n') {
            index++;
            let cursor = index;
            while (source[cursor] === ' ' || source[cursor] === '\t') cursor++;
            let closing = 0;
            while (source[cursor + closing] === character) closing++;
            if (closing >= count) {
              index = cursor + closing;
              while (index < source.length && source[index] !== '\n') index++;
              break;
            }
          } else index++;
        }
        output += mask(source.slice(start, index));
        continue;
      }
    }
    if (character === '`') {
      let count = 0;
      while (source[index + count] === '`') count++;
      const ticks = '`'.repeat(count);
      const close = source.indexOf(ticks, index + count);
      if (close !== -1 && source[close + count] !== '`') {
        output += mask(source.slice(index, close + count));
        index = close + count;
        continue;
      }
    }
    output += character;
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
