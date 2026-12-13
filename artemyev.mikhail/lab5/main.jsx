import React from 'react';
import {createRoot} from 'react-dom/client';
import {
  applyMove,
  createPosition,
  fileOf,
  kingSquare,
  legalMoves,
  offset,
  positionStatus,
  rankOf,
} from './chess.js';
import './style.css';

const symbols = {
  king: '♚',
  queen: '♛',
  rook: '♜',
  bishop: '♝',
  knight: '♞',
  pawn: '♟',
};
const pieceNames = {
  king: 'король',
  queen: 'ферзь',
  rook: 'ладья',
  bishop: 'слон',
  knight: 'конь',
  pawn: 'пешка',
};
const promotionOptions = {
  queen: 'Ферзь',
  rook: 'Ладья',
  bishop: 'Слон',
  knight: 'Конь',
};
const files = 'abcdefgh';
const arrows = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function ChessGame() {
  const [position, setPosition] = React.useState(createPosition);
  const [selected, setSelected] = React.useState(null);
  const [lastMove, setLastMove] = React.useState(null);
  const [promotionMoves, setPromotionMoves] = React.useState([]);
  const [tabStop, setTabStop] = React.useState(56);
  const squares = React.useRef([]);
  const promotionDialog = React.useRef(null);
  const status = positionStatus(position);
  const gameOver = status === 'checkmate' || status === 'stalemate';
  const checkedKing =
    status === 'check' || status === 'checkmate'
      ? kingSquare(position.board, position.turn)
      : -1;
  const selectedMoves = selected === null ? [] : legalMoves(position, selected);
  const movesBySquare = new Map(selectedMoves.map((move) => [move.to, move]));

  function playMove(move) {
    setPosition(applyMove(position, move));
    setLastMove(move);
    setSelected(null);
  }

  function selectSquare(square) {
    if (gameOver || promotionDialog.current.open) {
      return;
    }
    const moves = selectedMoves.filter((move) => move.to === square);
    if (moves.length > 0) {
      if (moves[0].promotion) {
        setPromotionMoves(moves);
        promotionDialog.current.returnValue = '';
        promotionDialog.current.showModal();
      } else {
        playMove(moves[0]);
      }
      return;
    }

    setSelected(
      square !== selected && position.board[square]?.color === position.turn
        ? square
        : null,
    );
  }

  function handleBoardKey(event, square) {
    const direction = arrows[event.key];
    if (direction) {
      event.preventDefault();
      const next = offset(square, ...direction);
      if (next !== -1) {
        squares.current[next].focus();
      }
    } else if (event.key === 'Escape') {
      setSelected(null);
    }
  }

  function confirmPromotion(event) {
    const move = promotionMoves.find(
      (candidate) => candidate.promotion === event.currentTarget.returnValue,
    );
    setPromotionMoves([]);
    if (move) {
      playMove(move);
    }
  }

  function restart() {
    setPosition(createPosition());
    setLastMove(null);
    setSelected(null);
    setPromotionMoves([]);
  }

  const turn = position.turn === 'white' ? 'Ход белых.' : 'Ход чёрных.';
  const winner =
    position.turn === 'white' ? 'Победили чёрные.' : 'Победили белые.';
  const messages = {
    playing: turn,
    check: `${turn} Шах.`,
    checkmate: `Мат. ${winner}`,
    stalemate: 'Пат. Ничья.',
  };

  function renderSquare(piece, square) {
    const rank = rankOf(square);
    const file = fileOf(square);
    const move = movesBySquare.get(square);
    const coordinate = `${files[file]}${8 - rank}`;
    const movable =
      !gameOver &&
      piece?.color === position.turn &&
      legalMoves(position, square).length > 0;
    const label = piece
      ? `${coordinate} — ${pieceNames[piece.type]} (${piece.color === 'white' ? 'белые' : 'чёрные'})`
      : `${coordinate} — пустая клетка`;
    const classes = [
      'square',
      (rank + file) % 2 === 1 && 'dark',
      (square === lastMove?.from || square === lastMove?.to) && 'last-move',
      square === checkedKing && 'in-check',
      move && (piece || move.enPassantCapture !== undefined) && 'capture',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        key={square}
        ref={(element) => {
          squares.current[square] = element;
        }}
        type="button"
        className={classes}
        data-testid="chess-cell"
        data-rank={file === 0 ? 8 - rank : undefined}
        data-file={rank === 7 ? files[file] : undefined}
        tabIndex={square === tabStop ? 0 : -1}
        aria-pressed={square === selected}
        aria-label={move ? `${label}, доступный ход` : label}
        onClick={() => selectSquare(square)}
        onFocus={() => setTabStop(square)}
        onKeyDown={(event) => handleBoardKey(event, square)}
      >
        {piece && (
          <span
            className={`piece ${piece.color}`}
            data-testid="chess-piece"
            aria-hidden="true"
          >
            <span data-testid={movable ? 'movable-piece' : undefined}>
              {`${symbols[piece.type]}\uFE0E`}
            </span>
          </span>
        )}
        {move && (
          <span
            className="available-move"
            data-testid="available-move"
            aria-hidden="true"
          />
        )}
      </button>
    );
  }

  return (
    <>
      <header>
        <h1>Шахматы</h1>
        <button className="new-game" type="button" onClick={restart}>
          Новая партия
        </button>
      </header>
      <p className="status" role="status">
        {messages[status]}
      </p>
      <div
        className="board"
        data-testid="chess-board"
        role="group"
        aria-label="Шахматная доска"
        aria-describedby="board-hint"
      >
        {position.board.map(renderSquare)}
      </div>
      <p id="board-hint" className="board-hint">
        Выберите фигуру, затем подсвеченную клетку. По доске можно перемещаться
        клавишами со стрелками.
      </p>
      <dialog
        ref={promotionDialog}
        aria-labelledby="promotion-title"
        onClose={confirmPromotion}
      >
        <form method="dialog">
          <h2 id="promotion-title">Превращение пешки</h2>
          <p>Выберите новую фигуру.</p>
          <div className="promotion-options">
            {Object.entries(promotionOptions).map(([value, name]) => (
              <button key={value} type="submit" value={value}>
                {name}
              </button>
            ))}
          </div>
          <button type="submit" value="cancel" className="cancel">
            Отмена
          </button>
        </form>
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')).render(<ChessGame />);
