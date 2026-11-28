import { start } from "./server.ts";

// Stryker disable next-line CallExpression: this file only starts the app; a test that imported it would start it on the real port
start(process.env);
