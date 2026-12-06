import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import prince from '../assets/prince.png';
import sea from '../assets/sea.png';
import time from '../assets/time.png';
import './styles.css';

const books = [
  {
    id: 'prince',
    title: 'Маленький принц',
    author: 'Антуан де Сент-Экзюпери',
    cover: prince,
    description:
      'После аварии посреди Сахары лётчик встречает мальчика, который первым делом просит нарисовать ему барашка. Постепенно из их разговоров складывается история крошечной планеты, где растёт одна очень требовательная роза. Чтобы понять её, путешественнику приходится оставить дом и познакомиться с обитателями соседних астероидов. На Земле Лис предлагает ему подумать, чем один цветок может отличаться от целого сада таких же цветов. Пока лётчик чинит самолёт, у двух собеседников остаётся всё меньше времени задать друг другу самые важные вопросы.',
  },
  {
    id: 'sea',
    title: 'Двадцать тысяч лье под водой',
    author: 'Жюль Верн',
    cover: sea,
    description:
      'Суда из разных стран сообщают о встречах с огромным светящимся существом, которое движется быстрее любого корабля. Профессор Аронакс отправляется в экспедицию, чтобы выяснить, какое животное могло оставить такие следы. За бортом фрегата его ждёт открытие: у морского чудовища металлическая обшивка. Вместе с двумя спутниками профессор попадает на подводный корабль капитана Немо и получает доступ к прежде невиданному миру. Чем дольше длится это путешествие, тем труднее решить, стоит ли возможность изучать океан утраченной свободы.',
  },
  {
    id: 'time',
    title: 'Машина времени',
    author: 'Герберт Уэллс',
    cover: time,
    description:
      'За ужином английский изобретатель предлагает гостям представить, что по времени можно двигаться так же, как по комнате. В следующий раз он появляется перед ними в разорванной одежде и рассказывает, куда привёл его первый большой опыт. В далёком будущем дома окружены садами, а их обитатели проводят дни в играх и почти ничего не знают о прошлом. Поначалу путешественник видит в этом счастливый итог человеческой истории. Исчезновение машины заставляет его спуститься под землю и выяснить, какой ценой в садах наверху сохраняется беззаботная жизнь.',
  },
];

function BookCard({book}) {
  const [expanded, setExpanded] = useState(false);
  const descriptionId = `description-${book.id}`;
  return (
    <li className="book">
      <img
        src={book.cover}
        alt={`Обложка книги «${book.title}»`}
        width="160"
        height="224"
      />
      <div className="details">
        <p className="author">{book.author}</p>
        <h2>{book.title}</h2>
        <div
          id={descriptionId}
          data-testid="book-description"
          className={`excerpt${expanded ? ' expanded' : ''}`}
        >
          <div className="clip">
            <p>{book.description}</p>
          </div>
        </div>
        <button
          type="button"
          data-testid="details-toggle"
          aria-controls={descriptionId}
          aria-expanded={expanded}
          onClick={() => setExpanded((previous) => !previous)}
        >
          {expanded ? 'Свернуть' : 'Развернуть'}{' '}
          <span aria-hidden="true">{expanded ? '−' : '+'}</span>
        </button>
      </div>
    </li>
  );
}

function App() {
  return (
    <>
      <h1>Книжная полка</h1>
      <ul>
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </ul>
    </>
  );
}

createRoot(document.querySelector('[data-testid="app"]')).render(<App />);
