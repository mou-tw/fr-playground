// npm run test:list: prints every test name per test file without running them (reads the source, imports nothing).
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
let total = 0;
for (const file of files) {
  const source = readFileSync(new URL(file, dir), 'utf8');
  const names = [...source.matchAll(/^\s*test\(\s*(['"`])((?:\\.|(?!\1).)*)\1/gm)].map((m) => m[2]);
  total += names.length;
  console.log(`${file} (${names.length})`);
  for (const name of names) console.log(`  - ${name}`);
}
console.log(`${total} test() calls in ${files.length} files (a test() inside a loop is listed once, with its template name)`);
