import React, {useCallback, useEffect, useReducer} from 'react';
import {createRoot} from 'react-dom/client';
import {
  advance,
  fallDelay,
  level,
  newGame,
  preview,
  randomType,
  visibleBoard,
} from './game.js';
import './styles.css';

const controls = [
  {key: 'ArrowLeft', action: 'left', symbol: '←', label: 'Влево'},
  {key: 'ArrowUp', action: 'rotate', symbol: '↻', label: 'Поворот', hint: '↑'},
  {key: 'ArrowRight', action: 'right', symbol: '→', label: 'Вправо'},
  {key: 'ArrowDown', action: 'down', symbol: '↓', label: 'Ускорить'},
];

function Tiles({rows}) {
  return rows.map((row, y) => (
    <div className="tile-row" key={y}>
      {Array.from(row, (type, x) => (
        <span
          className={
            type === '.' ? 'tile' : `tile block block-${type.toLowerCase()}`
          }
          key={x}
        />
      ))}
    </div>
  ));
}

function Playfield({game, onAction}) {
  const over = game.status === 'over';
  return (
    <section className="playfield" aria-label="Игровое поле">
      <div
        className="board"
        data-testid="game-board"
        role="img"
        aria-label="Поле тетриса, 10 на 20 клеток"
      >
        <Tiles rows={visibleBoard(game)} />
      </div>
      {game.status !== 'playing' && (
        <div className="overlay">
          <h2>{over ? 'Игра окончена' : 'Пауза'}</h2>
          {over && <p>Ваш счёт — {game.score}</p>}
          <button
            type="button"
            onClick={() => onAction(over ? 'restart' : 'pause')}
          >
            {over ? 'Играть снова' : 'Продолжить'}
          </button>
        </div>
      )}
    </section>
  );
}

function Scoreboard({game}) {
  return (
    <section className="panel score-panel" aria-label="Результат игры">
      <h2>Счёт</h2>
      <strong className="score" data-testid="game-score">
        {game.score}
      </strong>
      <dl className="metrics">
        <div>
          <dt>Линии</dt>
          <dd>{game.lines}</dd>
        </div>
        <div>
          <dt>Уровень</dt>
          <dd>{level(game)}</dd>
        </div>
      </dl>
    </section>
  );
}

function App() {
  const [game, dispatch] = useReducer(advance, null, () =>
    newGame(randomType(), randomType()),
  );
  const delay = fallDelay(game);
  const act = useCallback((type) => {
    if (type === 'restart') {
      dispatch({type, first: randomType(), next: randomType()});
    } else if (type === 'tick' || type === 'down') {
      dispatch({type, next: randomType()});
    } else {
      dispatch({type});
    }
  }, []);

  useEffect(() => {
    if (game.status !== 'playing') {
      return;
    }
    const timer = window.setInterval(() => act('tick'), delay);
    return () => window.clearInterval(timer);
  }, [act, delay, game.status]);

  useEffect(() => {
    function onKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const control = controls.find((item) => item.key === event.key);
      if (control) {
        event.preventDefault();
        act(control.action);
      } else if (event.code === 'KeyP' && !event.repeat) {
        act('pause');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act]);

  return (
    <div className="console">
      <header className="heading">
        <div className="title">
          <span className="logo" aria-hidden="true">
            <Tiles rows={['TTT', '.T.']} />
          </span>
          <h1>Тетрис</h1>
        </div>
        <span className={`status status-${game.status}`} role="status">
          {game.status === 'playing'
            ? 'Игра идёт'
            : game.status === 'paused'
              ? 'Пауза'
              : 'Игра окончена'}
        </span>
      </header>
      <div className="layout">
        <Playfield game={game} onAction={act} />
        <aside className="sidebar" aria-label="Панель игры">
          <Scoreboard game={game} />
          <section className="panel next-panel">
            <h2>Следующая фигура</h2>
            <div
              className="preview"
              role="img"
              aria-label={`Следующая фигура ${game.next}`}
            >
              <div className="miniature">
                <Tiles rows={preview(game.next)} />
              </div>
            </div>
          </section>
          <section className="panel control-panel">
            <h2>Управление</h2>
            <div className="controls">
              {controls.map(({action, label, key, hint, symbol}) => (
                <button
                  className="control"
                  type="button"
                  key={key}
                  aria-keyshortcuts={key}
                  disabled={game.status !== 'playing'}
                  onClick={() => act(action)}
                >
                  <kbd aria-hidden="true">{hint || symbol}</kbd>
                  {label}
                </button>
              ))}
            </div>
          </section>
          <div className="actions">
            <button
              type="button"
              className="pause"
              aria-keyshortcuts="P"
              disabled={game.status === 'over'}
              onClick={() => act('pause')}
            >
              {game.status === 'paused' ? 'Продолжить' : 'Пауза'} <kbd>P</kbd>
            </button>
            <button
              type="button"
              className="restart"
              onClick={() => act('restart')}
            >
              Начать заново
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

createRoot(document.querySelector('[data-testid="app"]')).render(<App />);
