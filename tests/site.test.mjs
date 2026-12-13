import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(`../dist${path}`, import.meta.url), 'utf8');
const exists = async (path) => access(new URL(`../dist${path}`, import.meta.url)).then(() => true, () => false);

test('alla centrala branschsidor är byggda', async () => {
  const pages = ['/', '/bolag-forvaltning/', '/for-bostadsaktiebolag/', '/for-fastighetsagare/', '/for-disponenter/', '/for-fastighetsformedlare/', '/flowly-work/', '/tjanster/', '/samarbeta/', '/om-oss/', '/kontakt/', '/integritet/', '/villkor/', '/404.html'];
  for (const page of pages) {
    const file = page.endsWith('.html') ? page : `${page}index.html`;
    assert.ok((await stat(new URL(`../dist${file}`, import.meta.url))).isFile(), `Saknar ${file}`);
  }
});

test('det publika annonsflödet och bostadsobjektet är borttagna', async () => {
  for (const path of ['/bostader/index.html', '/bostader/objekt/index.html', '/bostader/4-rum-och-kok-i-parhus-i-mariehamn/index.html', '/publicera-annons/index.html', '/jag-soker-bostad/index.html']) {
    assert.equal(await exists(path), false, `${path} ska inte byggas`);
  }
  const publicPages = await Promise.all(['/index.html', '/tjanster/index.html', '/om-oss/index.html', '/kontakt/index.html'].map(read));
  for (const html of publicPages) assert.doesNotMatch(html, /Publicera annons|Till salu|Uthyres|Bostadsfotografering|Offentligt köpvittne|Energideklaration/i);
});

test('startsidan prioriterar fastighetsbranschens etablerade aktörer och tydlig SEO', async () => {
  const html = await read('/index.html');
  for (const text of ['Systemstöd och automation för fastighetsbranschen på Åland', 'Smartare flöden för fastighetsbranschen', 'Fastighetsägare', 'Disponenter', 'Fastighetsförmedlare', 'Flowly.work', 'RelationRate', 'Processförbättring', 'Automation']) assert.match(html, new RegExp(text, 'i'));
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /name="twitter:description"/);
  assert.match(html, /name="robots" content="index, follow, max-image-preview:large"/);
  assert.match(html, /https:\/\/flowly\.work/);
  assert.match(html, /https:\/\/relationrate\.com/);
});

test('målgruppssidorna har rätt erbjudande', async () => {
  const owner = await read('/for-fastighetsagare/index.html');
  const manager = await read('/for-disponenter/index.html');
  const broker = await read('/for-fastighetsformedlare/index.html');
  for (const text of ['fastighetsägare på Åland', 'Fastighets- och bolagsregister', 'Dokument och avtal', 'Processer och aktiviteter', 'RelationRate']) assert.match(owner, new RegExp(text, 'i'));
  for (const text of ['disponenter', 'Flera bolag', 'Dokument och överlämningar', 'RelationRate', 'Automatiserad uppföljning']) assert.match(manager, new RegExp(text, 'i'));
  for (const text of ['fastighetsförmedlare', 'utan att konkurrera', 'RelationRate', 'Arbetsflöden och överlämningar', 'Automation']) assert.match(broker, new RegExp(text, 'i'));
  for (const html of [owner, manager, broker]) assert.match(html, /action="https:\/\/formspree\.io\/f\/xbgjrepy"/);
});

test('Flowly.work och RelationRate presenteras som plattform och spetsfunktion', async () => {
  const platform = await read('/flowly-work/index.html');
  for (const text of ['Flowly.work samlar flöden, information och relationer', 'Aktiviteter och ansvar', 'RelationRate', 'Register', 'Dokumenthantering', 'Analys och rapporter', 'Automation']) assert.match(platform, new RegExp(text, 'i'));
  assert.match(platform, /https:\/\/flowly\.work/);
  assert.match(platform, /https:\/\/relationrate\.com/);
});

test('tjänstesidan fokuserar på system, processer och automation', async () => {
  const html = await read('/tjanster/index.html');
  for (const text of ['Systemstöd', 'Processförbättring', 'Automation', 'Register och dokumenthantering', 'Flowly.work', 'RelationRate', 'Från idé till förbättrad vardag']) assert.match(html, new RegExp(text, 'i'));
  for (const removed of ['fotografering', 'marknadsföring av bostäder', 'köpvittne', 'juridisk konsultation', 'energideklaration', 'flyttstädning', 'under utveckling', 'pilot']) assert.doesNotMatch(html, new RegExp(removed, 'i'));
});

test('Sprint Nordic är borttaget och Succedo är tydlig avtalspart', async () => {
  const pages = await Promise.all(['/index.html', '/tjanster/index.html', '/om-oss/index.html', '/kontakt/index.html', '/integritet/index.html', '/villkor/index.html'].map(read));
  for (const html of pages) assert.doesNotMatch(html, /Sprint Nordic|sprint\.ax/i);
  const about = pages[2];
  const terms = pages[5];
  assert.match(about, /Succedo Invest &amp; Consulting Ab/i);
  assert.match(about, /2496398-7/);
  assert.match(terms, /juridisk avtalspart för Homes\.ax/i);
  assert.match(terms, /omfattar inte bostadsannonsering/i);
});

test('partnersidan välkomnar etablerade fastighetsaktörer', async () => {
  const html = await read('/samarbeta/index.html');
  for (const text of ['Komplettera, inte konkurrera', 'fastighetsförmedlare', 'disponenter', 'Flowly.work', 'RelationRate', 'processförbättring', 'automation', 'Nya samarbeten']) assert.match(html, new RegExp(text, 'i'));
});

test('sidfoten erbjuder kontakt inom 24 timmar på alla centrala sidor', async () => {
  const pages = ['/', '/for-fastighetsagare/', '/for-disponenter/', '/for-fastighetsformedlare/', '/flowly-work/', '/tjanster/', '/samarbeta/', '/om-oss/', '/kontakt/', '/integritet/', '/villkor/'];
  for (const page of pages) {
    const html = await read(`${page}index.html`);
    assert.match(html, /data-footer-callback/);
    assert.match(html, /action="https:\/\/formspree\.io\/f\/xbgjrepy"/);
    assert.match(html, /name="kontaktuppgift"/);
    assert.match(html, /inom 24 timmar/i);
    assert.doesNotMatch(html, /Sprint Nordic|sprint\.ax/i);
  }
});

test('sitemap innehåller nya målgruppssidor men inte gamla Koti-rutten', async () => {
  const sitemap = await readFile(new URL('../dist/sitemap-0.xml', import.meta.url), 'utf8');
  for (const path of ['/for-fastighetsagare/', '/for-disponenter/', '/for-fastighetsformedlare/', '/flowly-work/', '/tjanster/', '/kontakt/']) assert.match(sitemap, new RegExp(`https://homes\\.ax${path}`));
  for (const path of ['/koti-bo/', '/bostader/', '/publicera-annons/', '/jag-soker-bostad/']) assert.doesNotMatch(sitemap, new RegExp(`https://homes\\.ax${path}`));
});
