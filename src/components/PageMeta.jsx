import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getMetadata } from "../metadata";
export function PageMeta() {
  const {pathname}=useLocation();
  useEffect(()=>{
    const meta=getMetadata(pathname);
    document.title=meta.title;
    const set=(selector,attrs)=>{
      let node=document.head.querySelector(selector);
      if(!node){node=document.createElement(selector.startsWith("link")?"link":"meta");document.head.appendChild(node);}
      for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    };
    set('meta[name="description"]',{name:"description",content:meta.description});
    set('meta[name="robots"]',{name:"robots",content:meta.noindex?"noindex, nofollow":"index, follow"});
    set('meta[property="og:title"]',{property:"og:title",content:meta.title});
    set('meta[property="og:description"]',{property:"og:description",content:meta.description});
    set('meta[property="og:type"]',{property:"og:type",content:"website"});
    set('meta[property="og:image"]',{property:"og:image",content:meta.canonical ? new URL(meta.image,meta.canonical).href : meta.image});
    document.head.querySelector('script[data-product-schema]')?.remove();
    if(meta.schema){const node=document.createElement("script");node.type="application/ld+json";node.dataset.productSchema="";node.textContent=JSON.stringify(meta.schema);document.head.appendChild(node);}
    if(meta.canonical) {
      set('link[rel="canonical"]',{rel:"canonical",href:meta.canonical});
      set('meta[property="og:url"]',{property:"og:url",content:meta.canonical});
    } else {
      document.head.querySelector('link[rel="canonical"]')?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    }
  },[pathname]);
  return null;
}
