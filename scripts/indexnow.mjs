#!/usr/bin/env node
/**
 * Submit every URL in the live sitemap to IndexNow, so Bing, Yandex,
 * Seznam and Naver pick up new and changed pages without waiting for a
 * crawl. Google does not use IndexNow.
 *
 * IndexNow confirms we own the host by fetching public/<KEY>.txt from the
 * live site, so run this after a release that includes the key file.
 *
 * Usage:
 *   npm run indexnow            # dry run: count URLs, check the key file
 *   npm run indexnow -- --send  # submit
 */

const HOST = 'ethsystems.org';
const KEY = '3db100c653146d77dcfd26e93b562241';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const send = process.argv.includes('--send');

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

const sitemaps = locs(await get(`https://${HOST}/sitemap-index.xml`));
const urlList = (await Promise.all(sitemaps.map(get))).flatMap(locs);
console.log(`${urlList.length} URLs from ${sitemaps.length} sitemap(s)`);

const liveKey = await fetch(KEY_LOCATION).then((res) => (res.ok ? res.text() : ''));
if (liveKey.trim() !== KEY) {
  console.error(`Key file is not live at ${KEY_LOCATION}. Release it first.`);
  process.exit(1);
}

if (!send) {
  console.log('Key file is live. Dry run; pass --send to submit.');
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
});
// 200 and 202 are success; 202 means the key check is still pending.
console.log(`IndexNow: HTTP ${res.status}`);
if (res.status >= 400) {
  console.error(await res.text());
  process.exit(1);
}
