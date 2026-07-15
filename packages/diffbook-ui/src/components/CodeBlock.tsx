// packages/diffbook-ui/src/components/CodeBlock.tsx
import { useState } from 'react';

export interface CodeBlockProps {
  code: string;
  lang?: string;
  filename?: string;
}

export default function CodeBlock({ code, lang, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can reject in insecure contexts / without permission;
      // swallow so we don't produce an unhandled rejection.
    }
  }

  return (
    <figure className="my-4 overflow-hidden rounded-lg border bg-muted">
      <figcaption className="flex items-center justify-between border-b px-4 py-2 text-xs text-muted-foreground">
        <span>{filename ?? lang ?? 'code'}</span>
        <button type="button" className="hover:text-foreground" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-4 text-sm">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

export { CodeBlock };
