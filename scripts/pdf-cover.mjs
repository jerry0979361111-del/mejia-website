// 從建案 PDF（樓書、示意圖）抓出最適合當封面的建案圖。
// 做法：讀前幾頁內嵌的圖片，挑面積最大、比例像照片的那張（避開 logo、圖示、細長的平面圖）。
import { extractImages, getDocumentProxy } from 'unpdf';
import sharp from 'sharp';

const MAX_PAGES = 8;
const MIN_WIDTH = 800;

/** @returns {Promise<Buffer|null>} 找到就回傳原尺寸 PNG，找不到回傳 null */
export async function coverFromPdf(buf) {
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  let best = null;
  for (let page = 1; page <= Math.min(pdf.numPages, MAX_PAGES); page++) {
    const images = await extractImages(pdf, page).catch(() => []);
    for (const img of images) {
      const ratio = img.width / img.height;
      if (img.width < MIN_WIDTH || ratio < 0.6 || ratio > 2.4) continue;
      if (!best || img.width * img.height > best.width * best.height) best = img;
    }
    // 第一張夠大的橫幅圖通常就是封面效果圖，不用再往後找
    if (best && best.width >= 1600 && best.width / best.height > 1.2) break;
  }
  await pdf.cleanup?.();
  if (!best) return null;
  return sharp(Buffer.from(best.data), { raw: { width: best.width, height: best.height, channels: best.channels } }).png().toBuffer();
}

// ---- 多張建案圖（卡片左右滑、建案頁相簿用）----
// 掃 PDF 前 GALLERY_PAGES 頁，挑出像「照片／效果圖」的大圖：排除太小、太窄長、幾乎全白（平面圖、文字頁）或幾乎單色（底圖、色塊）的圖，
// 再用 8×8 縮圖指紋去掉重複或幾乎一樣的圖。回傳 PNG（最長邊縮到 1600），依面積由大到小。
const GALLERY_PAGES = 30;
export async function fingerprint(buf) {
  const px = await sharp(buf).flatten({ background: '#ffffff' }).resize(8, 8, { fit: 'fill' }).greyscale().raw().toBuffer();
  return [...px];
}
const fpDistance = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
export const isDuplicate = (fp, list, threshold = 14) => list.some((x) => fpDistance(fp, x) < threshold);

export async function imagesFromPdf(buf, max = 6) {
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const found = [];
  for (let page = 1; page <= Math.min(pdf.numPages, GALLERY_PAGES); page++) {
    const images = await extractImages(pdf, page).catch(() => []);
    for (const img of images) {
      const ratio = img.width / img.height;
      if (img.width < MIN_WIDTH || ratio < 0.6 || ratio > 2.4) continue;
      const raw = sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: img.channels } });
      const png = await raw.resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
      const { channels } = await sharp(png).stats();
      const mean = channels.slice(0, 3).reduce((s, c) => s + c.mean, 0) / 3;
      const stdev = channels.slice(0, 3).reduce((s, c) => s + c.stdev, 0) / 3;
      // 平面圖／文字頁：平均很亮；色塊底圖：幾乎沒有變化
      if (mean > 215 || mean < 40 || stdev < 28) continue;
      found.push({ png, area: img.width * img.height, page });
    }
  }
  await pdf.cleanup?.();
  found.sort((a, b) => b.area - a.area || a.page - b.page);
  const out = [], fps = [];
  for (const f of found) {
    const fp = await fingerprint(f.png);
    if (isDuplicate(fp, fps)) continue;
    fps.push(fp);
    out.push(f.png);
    if (out.length >= max) break;
  }
  return out;
}
