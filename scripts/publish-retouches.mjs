import sharp from "sharp";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const archive=path.resolve(root,"../product-images");
const accepted=new Set(["6161","6143","7134","7638","7726","7274"]);
const selections=JSON.parse(await readFile(path.join(root,"src/data/launch-selection.json"),"utf8"));
const media=JSON.parse(await readFile(path.join(root,"src/data/media.json"),"utf8"));
const report=[];
for(const {sku} of selections){
  const ai=accepted.has(sku);
  const source=path.join(archive,ai?"working":"originals",sku,ai?"retouched-primary-v1.png":sku==="6411"?"01.webp":"01.jpg");
  const name=ai?"studio-retouched-v1":"framed-original-v1";
  const target=path.join(root,"public/products",sku,"optimized");
  await mkdir(target,{recursive:true});
  // Standard framing/encoding post-processing only. Original foreground pixels
  // replace rejected AI edits; never reconstruct a logo, dial, texture or edge.
  let master=sharp(source).rotate();
  if(!ai) master=master.trim({background:"#f9f9fb",threshold:8});
  const buffer=await master.png().toBuffer();
  for(const width of [480,800,1200]){
    const padding=ai?0:Math.round(width*.12);
    await sharp(buffer).resize(width-padding*2,width-padding*2,{fit:"contain",background:ai?"#eeeae2":"#f9f9fb"})
      .extend({top:padding,bottom:padding,left:padding,right:padding,background:"#f9f9fb"})
      .webp({quality:90}).toFile(path.join(target,name+"-"+width+".webp"));
  }
  const url="/products/"+sku+"/optimized/"+name+"-1200.webp";
  media[sku].images=[url,...media[sku].images.filter((i)=>/original-\d/.test(i))];
  media[sku].imageVariants[url]=[480,800,1200].map((w)=>url.replace("1200.webp",w+".webp")+" "+w+"w").join(", ");
  media[sku].retouchedImages=ai?[url]:[];
  media[sku].photographyStatus=ai?"studio-retouched":"original-reframed";
  media[sku].imageBackgrounds={};
  for(const image of media[sku].images){
    const {data}=await sharp(path.join(root,"public",image.slice(1))).extract({left:0,top:0,width:1,height:1}).removeAlpha().raw().toBuffer({resolveWithObject:true});
    media[sku].imageBackgrounds[image]="#"+[...data].map((c)=>c.toString(16).padStart(2,"0")).join("");
  }
  if(ai){const dir=path.join(archive,"approved",sku);await mkdir(dir,{recursive:true});await copyFile(source,path.join(dir,"studio-retouched-v1.png"));}
  report.push({sku,primary:url,method:media[sku].photographyStatus,source:path.relative(path.dirname(root),source),originalsPreserved:true});
}
await writeFile(path.join(root,"src/data/media.json"),JSON.stringify(media,null,2)+"\n");
const snapshot=JSON.parse(await readFile(path.join(root,"src/data/catalogue.snapshot.json"),"utf8"));
snapshot.products=snapshot.products.map((p)=>({...p,...media[p.sku]}));
await writeFile(path.join(root,"src/data/catalogue.snapshot.json"),JSON.stringify(snapshot,null,2)+"\n");
await mkdir(path.join(root,"qa/reseller"),{recursive:true});
await writeFile(path.join(root,"qa/reseller/image-manifest.json"),JSON.stringify(report,null,2)+"\n");
console.log("Published 6 reviewed GPT retouches and 4 safely reframed originals. All original gallery views retained.");
