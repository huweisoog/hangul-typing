import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist-standalone');

const jsPath = path.join(distDir, 'bundle.js');
const cssPath = path.join(distDir, 'style.css');

if (!fs.existsSync(jsPath)) {
  throw new Error(`Missing built JS bundle at ${jsPath}`);
}

const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
const css = fs.existsSync(cssPath)
  ? fs.readFileSync(cssPath, 'utf8').replace(/<\/style>/gi, '<\\/style>')
  : '';

const html = `<!doctype html>
<html lang="zh-CN" data-theme="paper">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>한글.review — 韩语 2-Beolsik 盲打与词汇训练</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+KR:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;600&display=swap"
      rel="stylesheet"
    />
    <style>${css}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${js}</script>
  </body>
</html>
`;

const outHtmlPath = path.join(rootDir, 'hangul-review.html');
fs.writeFileSync(outHtmlPath, html, 'utf8');
console.log(
  `Built standalone offline-ready app: ${outHtmlPath} (${(html.length / 1024).toFixed(1)} KB)`
);
