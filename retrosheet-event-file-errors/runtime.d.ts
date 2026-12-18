// The subset of Bun's built-in APIs used here. No installed type packages are needed.
interface ImportMeta {
  readonly dir: string
}

declare const Bun: {
  file(path: string): { text(): Promise<string> }
  write(path: string, contents: string): Promise<number>
}

declare const process: { exitCode: number | undefined }

declare module "bun:test" {
  export function test(name: string, run: () => void): void
  export function expect(value: unknown): {
    toContain(expected: unknown): void
    toEqual(expected: unknown): void
    toThrow(): void
  }
}
