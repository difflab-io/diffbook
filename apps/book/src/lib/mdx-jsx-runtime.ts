// Zero-React automatic JSX-to-HTML server runtime for @mdx-js/mdx.
// Serializes intrinsic elements to escaped HTML strings and invokes function
// components directly so MDX renders without react or react-dom.

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const BOOLEAN_ATTRS = new Set([
  'allowfullscreen',
  'async',
  'autofocus',
  'autoplay',
  'checked',
  'controls',
  'default',
  'defer',
  'disabled',
  'formnovalidate',
  'hidden',
  'ismap',
  'itemscope',
  'loop',
  'multiple',
  'muted',
  'nomodule',
  'novalidate',
  'open',
  'playsinline',
  'readonly',
  'required',
  'reversed',
  'selected',
]);

export class RawHtml {
  constructor(public readonly html: string) {}
}

export function rawHtml(html: string): RawHtml {
  return new RawHtml(html);
}

export type JsxChild = RawHtml | string | number | boolean | null | undefined | JsxChild[];
export type JsxProps = Record<string, unknown> & { children?: JsxChild };
export type JsxComponent<P extends JsxProps = JsxProps> = (props: P) => RawHtml;

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

export function renderChildren(children: JsxChild): string {
  if (children === null || children === undefined || typeof children === 'boolean') return '';
  if (children instanceof RawHtml) return children.html;
  if (Array.isArray(children)) return children.map(renderChildren).join('');
  return escapeHtml(String(children));
}

function formatStyle(style: unknown): string {
  if (typeof style === 'string') return style;
  if (!style || typeof style !== 'object') return '';
  return Object.entries(style as Record<string, unknown>)
    .filter(([, val]) => val !== undefined && val !== null && val !== '')
    .map(([key, val]) => {
      const prop = key.startsWith('--') ? key : key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      return `${prop}:${String(val)}`;
    })
    .join(';');
}

function normalizeAttrName(key: string): string {
  if (key === 'className') return 'class';
  if (key === 'htmlFor') return 'for';
  if (key === 'tabIndex') return 'tabindex';
  if (key === 'readOnly') return 'readonly';
  if (key === 'crossOrigin') return 'crossorigin';
  if (key === 'colSpan') return 'colspan';
  if (key === 'rowSpan') return 'rowspan';
  if (key === 'srcSet') return 'srcset';
  if (key === 'strokeWidth') return 'stroke-width';
  if (key === 'strokeLinecap') return 'stroke-linecap';
  if (key === 'strokeLinejoin') return 'stroke-linejoin';
  if (key === 'fillRule') return 'fill-rule';
  if (key === 'clipRule') return 'clip-rule';
  if (key === 'ariaHidden') return 'aria-hidden';
  return key;
}

function serializeAttrs(props: JsxProps): string {
  let out = '';
  for (const [rawKey, value] of Object.entries(props)) {
    if (
      rawKey === 'children' ||
      rawKey === 'key' ||
      rawKey === 'dangerouslySetInnerHTML' ||
      value === undefined ||
      value === null ||
      value === false
    ) {
      continue;
    }
    const key = normalizeAttrName(rawKey);
    if (key === 'style') {
      const css = formatStyle(value);
      if (css) out += ` style="${escapeAttr(css)}"`;
      continue;
    }
    if (value === true) {
      if (BOOLEAN_ATTRS.has(key.toLowerCase())) {
        out += ` ${key}`;
      } else {
        out += ` ${key}="true"`;
      }
      continue;
    }
    out += ` ${key}="${escapeAttr(String(value))}"`;
  }
  return out;
}

export function Fragment(props: JsxProps): RawHtml {
  return rawHtml(renderChildren(props.children));
}

export function jsx(type: string | JsxComponent, props: JsxProps = {}): RawHtml {
  if (typeof type === 'function') {
    return type(props);
  }
  const attrs = serializeAttrs(props);
  const tag = type;
  if (VOID_TAGS.has(tag.toLowerCase())) {
    return rawHtml(`<${tag}${attrs} />`);
  }
  const dangerous = props.dangerouslySetInnerHTML as { __html?: string } | undefined;
  const inner = dangerous?.__html !== undefined ? String(dangerous.__html) : renderChildren(props.children);
  return rawHtml(`<${tag}${attrs}>${inner}</${tag}>`);
}

export const jsxs = jsx;
export const jsxDEV = jsx;
