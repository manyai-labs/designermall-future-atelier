import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./cart/CartProvider";
import { AppShell } from "./components/Shell";
import { HomePage } from "./pages/HomePage";
import { ShopPage } from "./pages/ShopPage";
import { ProductPage } from "./pages/ProductPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { UnavailablePage } from "./pages/UnavailablePage";

export function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="product/:sku" element={<ProductPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="unavailable" element={<UnavailablePage />} />
            <Route path="*" element={<UnavailablePage />} />
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}
