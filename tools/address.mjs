// Tells the site where it lives, so links to it show their picture and search engines find it:
//   node tools/address.mjs https://example.com/deskbar/       (again without an address: back to how it was)
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = f => fileURLToPath(new URL('../' + f, import.meta.url)), given = process.argv[2];
let home = null;
if (given) { home = new URL(given.endsWith('/') ? given : given + '/'); if (!/^https?:$/.test(home.protocol)) throw new Error('The address must start with https://'); }
const between = (file, change) => { const t = readFileSync(at(file), 'utf8'), m = /(<!-- address:[^\n]*-->\n)([\s\S]*?)(<!-- \/address -->)/.exec(t); if (!m) throw new Error(`${file}: the address lines are gone`); writeFileSync(at(file), t.replace(m[0], () => m[1] + change(m[2]) + m[3])); };

between('index.html', t => {
  const plain = t.replace(/<link rel="canonical"[^\n]*\n|<meta property="og:url"[^\n]*\n/g, '').replace(/(property="og:image" content=")[^"]*/, (_, a) => a + (home ? new URL('assets/og.jpg', home) : 'assets/og.jpg'));
  return home ? `<link rel="canonical" href="${home}">\n<meta property="og:url" content="${home}">\n${plain}` : plain;
});
between('404.html', () => `<base href="${home ? home.pathname : '/'}">\n`);
const robots = 'User-agent: *\nAllow: /\nDisallow: /demo/\n';
writeFileSync(at('robots.txt'), robots + (home ? `\nSitemap: ${new URL('sitemap.xml', home)}\n` : ''));
if (home) writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${home}</loc></url>\n</urlset>\n`); else rmSync(at('sitemap.xml'), { force: true });
console.log(home ? `The site now knows it lives at ${home}` : 'The site has no address again');
