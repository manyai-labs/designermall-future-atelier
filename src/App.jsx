import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./cart/CartProvider";
import { AppShell } from "./components/Shell";
import { PageMeta } from "./components/PageMeta";
import { HomePage } from "./pages/HomePage";
import { ShopPage } from "./pages/ShopPage";
import { ProductPage } from "./pages/ProductPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { ClientCarePage } from "./pages/ClientCarePage";
import { JournalPage } from "./pages/JournalPage";
import { UnavailablePage } from "./pages/UnavailablePage";
import { CatalogueProvider } from "./catalogue/LiveCatalogue";
import { AdminPage } from "./pages/AdminPage";
export function AppRoutes() {
  return <CatalogueProvider><CartProvider><PageMeta /><Routes><Route element={<AppShell />}>
    <Route index element={<HomePage />} /><Route path="shop" element={<ShopPage />} /><Route path="shop/:department" element={<ShopPage />} />
    <Route path="product/:sku" element={<ProductPage />} /><Route path="checkout" element={<CheckoutPage />} />
    <Route path="client-care" element={<ClientCarePage />} /><Route path="journal" element={<JournalPage />} /><Route path="journal/:slug" element={<JournalPage />} />
    <Route path="atelier" element={<AdminPage />} />
    <Route path="*" element={<UnavailablePage />} />
  </Route></Routes></CartProvider></CatalogueProvider>;
}
export function App() { return <BrowserRouter><AppRoutes /></BrowserRouter>; }
