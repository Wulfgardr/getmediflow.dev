export const origin = 'https://getmediflow.dev';
export const pairs = [
  ['/', '/en'],
  ['/scheda', '/en/record'],
  ['/progetto', '/en/project'],
  ['/mappa', '/en/map'],
  ['/come-fatto', '/en/how-its-made'],
  ['/novita', '/en/changes'],
  ['/prototipo', '/en/simulation'],
];
export const paths = pairs.flat();
export const aliases = [
  'territorio',
  'persone',
  'ambulatorio',
  'domicilio',
  'computer',
  'codice',
  'cassetto',
];
export const fileFor = (path) =>
  (path === '/' ? 'index' : path.slice(1)) + '.html';
export const sitemap = () =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...pairs.flatMap(([it, en]) =>
      [it, en].map((route) =>
        [
          '  <url>',
          '    <loc>' + origin + route + '</loc>',
          '    <xhtml:link rel="alternate" hreflang="it" href="' +
            origin +
            it +
            '"/>',
          '    <xhtml:link rel="alternate" hreflang="en" href="' +
            origin +
            en +
            '"/>',
          '  </url>',
        ].join('\n'),
      ),
    ),
    '</urlset>',
    '',
  ].join('\n');
export const robots =
  'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n';
