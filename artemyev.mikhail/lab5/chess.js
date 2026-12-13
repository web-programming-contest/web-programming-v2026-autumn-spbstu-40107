const rookDirections = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const bishopDirections = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const kingDirections = [...rookDirections, ...bishopDirections];
const knightDirections = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
const slidingDirections = {
  rook: rookDirections,
  bishop: bishopDirections,
  queen: kingDirections,
};
const promotionTypes = ['queen', 'rook', 'bishop', 'knight'];

function opposite(color) {
  return color === 'white' ? 'black' : 'white';
}

function rankOf(square) {
  return Math.floor(square / 8);
}

function fileOf(square) {
  return square % 8;
}

function offset(square, rankChange, fileChange) {
  const rank = rankOf(square) + rankChange;
  const file = fileOf(square) + fileChange;
  return rank >= 0 && rank < 8 && file >= 0 && file < 8 ? rank * 8 + file : -1;
}

function homeRankStart(color) {
  return color === 'white' ? 56 : 0;
}

function createPosition() {
  const board = Array(64).fill(null);
  const backRank = [
    'rook',
    'knight',
    'bishop',
    'queen',
    'king',
    'bishop',
    'knight',
    'rook',
  ];
  for (let file = 0; file < 8; file++) {
    board[file] = {type: backRank[file], color: 'black'};
    board[8 + file] = {type: 'pawn', color: 'black'};
    board[48 + file] = {type: 'pawn', color: 'white'};
    board[56 + file] = {type: backRank[file], color: 'white'};
  }

  return {
    board,
    turn: 'white',
    castling: {
      white: {kingSide: true, queenSide: true},
      black: {kingSide: true, queenSide: true},
    },
    enPassant: null,
  };
}

function isSquareAttacked(board, square, color) {
  function hasAttacker(rankChange, fileChange, type) {
    const piece = board[offset(square, rankChange, fileChange)];
    return piece?.color === color && piece.type === type;
  }

  const pawnRank = color === 'white' ? 1 : -1;
  if (hasAttacker(pawnRank, -1, 'pawn') || hasAttacker(pawnRank, 1, 'pawn')) {
    return true;
  }
  if (
    knightDirections.some(([rank, file]) => hasAttacker(rank, file, 'knight'))
  ) {
    return true;
  }
  if (kingDirections.some(([rank, file]) => hasAttacker(rank, file, 'king'))) {
    return true;
  }

  return kingDirections.some(([rank, file]) => {
    const type = rank === 0 || file === 0 ? 'rook' : 'bishop';
    for (
      let target = offset(square, rank, file);
      target !== -1;
      target = offset(target, rank, file)
    ) {
      const piece = board[target];
      if (piece) {
        return (
          piece.color === color &&
          (piece.type === type || piece.type === 'queen')
        );
      }
    }
    return false;
  });
}

function kingSquare(board, color) {
  return board.findIndex(
    (piece) => piece?.color === color && piece.type === 'king',
  );
}

function isInCheck(board, color) {
  return isSquareAttacked(board, kingSquare(board, color), opposite(color));
}

function canCapture(piece, color) {
  return piece && piece.color !== color && piece.type !== 'king';
}

function pawnMoves(position, from, color) {
  const {board, enPassant} = position;
  const direction = color === 'white' ? -1 : 1;
  const initialRank = color === 'white' ? 6 : 1;
  const finalRank = color === 'white' ? 0 : 7;
  const moves = [];

  function addMove(to) {
    if (rankOf(to) === finalRank) {
      for (const promotion of promotionTypes) {
        moves.push({from, to, promotion});
      }
    } else {
      moves.push({from, to});
    }
  }

  const oneStep = offset(from, direction, 0);
  if (oneStep !== -1 && board[oneStep] === null) {
    addMove(oneStep);
    const twoSteps = offset(from, direction * 2, 0);
    if (rankOf(from) === initialRank && board[twoSteps] === null) {
      addMove(twoSteps);
    }
  }

  for (const fileChange of [-1, 1]) {
    const to = offset(from, direction, fileChange);
    if (to === -1) {
      continue;
    }
    if (canCapture(board[to], color)) {
      addMove(to);
    } else if (to === enPassant && board[to] === null) {
      const captured = offset(from, 0, fileChange);
      const pawn = board[captured];
      if (pawn?.type === 'pawn' && pawn.color === opposite(color)) {
        moves.push({from, to, enPassantCapture: captured});
      }
    }
  }

  return moves;
}

