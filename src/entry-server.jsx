import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { getMetadata } from "./metadata";
export function render(pathname) {
  return { html:renderToString(<StaticRouter location={pathname}><AppRoutes /></StaticRouter>), meta:getMetadata(pathname) };
}
