/** The greeting for a name, kept as typed; a stranger is greeted when there is no name. */
export function greeting(name: string | null): string {
  return name?.trim() ? `Hello, ${name}!` : "Hello, stranger!";
}
