<script lang="ts">
  $effect(() => {
    void import('../lib/mdx-islands-client').then(() => {
      document.dispatchEvent(new Event('diffbook:page-load'));
    });
  });
</script>
