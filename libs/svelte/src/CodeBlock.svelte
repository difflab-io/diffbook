<script lang="ts">
  import type { CodeBlockProps } from 'diffbook-core/contracts';

  let { code, lang, filename }: CodeBlockProps = $props();

  let copied = $state(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }
</script>

<figure class="my-4 overflow-hidden rounded-lg border bg-muted">
  <figcaption class="flex items-center justify-between border-b px-4 py-2 text-xs text-muted-foreground">
    <span>{filename ?? lang ?? 'code'}</span>
    <button type="button" class="hover:text-foreground" onclick={copy}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  </figcaption>
  <pre class="overflow-x-auto p-4 text-sm"><code>{code}</code></pre>
</figure>
