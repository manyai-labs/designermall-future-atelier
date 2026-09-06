import { getProduct } from "./catalogue/catalogue";
import store from "./data/store.json";
export function getMetadata(pathname) {
  pathname = pathname.replace(/\/+$/, "") || "/";
  const product = pathname.startsWith("/product/") ? getProduct(pathname.split("/")[2]) : null;
  const titles = {"/":"Watches & Shoes, Thoughtfully Curated","/shop":"The Curated Ten","/shop/watches":"The Five-Watch Edit","/shop/shoes":"The Five-Pair Shoe Edit","/journal":"The Journal","/journal/choosing-your-watch":"Choosing a Watch That Feels Like You","/journal/choosing-your-fit":"Choosing the Right Shoes and Fit","/client-care":"Client Care & How to Order","/checkout":"Review Your Order Request","/atelier":"Private Order Management"};
  const description = product ? product.editorial + " Explore original product views, supplier specifications and personal order assistance."
    : "Discover a considered edit of FERI and POSH watches and FERI shoes. Future Atelier is an independent DesignerMall reseller. Request your order with personal assistance.";
  const canonical = store.publicUrl ? store.publicUrl.replace(/\/$/,"") + pathname : null;
  return { title:(product?.name ?? titles[pathname] ?? "Page not found") + " | Future Atelier", description, canonical,
    image: product?.images[0] ?? "/campaign/hero-1440.webp",
    noindex: !store.publicUrl || (pathname==="/checkout" || pathname==="/atelier") || (!product && !titles[pathname]),
    schema: product && canonical ? {"@context":"https://schema.org","@type":"Product",name:product.name,sku:product.sku,brand:{"@type":"Brand",name:product.brand},description:product.editorial,image:product.images.map((i)=>store.publicUrl.replace(/\/$/,"")+i),url:canonical} : null };
}
