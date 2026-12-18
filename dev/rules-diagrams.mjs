/**
 * ルール解説（/rules）に載せる地図の図を、Storybook の Pages/Rules/Diagrams（app/routes/rules.stories.tsx）から撮る。
 *
 *   pnpm build-storybook -o /tmp/sb
 *   python3 -m http.server 6007 --directory /tmp/sb &
 *   node dev/rules-diagrams.mjs http://localhost:6007 public/images/rules
 *
 * 地図は 660 の幅で描き、地図の座標（660×600）で切り抜く。粗くならないよう 2 倍で撮り、WebP にして保存する
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const [base = "http://localhost:6007", outDir = "public/images/rules"] =
  process.argv.slice(2);

/** 切り抜き（地図の座標。x, y, 幅, 高さ）。null は地図全体 */
const FRANCE = [120, 190, 280, 220];
const DIAGRAMS = [
  { name: "initial", id: "pages-rules-diagrams--initial", crop: null },
  { name: "bounce", id: "pages-rules-diagrams--bounce", crop: FRANCE },
  { name: "support", id: "pages-rules-diagrams--support", crop: FRANCE },
  { name: "dislodge", id: "pages-rules-diagrams--dislodge", crop: FRANCE },
  { name: "cut", id: "pages-rules-diagrams--cut", crop: FRANCE },
  { name: "convoy", id: "pages-rules-diagrams--convoy", crop: [40, 100, 220, 180] },
  { name: "retreat", id: "pages-rules-diagrams--retreat", crop: FRANCE },
];

/** PNG をブラウザの中で WebP にする */
const toWebp = (page, png) =>
  page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas.toDataURL("image/webp", 0.9).split(",")[1];
  }, png.toString("base64"));

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 700, height: 700 },
    deviceScaleFactor: 2,
  });
  for (const { name, id, crop } of DIAGRAMS) {
    await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
    await page.waitForSelector("#storybook-root > div");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    const board = page.locator("#storybook-root > div");
    let png;
    if (crop) {
      const box = await board.boundingBox();
      const scale = box.width / 660;
      const [x, y, w, h] = crop;
      png = await page.screenshot({
        clip: { x: box.x + x * scale, y: box.y + y * scale, width: w * scale, height: h * scale },
      });
    } else {
      png = await board.screenshot();
    }
    const path = `${outDir}/${name}.webp`;
    await writeFile(path, Buffer.from(await toWebp(page, png), "base64"));
    console.log(path);
  }
} finally {
  await browser.close();
}
