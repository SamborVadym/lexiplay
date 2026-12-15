// Bundles one short definition per big word (from dictionaryapi.dev) so the "?" tooltip works offline.
// Words the API doesn't know come from scripts/word-builder/definitions-fallback.json. Run: npm run build:definitions
import { readFileSync, writeFileSync } from 'node:fs';

const bigWords = JSON.parse(readFileSync('src/games/word-builder/data/big-words.json', 'utf8'));
const fallback = JSON.parse(readFileSync('scripts/word-builder/definitions-fallback.json', 'utf8'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const out = {};

for (const word of bigWords) {
  let entries = null;
  for (let attempt = 0; attempt < 4 && !entries; attempt++) {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
    if (res.status === 200) {
      const json = await res.json();
      const seen = new Set();
      entries = [];
      for (const item of json) {
        for (const meaning of item.meanings ?? []) {
          const text = meaning.definitions?.[0]?.definition;
          if (text && !seen.has(meaning.partOfSpeech) && entries.length < 2) {
            seen.add(meaning.partOfSpeech);
            entries.push({ partOfSpeech: meaning.partOfSpeech, text });
          }
        }
      }
    } else if (res.status === 429) await sleep(5000);
    else break;
    await sleep(600);
  }
  if (!entries?.length) entries = fallback[word] ?? null;
  if (!entries) throw new Error(`No definition for ${word}; add it to scripts/word-builder/definitions-fallback.json`);
  out[word] = entries;
}
writeFileSync('src/games/word-builder/data/big-word-definitions.json', JSON.stringify(out) + '\n');
// oxlint-disable-next-line no-console
console.log(`Wrote ${Object.keys(out).length} definitions`);
