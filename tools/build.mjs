// Gera um único ficheiro HTML autónomo por produto (CSS e JS embutidos): dist/noveraxis-<app>.html
// Uso: node tools/build.mjs [app]      — sem dependências.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apps = process.argv[2] ? [process.argv[2]] : readdirSync(join(root, 'apps'));
mkdirSync(join(root, 'dist'), { recursive: true });
for (const app of apps) {
  const dir = join(root, 'apps', app);
  let html = readFileSync(join(dir, 'index.html'), 'utf8');
  html = html.replace(/<link rel="stylesheet" href="(?!https?:)([^"]+)">/g, (_, href) => `<style>\n${readFileSync(join(dir, href), 'utf8')}</style>`);
  html = html.replace(/<script src="(?!https?:)([^"]+)"><\/script>/g, (_, src) => `<script>\n${readFileSync(join(dir, src), 'utf8')}</script>`);
  html = html.replace(/(src|href)="((?!https?:|data:)[^"]+\.png)"/g, (_, at, f) => `${at}="data:image/png;base64,${readFileSync(join(dir, f)).toString('base64')}"`);
  writeFileSync(join(root, 'dist', `noveraxis-${app}.html`), html);
  // Variante para visualizadores embebidos (sem <html>/<head>/<body>; impressão desativada)
  const inner = html.replace(/<!DOCTYPE html>|<\/?html[^>]*>|<\/?head>|<\/?body>|<meta [^>]+>/g, '').replace('<div id="nx-root">', '<script>window.NX_EMBED = true;</script>\n<div id="nx-root">');
  writeFileSync(join(root, 'dist', `noveraxis-${app}.embed.html`), inner.trim() + '\n');
  console.log(`dist/noveraxis-${app}.html  ${(html.length / 1024).toFixed(0)} KB`);
}
