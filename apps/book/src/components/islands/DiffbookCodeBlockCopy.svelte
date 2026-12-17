<script lang="ts">
  import { CodeBlock } from '@cloudvoyant/helical-svelte/code-block';

  interface Props {
    code: string;
    language?: string;
    filename?: string;
    title?: string;
    showLineNumbers?: boolean;
  }

  let { code, language, filename, title, showLineNumbers }: Props = $props();
</script>

<CodeBlock {code} {language} filename={filename ?? title} {showLineNumbers} />
