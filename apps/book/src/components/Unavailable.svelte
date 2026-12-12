<script lang="ts">
  interface Props {
    message: string;
  }

  let { message }: Props = $props();
</script>

<main class="mx-auto w-full max-w-3xl flex-1 px-6 py-16 text-muted-foreground">{message}</main>
