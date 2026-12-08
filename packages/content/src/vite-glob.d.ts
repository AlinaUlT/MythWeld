// RU-14: the one Vite feature the content package's own code uses, `import.meta.glob` (lazy form),
// typed here because the package's tsconfig carries the Node types only.
export {};

declare global {
  interface ImportMeta {
    glob<T>(pattern: string): Record<string, () => Promise<T>>;
  }
}
