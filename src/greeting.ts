/** The greeting for a name, kept as typed; undefined when there is no name to greet. */
export function greeting(name: string | null): string | undefined {
  return name?.trim() ? `Hello, ${name}!` : undefined;
}

/**
 * The browser's script for a page without a name: it asks for one, then
 * greets it, or a stranger, as plain text in the page's heading.
 */
export const askForName = `const name = prompt("What's your name?");
document.querySelector("h1").textContent = name?.trim() ? \`Hello, \${name}!\` : "Hello, stranger!";`;
