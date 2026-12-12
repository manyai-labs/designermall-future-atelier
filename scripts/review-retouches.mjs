import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const root = new URL("../", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const archive = root + "../product-images/";
await mkdir(root + "qa/reseller", { recursive: true });
for (const sku of ["6161","6143","7134","7638","7726","7274"]) {
 const original = await sharp(archive + "originals/" + sku + "/01.jpg").resize(600,600,{fit:"contain",background:"#eeeae2"}).toBuffer();
 const retouch = await sharp(archive + "working/" + sku + "/retouched-primary-v1.png").resize(600,600,{fit:"contain",background:"#eeeae2"}).toBuffer();
 await sharp({create:{width:1200,height:600,channels:3,background:"#eeeae2"}}).composite([{input:original,left:0,top:0},{input:retouch,left:600,top:0}]).png().toFile(root + "qa/reseller/retouch-" + sku + ".png");
}
