declare module 'virtual:diffbook/manim-scenes' {
  export const scenes: Record<string, () => Promise<{ default: (...args: never[]) => unknown }>>;
}
