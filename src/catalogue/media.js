// The asset-first host serves raw WebP with a generic MIME type. The narrow
// application route serves the same bytes with image/webp and cache headers.
export function mediaUrl(url) {
  return /^\/(products|campaign|brand)\/[a-zA-Z0-9/_-]+\.webp$/.test(url || "") ? "/api/media" + url : url;
}
export function mediaSrcSet(value) {
  return value?.split(",").map(entry => {
    const [url, ...size] = entry.trim().split(/\s+/);
    return [mediaUrl(url), ...size].join(" ");
  }).join(", ");
}
