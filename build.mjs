// Copies the game into public/ and fills in the real web address, which Facebook needs for the link picture.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL, site = host ? 'https://' + host : '';
await rm('public', { recursive: true, force: true });
await mkdir('public');
await cp('js', 'public/js', { recursive: true });
await cp('preview.png', 'public/preview.png');
await writeFile('public/index.html', (await readFile('index.html', 'utf8')).replaceAll('%SITE%', site));
console.log('built for ' + (site || 'local use'));
