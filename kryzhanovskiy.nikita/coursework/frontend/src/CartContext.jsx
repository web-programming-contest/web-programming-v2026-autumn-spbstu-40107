import {createContext, useContext, useEffect, useState} from 'react';
import {useAuth} from './AuthContext.jsx';

const CartContext = createContext(null);
const STORAGE_PREFIX = 'gadget-hub-cart:';

function storageKey(username) {
  return `${STORAGE_PREFIX}${username}`;
}

function readCart(username) {
  if (!username) {
    return {};
  }
  try {
    const parsed = JSON.parse(
      localStorage.getItem(storageKey(username)) ?? '{}',
    );
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const cart = {};
    for (const [id, entry] of Object.entries(parsed)) {
      const quantity = Number(entry?.quantity);
      if (entry?.product && Number.isInteger(quantity) && quantity > 0) {
        cart[id] = {product: entry.product, quantity};
      }
    }
    return cart;
  } catch {
    return {};
  }
}

export function CartProvider({children}) {
  const {user} = useAuth();
  const [cart, setCart] = useState({});

  useEffect(() => {
    setCart(user ? readCart(user.username) : {});
  }, [user?.username]);

  function update(updater) {
    setCart((previous) => {
      const next = updater(previous);
      if (user) {
        localStorage.setItem(storageKey(user.username), JSON.stringify(next));
      }
      return next;
    });
  }

  function add(product) {
    update((previous) => ({
      ...previous,
      [product.id]: {
        product,
        quantity: (previous[product.id]?.quantity ?? 0) + 1,
      },
    }));
  }

  function setQuantity(id, quantity) {
    update((previous) => {
      if (quantity <= 0) {
        const next = {...previous};
        delete next[id];
        return next;
      }
      const entry = previous[id];
      if (!entry) {
        return previous;
      }
      return {...previous, [id]: {...entry, quantity}};
    });
  }

  function remove(id) {
    update((previous) => {
      const next = {...previous};
      delete next[id];
      return next;
    });
  }

  function removeMany(ids) {
    update((previous) => {
      const next = {...previous};
      for (const id of ids) {
        delete next[id];
      }
      return next;
    });
  }

  function clear() {
    update(() => ({}));
  }

  const items = Object.values(cart);
  const count = items.reduce((sum, entry) => sum + entry.quantity, 0);

  function getQuantity(id) {
    return cart[id]?.quantity ?? 0;
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        items,
        count,
        getQuantity,
        add,
        setQuantity,
        remove,
        removeMany,
        clear,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart должен использоваться внутри CartProvider');
  }
  return context;
}
