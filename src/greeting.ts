/** The greeting the page shows: by name when one is given, otherwise to a stranger. */
export function greeting(name?: string): string {
  return name ? `Hello, ${name}!` : "Hello, stranger!";
}
