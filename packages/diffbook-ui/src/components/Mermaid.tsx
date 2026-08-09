import * as React from 'react';

export interface MermaidProps {
  code: string;
}

/**
 * Mermaid diagram component. Renders a placeholder `<div>` with the mermaid source
 * stored in a `data-mermaid-code` attribute. The actual diagram rendering happens
 * client-side after the Diffbook application hydrates, which finds these markers
 * and calls the mermaid library.
 *
 * The data-attribute marker lets server-rendered and client-rendered MDX use the
 * same component contract.
 */
function Mermaid({ code }: MermaidProps) {
  // Keep newlines and quotes intact across React's HTML attribute serialization.
  return <div data-mermaid-code={JSON.stringify(code)} className="not-prose my-4" />;
}

export { Mermaid };
export default Mermaid;
