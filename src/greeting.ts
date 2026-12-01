/** The greeting the page shows for the given name, or nothing when there is no name. */
export function greeting(name: string | null | undefined): string | undefined {
  return name?.trim() ? `Hello, ${name}` : undefined;
}
