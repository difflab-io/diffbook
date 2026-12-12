<script lang="ts">
  import { Monitor, Moon, Settings2, Sun, X } from 'lucide-svelte';
  import {
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDismiss,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Scroll,
  } from '@cloudvoyant/helical-svelte';
  import { buttonVariants, cn, THEMES } from '@cloudvoyant/helical-ui';
  import {
    applyColorMode,
    applyTheme,
    getInitialColorMode,
    getInitialTheme,
    resolveColorMode,
    type ColorMode,
  } from '../lib/theme';

  const MODES: { value: ColorMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  let mode = $state<ColorMode>('system');
  let theme = $state<string>('helical-ui');
  let isDark = $state(false);

  $effect(() => {
    mode = getInitialColorMode();
    theme = getInitialTheme();
    isDark = resolveColorMode(mode) === 'dark';
  });

  $effect(() => {
    const currentMode = mode;
    isDark = resolveColorMode(currentMode) === 'dark';
    if (currentMode !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      isDark = resolveColorMode('system') === 'dark';
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  });

  function selectMode(next: ColorMode) {
    applyColorMode(next);
    mode = next;
  }

  function selectTheme(name: string) {
    applyTheme(name);
    theme = name;
  }
</script>

<Dialog>
  <DialogTrigger
    aria-label="Open settings"
    class={cn(buttonVariants({ variant: 'text', color: 'secondary', size: 'icon' }), 'h-9 w-9')}
  >
    <Settings2 class="h-[18px] w-[18px]" aria-hidden="true" />
  </DialogTrigger>
  <DialogBackdrop />
  <DialogContent class="max-w-md" aria-describedby={undefined}>
    <DialogHeader class="flex-row items-center justify-between">
      <DialogTitle class="flex items-center gap-2">
        <Settings2 class="size-4" aria-hidden="true" />
        Settings
      </DialogTitle>
      <DialogDismiss aria-label="Close settings">
        <X class="size-4" aria-hidden="true" />
      </DialogDismiss>
    </DialogHeader>

    <div class="flex flex-col gap-1.5">
      <div class="text-xs font-medium text-muted-foreground">Color mode</div>
      <div role="group" class="flex w-full items-stretch">
        {#each MODES as m, i (m.value)}
          {@const active = mode === m.value}
          {@const Icon = m.icon}
          <button
            type="button"
            onclick={() => selectMode(m.value)}
            aria-pressed={active}
            class={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 border bg-card px-3 py-2 text-xs transition-colors',
              i === 0 && 'rounded-l-md',
              i === MODES.length - 1 && 'rounded-r-md',
              i > 0 && '-ml-px',
              active
                ? 'z-10 border-foreground text-foreground'
                : 'border-border text-muted-foreground hover:border-muted-foreground',
            )}
          >
            {#if active}
              <span class="absolute right-1 top-1 size-1.5 rounded-full bg-green-500"></span>
            {/if}
            <Icon class="size-3.5" aria-hidden="true" />
            <span>{m.label}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <div class="text-xs font-medium text-muted-foreground">Theme</div>
      <Scroll class="max-h-64 rounded-md border p-2">
        <div
          class="grid grid-cols-2 gap-2"
          style="--font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;"
        >
          {#each THEMES as t (t.name)}
            {@const active = theme === t.name}
            <button
              type="button"
              title={t.label}
              onclick={() => selectTheme(t.name)}
              aria-pressed={active}
              class={cn(
                `theme-${t.name}`,
                isDark && 'dark',
                'relative flex flex-col gap-1.5 overflow-hidden rounded-md border bg-background p-1.5 text-left text-foreground transition-colors',
                active ? 'border-foreground' : 'border-border hover:border-muted-foreground',
              )}
            >
              {#if active}
                <span class="absolute right-1 top-1 size-1.5 rounded-full bg-green-500"></span>
              {/if}
              <div class="flex h-9 flex-col justify-center gap-1 rounded-sm bg-foreground/10 p-1.5">
                <div class="h-1.5 w-4/5 rounded-full bg-primary"></div>
                <div class="h-1.5 w-3/5 rounded-full bg-foreground/40"></div>
              </div>
              <span class="truncate text-[11px] font-medium" style="font-family: var(--font-sans);">
                {t.label}
              </span>
            </button>
          {/each}
        </div>
      </Scroll>
    </div>
  </DialogContent>
</Dialog>
