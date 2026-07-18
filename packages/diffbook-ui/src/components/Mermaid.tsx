import * as React from 'react';

export interface MermaidProps {
  code: string;
}

/**
 * Mermaid diagram component. Renders a placeholder `<div>` with the mermaid source
 * stored in a `data-mermaid-code` attribute. The actual diagram rendering happens
 * client-side via a script injected by the astro-diffbook integration, which finds
 * these markers and calls the mermaid library.
 *
 * This pattern is necessary because MDX Content in Astro is SSR-only (no `client:*`
 * directive on the Content tree), so React `useEffect` never fires for components
 * rendered within MDX. The data-attribute marker + injected script bridges the gap.
 */
function Mermaid({ code }: MermaidProps) {
  return <div data-mermaid-code={code} className="not-prose my-4" />;
}

export { Mermaid };
export default Mermaid;
