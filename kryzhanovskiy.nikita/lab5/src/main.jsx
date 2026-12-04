import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const SECONDS_IN_MINUTE = 60;

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / SECONDS_IN_MINUTE);
  const seconds = safeSeconds % SECONDS_IN_MINUTE;
  const paddedMinutes = String(minutes).padStart(2, '0');
  const paddedSeconds = String(seconds).padStart(2, '0');

  return `${paddedMinutes}:${paddedSeconds}`;
}

function Timer() {
  const [minutes, setMinutes] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }

    if (secondsLeft === 0) {
      setIsRunning(false);
      setIsModalOpen(true);
      setMessage('Готово');
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setSecondsLeft((previous) => Math.max(previous - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [isRunning, secondsLeft]);

  const startTimer = () => {
    const parsedMinutes = Number(minutes);

    if (!Number.isInteger(parsedMinutes) || parsedMinutes <= 0) {
      setError('Введите целое число минут больше нуля.');
      setMessage('');
      return;
    }

    setError('');
    setMessage('');
    setIsModalOpen(false);
    setSecondsLeft(parsedMinutes * SECONDS_IN_MINUTE);
    setIsRunning(true);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setIsModalOpen(false);
    setSecondsLeft(0);
    setMessage('');
    setError('');
  };

  const adjustMinutes = (delta) => {
    const parsedMinutes = Number(minutes);
    const currentMinutes =
      Number.isInteger(parsedMinutes) && parsedMinutes > 0 ? parsedMinutes : 0;
    const nextMinutes = Math.max(1, currentMinutes + delta);

    setMinutes(String(nextMinutes));

    if (error) {
      setError('');
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleMinutesChange = (event) => {
    setMinutes(event.target.value);

    if (error) {
      setError('');
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      startTimer();
    }
  };

  return (
    <section className="timer-card" aria-labelledby="timer-heading">
      <h1 className="timer-title" id="timer-heading">
        Таймер
      </h1>
      <p className="timer-subtitle">
        Введите количество минут и запустите обратный отсчёт кнопкой или
        клавишей Enter.
      </p>

      <div className="timer-controls">
        <div className="timer-field">
          <label className="timer-field-label" htmlFor="timer-minutes">
            Количество минут
          </label>
          <div className="timer-input-row">
            <button
              aria-label="Уменьшить количество минут"
              className="timer-stepper"
              type="button"
              onClick={() => adjustMinutes(-1)}
            >
              −
            </button>
            <input
              className="timer-input"
              data-testid="timer-input"
              id="timer-minutes"
              inputMode="numeric"
              min="1"
              step="1"
              type="number"
              value={minutes}
              onChange={handleMinutesChange}
              onKeyDown={handleKeyDown}
            />
            <button
              aria-label="Увеличить количество минут"
              className="timer-stepper"
              type="button"
              onClick={() => adjustMinutes(1)}
            >
              +
            </button>
          </div>
        </div>

        <div className="timer-actions">
          <button
            className="timer-button"
            data-testid="timer-start"
            type="button"
            onClick={startTimer}
          >
            Запуск
          </button>
          <button
            className="timer-button timer-button-ghost"
            type="button"
            onClick={resetTimer}
          >
            Сброс
          </button>
        </div>
      </div>

      {error && (
        <p className="timer-error" role="alert">
          {error}
        </p>
      )}

      <div
        aria-live="polite"
        className={`timer-display${isRunning ? ' timer-display-running' : ''}`}
        data-testid="timer-display"
        role="timer"
      >
        {formatTime(secondsLeft)}
      </div>

      <p
        aria-live="polite"
        className={`timer-status${message ? ' timer-status-done' : ''}`}
      >
        {isRunning ? 'Идёт обратный отсчёт…' : message}
      </p>

      {isModalOpen && (
        <div className="timer-modal-backdrop">
          <div
            aria-describedby="timer-modal-description"
            aria-labelledby="timer-modal-title"
            aria-modal="true"
            className="timer-modal"
            role="dialog"
          >
            <span aria-hidden="true" className="timer-modal-icon">
              ✓
            </span>
            <h2 className="timer-modal-title" id="timer-modal-title">
              Готово
            </h2>
            <p className="timer-modal-text" id="timer-modal-description">
              Отсчёт завершён. Таймер сброшен.
            </p>
            <button
              autoFocus
              className="timer-button timer-modal-button"
              type="button"
              onClick={closeModal}
            >
              Хорошо
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function App() {
  return (
    <div className="app">
      <Timer />
    </div>
  );
}

const rootElement = document.querySelector('[data-testid="app"]');

if (!rootElement) {
  throw new Error('Корневой элемент приложения не найден.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
