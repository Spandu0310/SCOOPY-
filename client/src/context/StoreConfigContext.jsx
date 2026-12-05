import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_STORE_CONFIG, getPublicStoreConfig } from '../services/storefront/storeService';

const StoreConfigContext = createContext(null);

export function StoreConfigProvider({ children }) {
  const [config, setConfig] = useState(DEFAULT_STORE_CONFIG);
  const [loading, setLoading] = useState(true);

  const refreshConfig = useCallback(async () => {
    try {
      const next = await getPublicStoreConfig();
      if (next) setConfig(next);
    } catch {
      // Keep default config on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  return (
    <StoreConfigContext.Provider
      value={{
        config,
        business: config.business || DEFAULT_STORE_CONFIG.business,
        shipping: config.shipping || DEFAULT_STORE_CONFIG.shipping,
        defaultTaxRule: config.default_tax_rule || null,
        loading,
        refreshConfig,
      }}
    >
      {children}
    </StoreConfigContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStoreConfig() {
  const ctx = useContext(StoreConfigContext);
  if (!ctx) throw new Error('useStoreConfig must be used inside StoreConfigProvider');
  return ctx;
}
