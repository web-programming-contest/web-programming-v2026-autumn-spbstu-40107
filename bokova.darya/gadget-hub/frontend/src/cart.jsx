import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const MAX_QUANTITY = 20;
const CartContext = createContext(null);

// Корзина хранится в браузере, поэтому переживает перезагрузку и вход в аккаунт.
// localStorage может быть недоступен, поэтому всё в try/catch
function load(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) {
      return saved.filter((i) => i && i.id && i.quantity > 0);
    }
  } catch {
    /* пустая корзина */
  }
  return [];
}

export function CartProvider({children, user}) {
  const key = user ? `gadget-hub-cart:${user}` : null;
  const [items, setItems] = useState(() => (key ? load(key) : []));

  useEffect(() => {
    try {
      if (!key) {
        return;
      }
      if (items.length) {
        localStorage.setItem(key, JSON.stringify(items));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      /* корзина просто не запомнится */
    }
  }, [items, key]);

  const add = useCallback((product, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((i) => i.id === product.id);
      if (existing) {
        return current.map((i) =>
          i.id === product.id
            ? {...i, quantity: Math.min(MAX_QUANTITY, i.quantity + quantity)}
            : i,
        );
      }
      const {id, name, price} = product;
      return [
        ...current,
        {
          id,
          name,
          price,
          image_url: product.image_url,
          quantity: Math.min(MAX_QUANTITY, quantity),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((id, quantity) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((i) => i.id !== id)
        : current.map((i) =>
            i.id === id
              ? {...i, quantity: Math.min(MAX_QUANTITY, quantity)}
              : i,
          ),
    );
  }, []);

  const remove = useCallback(
    (id) => setItems((c) => c.filter((i) => i.id !== id)),
    [],
  );
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, add, setQuantity, remove, clear],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}

export {MAX_QUANTITY};
