
import { useState } from 'react'
import './App.css'

const books = [
  {
    id: 1,
    title: 'Мастер и Маргарита',
    author: 'Михаил Булгаков',
    rating: 4.9,
    description:
      'Знаменитый роман о любви, добре, зле и загадочных событиях в Москве.',
    price: 890,
    cover: 'master',
    caption: 'Классика, к которой хочется возвращаться',
  },
  {
    id: 2,
    title: 'Преступление и наказание',
    author: 'Фёдор Достоевский',
    rating: 4.8,
    description:
      'Психологический роман о нравственном выборе, совести и ответственности.',
    price: 750,
    cover: 'crime',
    caption: 'Глубокая история о человеческой душе',
  },
  {
    id: 3,
    title: 'Маленький принц',
    author: 'Антуан де Сент-Экзюпери',
    rating: 5.0,
    description:
      'Философская сказка о дружбе, любви и самом важном, что нельзя увидеть глазами.',
    price: 620,
    cover: 'prince',
    caption: 'Книга, которая понятна каждому поколению',
  },
]

function App() {
  const [currentSlide, setCurrentSlide] = useState(0)

  const currentBook = books[currentSlide]
  const totalSlides = books.length

  const nextSlide = () => {
    setCurrentSlide((current) => (current + 1) % totalSlides)
  }

  const previousSlide = () => {
    setCurrentSlide(
      (current) => (current - 1 + totalSlides) % totalSlides,
    )
  }

  return (
    <main data-testid="app" className="app">
      <header className="header">
        <a className="logo" href="#">
          BOOK<span>SPACE</span>
        </a>
        <span className="header-label">Книжный интернет-магазин</span>
      </header>

      <section className="slider-section">
        <div className="section-heading">
          <span className="eyebrow">НАША ПОДБОРКА</span>
          <h1>Книги, которые стоит прочитать</h1>
          <p>Откройте для себя интересные истории</p>
        </div>

        <div className="slider">
          <button
            className="slider-arrow previous"
            type="button"
            data-testid="slide-previous"
            onClick={previousSlide}
            aria-label="Предыдущая книга"
          >
            ‹
          </button>

          <article className="book-slide" data-testid="book-slide">
            <div className={`book-cover ${currentBook.cover}`}>
              <span className="cover-small">BOOKSPACE EDITION</span>
              <span className="cover-title">{currentBook.title}</span>
              <span className="cover-author">{currentBook.author}</span>
              <span className="cover-decoration">✦</span>
            </div>

            <div className="book-info">
              <span className="book-category">ВЫБОР РЕДАКЦИИ</span>
              <h2>{currentBook.title}</h2>
              <p className="book-author">{currentBook.author}</p>

              <div className="rating">
                <span className="stars">★★★★★</span>
                <span>{currentBook.rating.toFixed(1)} / 5</span>
              </div>

              <p className="book-description">{currentBook.description}</p>

              <div className="book-bottom">
                <span className="book-price">
                  {currentBook.price.toLocaleString('ru-RU')} ₽
                </span>
                <span className="book-edition">В наличии</span>
              </div>

              <p className="slide-caption">{currentBook.caption}</p>
            </div>
          </article>

          <button
            className="slider-arrow next"
            type="button"
            data-testid="slide-next"
            onClick={nextSlide}
            aria-label="Следующая книга"
          >
            ›
          </button>
        </div>

        <div className="slider-footer">
          <span className="slide-indicator" data-testid="slide-indicator">
            {currentSlide + 1}/{totalSlides}
          </span>

          <div className="pagination">
            {books.map((book, index) => (
              <button
                key={book.id}
                type="button"
                data-testid="slide-page"
                className={`pagination-dot ${
                  currentSlide === index ? 'active' : ''
                }`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Перейти к книге ${index + 1}`}
                aria-current={currentSlide === index ? 'true' : undefined}
              />
            ))}
          </div>
        </div>
      </section>

      <footer className="footer">
        BOOKSPACE — пространство хороших историй
      </footer>
    </main>
  )
}

export default App
