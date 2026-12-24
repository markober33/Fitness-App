import { readFile, writeFile } from 'node:fs/promises';
const file = 'dist/index.html';
let html = await readFile(file, 'utf8');
const desc =
  'Track runs, lifts, meals and recovery in one place. Plan your next session, save shared workouts and join optional challenges with Formbrio.';
html = html.replace(
  '</head>',
  `<meta name="description" content="${desc}"><meta property="og:title" content="Formbrio | Run today. Lift tomorrow."><meta property="og:description" content="${desc}"><meta name="theme-color" content="#c0f65a"></head>`,
);
await writeFile(file, html);
await writeFile('dist/_redirects', '/*    /index.html   200\n');
