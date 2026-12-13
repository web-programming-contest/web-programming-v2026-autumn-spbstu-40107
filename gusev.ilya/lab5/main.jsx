import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const books = [
  {id: 1, title: 'Преступление и наказание', price: 600},
  {id: 2, title: '1984', price: 450},
  {id: 3, title: 'Мастер и Маргарита', price: 700},
];

function ShoppingCart({items, onAdd, onRemove}) {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <section aria-labelledby="cart-title">
      <h2 id="cart-title">Корзина</h2>
      <div data-testid="cart-list">
        {items.length === 0 && <p>Корзина пуста</p>}
        {items.map((item) => (
          <div className="cart-item" data-testid="cart-item" key={item.id}>
            <span>{item.title}</span>
            <span>{item.price} ₽</span>
            <span>Количество: {item.quantity}</span>
            <button
              type="button"
              aria-label={`Увеличить количество: ${item.title}`}
              onClick={() => onAdd(item.id)}
            >
              +
            </button>
            <button type="button" onClick={() => onRemove(item.id)}>
              Удалить
            </button>
          </div>
        ))}
      </div>
      <h3>
        Итого: <span data-testid="cart-total">{total}</span> ₽
      </h3>
    </section>
  );
}

function App() {
  const [cart, setCart] = useState([]);

  function addToCart(id) {
    const book = books.find((candidate) => candidate.id === id);
    if (!book) {
      return;
    }
    setCart((items) => {
      if (items.some((item) => item.id === id)) {
        return items.map((item) =>
          item.id === id ? {...item, quantity: item.quantity + 1} : item,
        );
      }
      return [...items, {...book, quantity: 1}];
    });
  }

  function removeFromCart(id) {
    setCart((items) => items.filter((item) => item.id !== id));
  }

  return (
    <main data-testid="app">
      <h1>Магазин книг</h1>
      <div>
        {books.map((book) => (
          <div className="book" data-testid="book-card" key={book.id}>
            <span>
              {book.title} — {book.price} ₽
            </span>
            <button
              type="button"
              data-testid="cart-add"
              onClick={() => addToCart(book.id)}
            >
              В корзину
            </button>
          </div>
        ))}
      </div>
      <hr />
      <ShoppingCart items={cart} onAdd={addToCart} onRemove={removeFromCart} />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
