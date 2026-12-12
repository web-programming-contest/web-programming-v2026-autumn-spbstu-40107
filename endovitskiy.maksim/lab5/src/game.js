export const WIDTH = 10;
export const HEIGHT = 20;

// Квадратные матрицы задают ось поворота, точки обозначают пустые клетки.
const shapes = {
  I: ['....', 'IIII', '....', '....'],
  J: ['J..', 'JJJ', '...'],
  L: ['..L', 'LLL', '...'],
  O: ['OO', 'OO'],
  S: ['.SS', 'SS.', '...'],
  T: ['.T.', 'TTT', '...'],
  Z: ['ZZ.', '.ZZ', '...'],
};
const types = Object.keys(shapes);
const linePoints = [0, 100, 300, 500, 800];

export function randomType() {
  return types[Math.floor(Math.random() * types.length)];
}

const emptyRow = () => Array(WIDTH).fill('.');

function spawn(type) {
  const shape = shapes[type];
  return {shape, x: Math.floor((WIDTH - shape.length) / 2), y: 0};
}

export function newGame(type, next) {
  return {
    board: Array.from({length: HEIGHT}, emptyRow),
    piece: spawn(type),
    next,
    score: 0,
    lines: 0,
    elapsed: 0,
    status: 'playing',
  };
}

export function level(game) {
  return (
    1 + Math.max(Math.floor(game.lines / 10), Math.floor(game.elapsed / 60000))
  );
}

export function fallDelay(game) {
  return Math.max(100, Math.round(850 * 0.85 ** (level(game) - 1)));
}

function cells(piece) {
  const result = [];
  piece.shape.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] !== '.') {
        result.push({x: piece.x + dx, y: piece.y + dy, type: row[dx]});
      }
    }
  });
  return result;
}

function fits(board, piece) {
  return cells(piece).every(({x, y}) => board[y]?.[x] === '.');
}

export function visibleBoard(game) {
  const board = game.board.map((row) => [...row]);
  if (game.status !== 'over') {
    for (const {x, y, type} of cells(game.piece)) {
      board[y][x] = type;
    }
  }
  return board;
}

export function preview(type) {
  return shapes[type].filter((row) => /[^.]/.test(row));
}

function settle(game, next) {
  const filled = visibleBoard(game);
  const remaining = filled.filter((row) => row.includes('.'));
  const cleared = HEIGHT - remaining.length;
  const board = [...Array.from({length: cleared}, emptyRow), ...remaining];
  const piece = spawn(game.next);
  return {
    ...game,
    board,
    piece,
    next,
    lines: game.lines + cleared,
    score: game.score + linePoints[cleared] * level(game),
    status: fits(board, piece) ? 'playing' : 'over',
  };
}

export function advance(game, action) {
  if (action.type === 'restart') {
    return newGame(action.first, action.next);
  }
  if (action.type === 'pause' && game.status !== 'over') {
    return {...game, status: game.status === 'paused' ? 'playing' : 'paused'};
  }
  if (game.status !== 'playing') {
    return game;
  }
  const piece = game.piece;
  if (action.type === 'rotate') {
    const rotated = piece.shape.map((_, x) =>
      piece.shape
        .map((row) => row[x])
        .reverse()
        .join(''),
    );
    // Небольшой сдвиг позволяет повернуть длинную фигуру рядом со стеной.
    for (const dx of [0, -1, 1, -2, 2]) {
      const candidate = {...piece, x: piece.x + dx, shape: rotated};
      if (fits(game.board, candidate)) {
        return {...game, piece: candidate};
      }
    }
    return game;
  }
  if (action.type === 'left' || action.type === 'right') {
    const candidate = {
      ...piece,
      x: piece.x + (action.type === 'left' ? -1 : 1),
    };
    return fits(game.board, candidate) ? {...game, piece: candidate} : game;
  }
  if (action.type === 'tick' || action.type === 'down') {
    const candidate = {...piece, y: piece.y + 1};
    const timed =
      action.type === 'tick'
        ? {...game, elapsed: game.elapsed + fallDelay(game)}
        : game;
    return fits(game.board, candidate)
      ? {...timed, piece: candidate}
      : settle(timed, action.next);
  }
  return game;
}
