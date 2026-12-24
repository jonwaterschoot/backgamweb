import fs from 'fs';
import path from 'path';
import type {Plugin} from 'vite';

/**
 * Emits backgammon.html: the built app with its script, styles, fonts and icon
 * inlined, so the download is always the same app as the hosted version.
 */
export function portableHtml(): Plugin {
  return {
    name: 'portable-html',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const files = Object.values(bundle);
        const chunks = files.filter((f) => f.type === 'chunk');
        if (chunks.length !== 1) {
          this.error(`backgammon.html needs one JS chunk, got ${chunks.length}. Remove dynamic imports.`);
        }

        // "</script" and "<!--" inside the bundle would end or alter the inline script block.
        const js = chunks[0].code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '\\x3c!--');

        let css = '';
        const fonts = new Map<string, string>();
        let html = '';
        for (const f of files) {
          if (f.type !== 'asset') continue;
          if (f.fileName.endsWith('.css')) css += f.source;
          else if (f.fileName.endsWith('.woff2')) {
            fonts.set(path.basename(f.fileName), Buffer.from(f.source).toString('base64'));
          } else if (f.fileName === 'index.html') html = String(f.source);
        }
        if (!html || !css) this.error('backgammon.html: index.html or CSS is missing from the bundle.');

        css = css.replace(/url\(["']?([^"')]+\.woff2)["']?\)/g, (_m, url: string) => {
          const data = fonts.get(path.basename(url));
          if (!data) this.error(`backgammon.html: font ${url} is missing from the bundle.`);
          return `url(data:font/woff2;base64,${data})`;
        });

        const icon = fs.readFileSync(path.resolve('public/icon.svg')).toString('base64');
        const source = html
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
          .replace(/<link\b[^>]*>/g, '')
          .replace(/^\s*\n/gm, '')
          .replace('<html', '<html data-portable')
          .replace(
            '</head>',
            () =>
              `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}" />\n<style>${css}</style>\n</head>`
          )
          .replace('</body>', () => `<script type="module">${js}</script>\n</body>`);

        this.emitFile({type: 'asset', fileName: 'backgammon.html', source});
      },
    },
  };
}
