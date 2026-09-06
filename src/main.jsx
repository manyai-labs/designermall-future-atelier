import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";
import "./reseller.css";
import "./commerce.css";

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
const root = document.getElementById("root");
if (root.dataset.prerendered && root.dataset.route === window.location.pathname && !window.location.search) hydrateRoot(root, app);
else createRoot(root).render(app);
