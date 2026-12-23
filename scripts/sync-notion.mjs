// 從 Notion「澳洲房地產建案資料庫」同步建案到網站。
// 用法：npm run sync（.env 裡的 NOTION_TOKEN；沒有的話假設由外部代理注入 Notion 授權，例如雲端工作環境）
//
// 公開規則（見 CLAUDE.md）：
//   禁止公開沒有勾 → 全部寫進網站（「網站上架」不再作為條件；首頁精選只決定是否放首頁）
//   只讀公開欄位；價格帶、Drive連結、頁面內文都不讀
//
// 產出：src/data/projects.generated.json、public/img/projects/<slug>.webp
// 地圖座標：優先讀 Notion「緯度／經度」；沒填的才用 OpenStreetMap Nominatim 把地址轉成經緯度，結果存在 scripts/geocode-cache.json（要修正某個點就直接改這個檔）
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { coverFromPdf, imagesFromPdf, fingerprint, isDuplicate } from './pdf-cover.mjs';

const DATA_SOURCE_ID = '1804ad47-0ab1-4e95-ae97-3a95fb897d89';
const NOTION_VERSION = '2025-09-03';
const IMG_DIR = 'public/img/projects';
const OUT_FILE = 'src/data/projects.generated.json';
const GEO_CACHE = 'scripts/geocode-cache.json';
const PDF_CACHE = '.cache/pdf-covers'; // 從 PDF 抓出的封面（PDF 沒換就不重抓）
const PDF_GALLERY_CACHE = '.cache/pdf-gallery'; // 從 PDF 抓出的多張建案圖
// 從 PDF 抓錯的圖（logo、材質、平面圖等）：依 8×8 指紋排除，換下一張候選圖（scripts/gallery-exclude.json）
const EXCLUDE = JSON.parse(await readFile('scripts/gallery-exclude.json', 'utf8').catch(() => '{}'));
const CARD_SLIDES = 5; // 建案卡片最多幾張可左右滑（含封面）
const THUMB = 800; // 卡片用小圖寬度
const STATE = { sydney: 'NSW', melbourne: 'VIC', brisbane: 'QLD', goldcoast: 'QLD', perth: 'WA' };

// 沒有 NOTION_TOKEN 時不中斷：送一個佔位值，讓會自動注入授權的代理接手；真的沒授權會在第一次查詢時報錯
const token = process.env.NOTION_TOKEN || 'proxy-injected';
if (!process.env.NOTION_TOKEN) console.warn('未設定 NOTION_TOKEN，改用代理注入的 Notion 授權');

const CITY = { 雪梨: 'sydney', 墨爾本: 'melbourne', 布里斯本: 'brisbane', 黃金海岸: 'goldcoast', 珀斯: 'perth' };
const TYPE = { 公寓: 'apt', 連排: 'town', 獨棟: 'house' };
const STAGE = { 預售: 'pre', 現房: 'now' };