function castlingMoves(position, from, color) {
  const {board, castling} = position;
  const home = homeRankStart(color);
  if (from !== home + 4 || isInCheck(board, color)) {
    return [];
  }

  const moves = [];
  const sides = [
    {
      right: 'kingSide',
      rookFile: 7,
      empty: [5, 6],
      through: [5, 6],
      target: 6,
      rookTarget: 5,
    },
    {
      right: 'queenSide',
      rookFile: 0,
      empty: [1, 2, 3],
      through: [3, 2],
      target: 2,
      rookTarget: 3,
    },
  ];
  for (const side of sides) {
    const rookFrom = home + side.rookFile;
    const rook = board[rookFrom];
    if (
      castling[color][side.right] &&
      rook?.type === 'rook' &&
      rook.color === color &&
      side.empty.every((file) => board[home + file] === null) &&
      side.through.every(
        (file) => !isSquareAttacked(board, home + file, opposite(color)),
      )
    ) {
      moves.push({
        from,
        to: home + side.target,
        castle: {rookFrom, rookTo: home + side.rookTarget},
      });
    }
  }

  return moves;
}

function pieceMoves(position, from) {
  const {board} = position;
  const {type, color} = board[from];
  if (type === 'pawn') {
    return pawnMoves(position, from, color);
  }

  const moves = [];
  const slides = slidingDirections[type];
  const directions =
    slides || (type === 'knight' ? knightDirections : kingDirections);
  for (const [rank, file] of directions) {
    for (
      let to = offset(from, rank, file);
      to !== -1;
      to = offset(to, rank, file)
    ) {
      const occupant = board[to];
      if (occupant === null || canCapture(occupant, color)) {
        moves.push({from, to});
      }
      if (occupant || !slides) {
        break;
      }
    }
  }

  if (type === 'king') {
    moves.push(...castlingMoves(position, from, color));
  }
  return moves;
}

function applyMove(position, move) {
  const {from, to, promotion, enPassantCapture, castle} = move;
  const board = [...position.board];
  const piece = board[from];
  const capturedPiece = board[to];
  const castling = {
    white: {...position.castling.white},
    black: {...position.castling.black},
  };

  board[from] = null;
  board[to] = promotion ? {color: piece.color, type: promotion} : piece;
  if (enPassantCapture !== undefined) {
    board[enPassantCapture] = null;
  }
  if (castle) {
    board[castle.rookTo] = board[castle.rookFrom];
    board[castle.rookFrom] = null;
  }

  function revokeRookRight(rook, square) {
    const home = homeRankStart(rook.color);
    if (square === home) {
      castling[rook.color].queenSide = false;
    }
    if (square === home + 7) {
      castling[rook.color].kingSide = false;
    }
  }

  if (piece.type === 'king') {
    castling[piece.color] = {kingSide: false, queenSide: false};
  } else if (piece.type === 'rook') {
    revokeRookRight(piece, from);
  }
  if (capturedPiece?.type === 'rook') {
    revokeRookRight(capturedPiece, to);
  }

  const enPassant =
    piece.type === 'pawn' && Math.abs(to - from) === 16
      ? (from + to) / 2
      : null;
  return {board, turn: opposite(piece.color), castling, enPassant};
}

function legalMoves(position, from) {
  const {board, turn} = position;
  if (board[from]?.color !== turn) {
    return [];
  }

  // Пробуем каждый ход на копии доски и исключаем ходы, оставляющие своего короля под шахом.
  return pieceMoves(position, from).filter(
    (move) => !isInCheck(applyMove(position, move).board, turn),
  );
}

function positionStatus(position) {
  const check = isInCheck(position.board, position.turn);
  const hasMove = position.board.some(
    (_, square) => legalMoves(position, square).length > 0,
  );
  if (hasMove) {
    return check ? 'check' : 'playing';
  }
  return check ? 'checkmate' : 'stalemate';
}

export {
  applyMove,
  createPosition,
  fileOf,
  kingSquare,
  legalMoves,
  offset,
  positionStatus,
  rankOf,
};
