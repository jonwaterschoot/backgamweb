/** True inside the downloaded single-file build, which vite.config.ts marks with this attribute. */
export const IS_PORTABLE = document.documentElement.hasAttribute('data-portable');

/**
 * Saves backgammon.html, the single-file build emitted by vite.config.ts.
 * The service worker precaches it, so the download also works offline.
 */
export async function downloadPortableHtml(): Promise<void> {
  const res = await fetch(`${import.meta.env.BASE_URL}backgammon.html`);
  const html = res.ok ? await res.text() : '';
  // The dev server answers unknown paths with index.html and status 200.
  if (!html.includes('data-portable')) throw new Error('backgammon.html is not in this build');

  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'backgammon.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