async function queryAll() {
  const rows = [];
  let cursor;
  do {
    const res = await fetch(`https://api.notion.com/v1/data_sources/${DATA_SOURCE_ID}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: JSON.stringify({ page_size: 100, ...(cursor && { start_cursor: cursor }) }),
    });
    const json = await res.json().catch(() => ({ code: res.status, message: res.statusText }));
    if (json.object !== 'list') throw new Error(`Notion API 錯誤：${json.code} ${json.message}`);
    rows.push(...json.results);
    cursor = json.has_more ? json.next_cursor : undefined;
  } while (cursor);
  return rows;
}

const text = (p) => (p?.title ?? p?.rich_text ?? []).map((t) => t.plain_text).join('').trim();
const num = (p) => (typeof p?.number === 'number' ? p.number : null);
const select = (p) => p?.select?.name ?? '';
const checked = (p) => p?.checkbox === true;
// 去掉括號裡的內部備註，例如「DCF Property(建築:…;代理:…)」→「DCF Property」
const beforeParen = (s) => s.split(/[（(]/)[0].trim();
const slugify = (s) =>
  beforeParen(s).normalize('NFKD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

async function downloadImage(file, name, maxSize = 1600) {
  const url = file?.file?.url ?? file?.external?.url;
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`圖片下載失敗（${name}）：${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const info = await sharp(buf).rotate().resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${IMG_DIR}/${name}.webp`);
  return { src: `/img/projects/${name}.webp`, w: info.width, h: info.height };
}
async function downloadCover(files, slug) {
  const img = await downloadImage(files?.[0], slug);
  return img ? { src: img.src, landscape: img.w / img.h > 1.2 } : { src: '', landscape: false };
}
// 同一次同步裡同一份 PDF 只下載一次（封面與多張圖共用）
let lastPdf = { url: '', buf: null };
async function fetchPdf(url, slug) {
  if (lastPdf.url === url) return lastPdf.buf;
  const res = await fetch(url);
  if (!res.ok) { console.warn(`PDF 下載失敗（${slug}）：${res.status}`); return null; }
  lastPdf = { url, buf: Buffer.from(await res.arrayBuffer()) };
  return lastPdf.buf;
}
const pdfUrls = (files) => (files ?? []).map((f) => f?.file?.url ?? f?.external?.url).filter((u) => u && /\.pdf$/i.test(new URL(u).pathname));
const pdfKey = (url) => createHash('sha1').update(new URL(url).pathname).digest('hex').slice(0, 16);

// 沒有「封面照」時，從「建案PDF」欄位的 PDF 抓建案圖當封面（PDF 沒換就用快取）
async function coverFromPdfFiles(files, slug) {
  for (const f of files ?? []) {
    const url = f?.file?.url ?? f?.external?.url;
    if (!url || !/\.pdf$/i.test(new URL(url).pathname)) continue;
    const key = createHash('sha1').update(new URL(url).pathname).digest('hex').slice(0, 16);
    const cached = `${PDF_CACHE}/${key}.png`;
    let png = await readFile(cached).catch(() => null);
    if (!png) {
      const pdf = await fetchPdf(url, slug);
      if (!pdf) continue;
      png = await coverFromPdf(pdf).catch((e) => (console.warn(`PDF 讀取失敗（${slug}）：${e.message}`), null));
      if (!png) { console.warn(`PDF 裡找不到合適的建案圖：${slug}（${f.name}）`); continue; }
      await mkdir(PDF_CACHE, { recursive: true });
      await writeFile(cached, png);
    }
    const info = await sharp(png).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${IMG_DIR}/${slug}.webp`);
    return { src: `/img/projects/${slug}.webp`, landscape: info.width / info.height > 1.2 };
  }
  return { src: '', landscape: false };
}
// 沒有 Notion「圖庫」時，從「建案PDF」抓多張建案圖（去掉跟封面重複的），結果快取在 .cache/pdf-gallery/<PDF>/
async function galleryFromPdfFiles(files, slug, coverFile) {
  const [url] = pdfUrls(files);
  if (!url) return [];
  const dir = `${PDF_GALLERY_CACHE}/${pdfKey(url)}`;
  let pngs = JSON.parse(await readFile(`${dir}/list.json`, 'utf8').catch(() => 'null'));
  if (!pngs) {
    const pdf = await fetchPdf(url, slug);
    if (!pdf) return [];
    const imgs = await imagesFromPdf(pdf, CARD_SLIDES + 5).catch((e) => (console.warn(`PDF 多圖讀取失敗（${slug}）：${e.message}`), []));
    await mkdir(dir, { recursive: true });
    pngs = [];
    for (const [i, png] of imgs.entries()) { await writeFile(`${dir}/${i}.png`, png); pngs.push(`${i}.png`); }
    await writeFile(`${dir}/list.json`, JSON.stringify(pngs));
  }
  const coverFp = coverFile ? [await fingerprint(coverFile).catch(() => null)].filter(Boolean) : [];
  const excluded = (EXCLUDE[slug] ?? []).map((h) => h.match(/../g).map((x) => parseInt(x, 16)));
  const out = [];
  for (const name of pngs) {
    const png = await readFile(`${dir}/${name}`);
    const fp = await fingerprint(png);
    if (isDuplicate(fp, coverFp) || isDuplicate(fp, excluded)) continue;
    const n = out.length + 1;
    const info = await sharp(png).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${IMG_DIR}/${slug}-${n}.webp`);
    out.push({ src: `/img/projects/${slug}-${n}.webp`, w: info.width, h: info.height });
    if (out.length >= CARD_SLIDES - 1) break;
  }
  return out;
}
// 卡片用小圖（800px）：卡片一次只看到一張，不用載入 1600px 大圖
async function thumb(src) {
  if (!src) return '';
  const file = `public${src}`;
  const out = file.replace(/\.webp$/, '-sm.webp');
  await sharp(file).resize({ width: THUMB, height: THUMB, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(out);
  return src.replace(/\.webp$/, '-sm.webp');
}

// 圖庫：Notion「圖庫」欄位可放多張照片，依上傳順序顯示（最多 24 張）
async function downloadGallery(files, slug) {
  const out = [];
  for (const [i, f] of (files ?? []).slice(0, 24).entries()) {
    const img = await downloadImage(f, `${slug}-${i + 1}`, 2000);
    if (img) out.push(img);
  }
  return out;
}


// 地址 → 經緯度（Nominatim 規定每秒最多 1 次、要註明來源）
const geoCache = JSON.parse(await readFile(GEO_CACHE, 'utf8').catch(() => '{}'));
let lastGeo = 0;
async function nominatim(q) {
  const wait = 1100 - (Date.now() - lastGeo);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastGeo = Date.now();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=au&q=${encodeURIComponent(q)}`;
  // 連不到 Nominatim 時不中斷同步，該建案先不放地圖
  const res = await fetch(url, { headers: { 'User-Agent': 'MejiaWebsite/1.0 (admin@mejia.au)', 'Accept-Language': 'en' } }).catch(() => null);
  const [hit] = res?.ok ? await res.json() : [];
  return hit ? [Number(Number(hit.lat).toFixed(5)), Number(Number(hit.lon).toFixed(5))] : null;
}
// 地址轉座標，並用「區域」檢查：Nominatim 常把同名街道對到別的區（例如墨爾本市區的 Queen St 對到 Altona Meadows），
// 離區域中心超過 GEO_MAX_KM 就換查詢方式，都不對時改標在區域中心並提醒。人工修正可直接改 geocode-cache.json。
const GEO_MAX_KM = 6;
const km = ([a, b], [c, d]) => {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return Math.hypot(x, y) * 6371;
};
async function areaPoint(suburb, city) {
  if (!suburb) return null;
  const key = `${suburb}, ${STATE[city]}`;
  if (!geoCache[key]) {
    const pt = await nominatim(`${suburb} ${STATE[city]} Australia`);
    if (pt) geoCache[key] = pt;
  }
  return geoCache[key] ?? null;
}
async function geocode(address, suburb, city) {
  const area = await areaPoint(suburb, city);
  if (!address) return area;
  const near = (pt) => pt && (!area || km(pt, area) <= GEO_MAX_KM);
  if (near(geoCache[address])) return geoCache[address];
  for (const q of [address, `${address}, ${suburb} ${STATE[city]}, Australia`, `${address.replace(/,.*$/, '')}, ${suburb} ${STATE[city]}`]) {
    const pt = await nominatim(q);
    if (near(pt)) { geoCache[address] = pt; return pt; }
  }
  if (area) console.warn(`地址座標與區域不符，先標在區域中心：${address}（${suburb}）`);
  else console.warn(`找不到座標：${address}（可手動加到 ${GEO_CACHE}）`);
  delete geoCache[address];
  return area;
}

const rows = await queryAll();
const isPublic = (p) => !checked(p['禁止公開']);
const publicRows = rows.filter((r) => isPublic(r.properties));

await rm(IMG_DIR, { recursive: true, force: true });
await mkdir(IMG_DIR, { recursive: true });

const projects = [];
const seen = new Set();
for (const r of publicRows) {
  const p = r.properties;
  const fullName = text(p['建案名']);
  let slug = slugify(fullName) || r.id.slice(0, 8);
  while (seen.has(slug)) slug += '-2';
  seen.add(slug);
  const city = CITY[select(p['城市'])];
  if (!city) { console.warn(`略過（城市未設定）：${fullName}`); continue; }
  const cover = await downloadCover(p['封面照']?.files, slug)
    .then((c) => (c.src ? c : coverFromPdfFiles(p['建案PDF']?.files, slug)));
  const coverFile = cover.src ? await readFile(`public${cover.src}`) : null;
  const gallery = p['圖庫']?.files?.length
    ? await downloadGallery(p['圖庫'].files, slug)
    : await galleryFromPdfFiles(p['建案PDF']?.files, slug, coverFile);
  // 卡片左右滑：封面＋相簿前幾張的小圖
  const thumbs = [];
  for (const src of [cover.src, ...gallery.map((g) => g.src)].filter(Boolean).slice(0, CARD_SLIDES)) thumbs.push(await thumb(src));
  projects.push({
    slug,
    name: beforeParen(fullName),
    city,
    suburb: text(p['區域']),
    type: TYPE[select(p['建物型態'])] ?? 'apt',
    stage: STAGE[select(p['銷售狀態'])] ?? 'pre',
    use: select(p['房型用途']),
    price: text(p['網站起價']),
    desc: text(p['網站簡介']),
    developer: beforeParen(text(p['開發商'])),
    address: beforeParen(text(p['地址'])),
    // Notion 的「緯度／經度」優先；沒填才用地址向 Nominatim 查
    geo: num(p['緯度']) !== null && num(p['經度']) !== null
      ? [Number(num(p['緯度']).toFixed(5)), Number(num(p['經度']).toFixed(5))]
      : await geocode(beforeParen(text(p['地址'])), text(p['區域']), city),
    completion: p['預計完工']?.date?.start ?? '',
    featured: checked(p['首頁精選']),
    image: cover.src,
    landscape: cover.landscape,
    gallery,
    thumbs,
    notionCreated: r.created_time, // 上傳到 Notion 的時間，網站依此排序（新的在前）
    notionUpdated: r.last_edited_time,
  });
}

// 依上傳到 Notion 的日期排序，越新越前面（同時間再依名稱）
projects.sort((a, b) => b.notionCreated.localeCompare(a.notionCreated) || a.name.localeCompare(b.name));
await writeFile(OUT_FILE, JSON.stringify(projects, null, 2) + '\n');
// 「禁止公開」的建案名稱：只給 worker 的 AI 回答做最後把關（回答提到就擋下），不會出現在網站上
await writeFile('worker/hidden-projects.json', JSON.stringify(rows.filter((r) => !isPublic(r.properties)).map((r) => beforeParen(text(r.properties['建案名']))).filter(Boolean), null, 2) + '\n');
await writeFile(GEO_CACHE, JSON.stringify(geoCache, null, 2) + '\n');

const excluded = rows.filter((r) => checked(r.properties['禁止公開'])).length;
console.log(`同步完成：資料庫 ${rows.length} 筆，公開 ${projects.length} 筆（首頁精選 ${projects.filter((p) => p.featured).length}），禁止公開 ${excluded} 筆已排除`);
const noImage = projects.filter((p) => !p.image).map((p) => p.name);
if (noImage.length) console.warn(`缺封面照：${noImage.join('、')}`);
