import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path) => readFile(new URL(`../dist${path}`, import.meta.url), 'utf8');
const exists = async (path) => access(new URL(`../dist${path}`, import.meta.url)).then(() => true, () => false);

test('alla centrala bolagssidor är byggda', async () => {
  const pages = ['/', '/bolag-forvaltning/', '/for-bostadsaktiebolag/', '/for-fastighetsagare/', '/koti-bo/', '/tjanster/', '/samarbeta/', '/om-oss/', '/kontakt/', '/integritet/', '/villkor/', '/404.html'];
  for (const page of pages) {
    const file = page.endsWith('.html') ? page : `${page}index.html`;
    assert.ok((await stat(new URL(`../dist${file}`, import.meta.url))).isFile(), `Saknar ${file}`);
  }
});

test('det publika annonsflödet och bostadsobjektet är borttagna', async () => {
  for (const path of ['/bostader/index.html', '/bostader/objekt/index.html', '/bostader/4-rum-och-kok-i-parhus-i-mariehamn/index.html', '/publicera-annons/index.html', '/jag-soker-bostad/index.html']) {
    assert.equal(await exists(path), false, `${path} ska inte byggas`);
  }
  const publicPages = await Promise.all(['/index.html', '/tjanster/index.html', '/om-oss/index.html', '/kontakt/index.html', '/for-fastighetsagare/index.html'].map(read));
  for (const html of publicPages) {
    assert.doesNotMatch(html, /Publicera annons|Bostadsfotografering|Bostadsmarknadsföring|Offentligt köpvittne|Juridisk konsultation|Energideklaration/i);
  }
});

test('startsidan prioriterar bostadsaktiebolag och tydlig SEO', async () => {
  const html = await read('/index.html');
  for (const text of ['Tjänster för bostadsaktiebolag på Åland', 'Mer ordning i bolaget', 'Digital arbetsyta', 'Bokföring &amp; ekonomi', 'Disponenttjänster', 'Administration &amp; dokument', 'Styrelsestöd &amp; uppföljning', 'Åländsk närvaro']) assert.match(html, new RegExp(text, 'i'));
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /name="twitter:description"/);
  assert.match(html, /name="robots" content="index, follow, max-image-preview:large"/);
  assert.doesNotMatch(html, /Till salu|Uthyres|annonsör|fastighetsmäklare/i);
});

test('bostadsaktiebolag, fastighetsägare och arbetsyta har rätt erbjudande', async () => {
  const hub = await read('/bolag-forvaltning/index.html');
  const company = await read('/for-bostadsaktiebolag/index.html');
  const owner = await read('/for-fastighetsagare/index.html');
  const workspace = await read('/koti-bo/index.html');
  for (const text of ['Bostadsaktiebolag', 'Fastighetsägare', 'Digital arbetsyta', 'Dokumentstöd']) assert.match(hub, new RegExp(text, 'i'));
  for (const text of ['bostadsaktiebolag på Åland', 'Bokföring', 'Disponenttjänster', 'Administration', 'Dokumentstöd', 'Styrelsearbete']) assert.match(company, new RegExp(text, 'i'));
  for (const text of ['Ekonomi och administration', 'Bokföring och uppföljning', 'Dokumentstöd', 'digitala arbetssätt']) assert.match(owner, new RegExp(text, 'i'));
  for (const text of ['Ekonomi och verifikat', 'Lägenheter och vederlag', 'Dokumentstöd', 'Rapporter och uppföljning']) assert.match(workspace, new RegExp(text, 'i'));
  for (const field of ['roll', 'bolag', 'namn', 'email', 'meddelande']) assert.match(company, new RegExp(`name="${field}"`));
  assert.match(company, /action="https:\/\/formspree.io\/f\/xbgjrepy"/);
});

test('tjänstesidan fokuserar på ekonomi, förvaltning och dokument', async () => {
  const html = await read('/tjanster/index.html');
  for (const text of ['Bokföring', 'Ekonomiadministration', 'Disponenttjänster', 'Styrelsearbete', 'Administrativt stöd', 'Dokumentstöd', 'Digital arbetsyta']) assert.match(html, new RegExp(text, 'i'));
  for (const removed of ['fotografering', 'marknadsföring av bostäder', 'köpvittne', 'juridisk konsultation', 'energideklaration', 'flyttstädning']) assert.doesNotMatch(html, new RegExp(removed, 'i'));
  assert.doesNotMatch(html, /under utveckling|pilot|planeras/i);
});

test('kontakt, om-sida och juridisk information följer nya inriktningen', async () => {
  const contact = await read('/kontakt/index.html');
  const about = await read('/om-oss/index.html');
  const terms = await read('/villkor/index.html');
  const privacy = await read('/integritet/index.html');
  for (const html of [contact, about, terms, privacy]) {
    assert.match(html, /Succedo Invest &amp; Consulting Ab/i);
    assert.match(html, /2496398-7/);
    assert.match(html, /Sprint Nordic/i);
  }
  assert.match(contact, /Vad behöver ert bolag hjälp med/i);
  assert.match(about, /Mindre personberoende/i);
  assert.match(terms, /omfattar inte bostadsannonsering/i);
  assert.match(privacy, /tar inte längre emot eller publicerar bostadsannonser/i);
  assert.match(privacy, /återuppringningsformuläret i sidfoten/i);
});

test('partnersidan välkomnar etablerade fastighetsaktörer', async () => {
  const html = await read('/samarbeta/index.html');
  for (const text of ['Komplettera, inte konkurrera', 'fastighetsförmedlare', 'mäklare', 'disponenter', 'digital plattform', 'Ett kraftfullt nätverk på Åland', 'Nya samarbeten']) assert.match(html, new RegExp(text, 'i'));
});

test('sidfoten erbjuder kontakt inom 24 timmar på alla centrala sidor', async () => {
  const pages = ['/', '/for-bostadsaktiebolag/', '/for-fastighetsagare/', '/koti-bo/', '/tjanster/', '/samarbeta/', '/om-oss/', '/kontakt/', '/integritet/', '/villkor/'];
  for (const page of pages) {
    const html = await read(`${page}index.html`);
    assert.match(html, /data-footer-callback/);
    assert.match(html, /action="https:\/\/formspree\.io\/f\/xbgjrepy"/);
    assert.match(html, /name="kontaktuppgift"/);
    assert.match(html, /inom 24 timmar/i);
  }
});

test('sitemap innehåller bolagssidor men inga annonsrutter', async () => {
  const sitemap = await readFile(new URL('../dist/sitemap-0.xml', import.meta.url), 'utf8');
  for (const path of ['/bolag-forvaltning/', '/for-bostadsaktiebolag/', '/for-fastighetsagare/', '/koti-bo/', '/tjanster/', '/kontakt/']) assert.match(sitemap, new RegExp(`https://homes\\.ax${path}`));
  for (const path of ['/bostader/', '/publicera-annons/', '/jag-soker-bostad/']) assert.doesNotMatch(sitemap, new RegExp(`https://homes\\.ax${path}`));
});
