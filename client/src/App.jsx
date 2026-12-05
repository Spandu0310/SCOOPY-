import { useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { StoreConfigProvider } from './context/StoreConfigContext';
import { WishlistProvider } from './context/WishlistContext';
import { AdminRoutes } from './routes/AdminRoutes';
import { StaffRoutes } from './routes/StaffRoutes';
import { StorefrontRoutes } from './routes/StorefrontRoutes';

export function App() {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) {
    return <AdminRoutes />;
  }

  if (pathname.startsWith('/staff')) {
    return <StaffRoutes />;
  }

  return (
    <StoreConfigProvider>
      <CartProvider>
        <WishlistProvider>
          <StorefrontRoutes />
        </WishlistProvider>
      </CartProvider>
    </StoreConfigProvider>
  );
}
