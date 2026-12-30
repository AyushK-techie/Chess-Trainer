// Chess rules and tactic checks. Same logic as chess_rules.py and tactics.py.
const FILES = "abcdefgh";
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const SLIDERS = { r: STRAIGHT, b: DIAGONAL, q: STRAIGHT.concat(DIAGONAL) };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const WORD = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

function toSquare(text) { return [8 - Number(text[1]), FILES.indexOf(text[0])]; }
function nameOf(sq) { return FILES[sq[1]] + (8 - sq[0]); }
function onBoard(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
function colorOf(piece) {
  if (piece === ".") return null;
  return piece === piece.toUpperCase() ? "w" : "b";
}
function other(side) { return side === "w" ? "b" : "w"; }

function newPosition(fen) {
  const parts = fen.split(" ");
  const board = parts[0].split("/").map(text => {
    let row = [];
    for (const ch of text) {
      if (ch >= "1" && ch <= "8") row = row.concat(Array(Number(ch)).fill("."));
      else row.push(ch);
    }
    return row;
  });
  return { board, turn: parts[1], castling: parts[2],
           enPassant: parts[3] === "-" ? null : toSquare(parts[3]) };
}

function sameSquare(a, b) { return a && b && a[0] === b[0] && a[1] === b[1]; }

// Squares that the piece on (row, col) attacks.
function targets(pos, row, col) {
  const piece = pos.board[row][col];
  const kind = piece.toLowerCase();
  const found = [];
  if (SLIDERS[kind]) {
    for (const [dr, dc] of SLIDERS[kind]) {
      let r = row + dr, c = col + dc;
      while (onBoard(r, c)) {
        found.push([r, c]);
        if (pos.board[r][c] !== ".") break;
        r += dr; c += dc;
      }
    }
    return found;
  }
  let steps;
  if (kind === "n") steps = KNIGHT;
  else if (kind === "k") steps = STRAIGHT.concat(DIAGONAL);
  else { const f = piece === "P" ? -1 : 1; steps = [[f, -1], [f, 1]]; }
  for (const [dr, dc] of steps) {
    if (onBoard(row + dr, col + dc)) found.push([row + dr, col + dc]);
  }
  return found;
}

function isAttacked(pos, square, by) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (colorOf(pos.board[r][c]) === by &&
          targets(pos, r, c).some(t => sameSquare(t, square))) return true;
    }
  }
  return false;
}

function inCheck(pos, side) {
  const king = side === "w" ? "K" : "k";
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (pos.board[r][c] === king) return isAttacked(pos, [r, c], other(side));
    }
  }
  return false;
}

function castleMoves(pos) {
  const row = pos.turn === "w" ? 7 : 0;
  const king = pos.turn === "w" ? "K" : "k";
  const rook = pos.turn === "w" ? "R" : "r";
  if (pos.board[row][4] !== king || inCheck(pos, pos.turn)) return [];
  const moves = [];
  const sides = [["K", 7, [5, 6], 5, 6], ["Q", 0, [1, 2, 3], 3, 2]];
  for (let [letter, rookCol, empty, passes, lands] of sides) {
    if (pos.turn === "b") letter = letter.toLowerCase();
    if (pos.castling.includes(letter) && pos.board[row][rookCol] === rook &&
        empty.every(c => pos.board[row][c] === ".") &&
        !isAttacked(pos, [row, passes], other(pos.turn))) {
      moves.push({ from: [row, 4], to: [row, lands], promo: "" });
    }
  }
  return moves;
}

// All moves, before checking that our own king is safe.
function pseudoMoves(pos) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = pos.board[r][c];
      if (colorOf(piece) !== pos.turn) continue;
      if (piece.toLowerCase() === "p") {
        const f = piece === "P" ? -1 : 1;
        const ends = [];
        if (pos.board[r + f][c] === ".") {
          ends.push([r + f, c]);
          const startRow = piece === "P" ? 6 : 1;
          if (r === startRow && pos.board[r + 2 * f][c] === ".") ends.push([r + 2 * f, c]);
        }
        for (const end of targets(pos, r, c)) {
          const enemy = colorOf(pos.board[end[0]][end[1]]) === other(pos.turn);
          if (enemy || sameSquare(end, pos.enPassant)) ends.push(end);
        }
        for (const end of ends) {
          if (end[0] === 0 || end[0] === 7) {
            for (const p of "qrbn") moves.push({ from: [r, c], to: end, promo: p });
          } else moves.push({ from: [r, c], to: end, promo: "" });
        }
      } else {
        for (const end of targets(pos, r, c)) {
          if (colorOf(pos.board[end[0]][end[1]]) !== pos.turn) {
            moves.push({ from: [r, c], to: end, promo: "" });
          }
        }
      }
    }
  }
  return moves.concat(castleMoves(pos));
}

// Returns a new position. The old one is not changed.
function makeMove(pos, move) {
  const [r1, c1] = move.from, [r2, c2] = move.to;
  const board = pos.board.map(row => row.slice());
  let piece = board[r1][c1];
  board[r1][c1] = ".";
  if (piece.toLowerCase() === "p" && sameSquare(move.to, pos.enPassant)) board[r1][c2] = ".";
  if (move.promo) piece = piece === piece.toUpperCase() ? move.promo.toUpperCase() : move.promo;
  board[r2][c2] = piece;
  if (piece.toLowerCase() === "k" && Math.abs(c2 - c1) === 2) {  // move the rook too
    const [oldCol, newCol] = c2 === 6 ? [7, 5] : [0, 3];
    board[r1][newCol] = board[r1][oldCol];
    board[r1][oldCol] = ".";
  }
  const lost = { "7,4": "KQ", "0,4": "kq", "7,7": "K", "7,0": "Q", "0,7": "k", "0,0": "q" };
  const gone = (lost[r1 + "," + c1] || "") + (lost[r2 + "," + c2] || "");
  const castling = pos.castling.split("").filter(x => !gone.includes(x) && x !== "-").join("");
  const double = piece.toLowerCase() === "p" && Math.abs(r2 - r1) === 2;
  return { board, castling, turn: other(pos.turn),
           enPassant: double ? [(r1 + r2) / 2, c1] : null };
}

function legalMoves(pos) {
  return pseudoMoves(pos).filter(m => !inCheck(makeMove(pos, m), pos.turn));
}

// ---- tactics ----
function pieceAt(pos, sq) { return pos.board[sq[0]][sq[1]]; }
function describe(pos, sq) { return WORD[pieceAt(pos, sq).toLowerCase()] + " on " + nameOf(sq); }

function moveForcesMate(pos, move, depth) {
  const after = makeMove(pos, move);
  const replies = legalMoves(after);
  if (replies.length === 0) return inCheck(after, after.turn);  // mate, not stalemate
  if (depth === 1) return false;
  return replies.every(r => canForceMate(makeMove(after, r), depth - 1));
}

function canForceMate(pos, depth) {
  return legalMoves(pos).some(m => moveForcesMate(pos, m, depth));
}

// Pieces of `side` that the opponent can win by capturing.
function hanging(pos, side) {
  const enemyView = Object.assign({}, pos, { turn: other(side), enPassant: null });
  const found = [];
  for (const move of legalMoves(enemyView)) {
    const victim = pieceAt(pos, move.to);
    if (colorOf(victim) !== side || found.some(s => sameSquare(s, move.to))) continue;
    const attacker = pieceAt(pos, move.from);
    const cheaper = VALUE[attacker.toLowerCase()] < VALUE[victim.toLowerCase()];
    if (cheaper || !isAttacked(pos, move.to, side)) found.push(move.to);
  }
  return found;
}

function whyWrong(pos, move) {
  const after = makeMove(pos, move);
  const replies = legalMoves(after);
  if (replies.length === 0 && !inCheck(after, after.turn)) {
    return "Careful, that is stalemate, so the game ends in a draw.";
  }
  if (replies.some(r => moveForcesMate(after, r, 1))) {
    return "Watch out, your opponent can now checkmate you in one move.";
  }
  const loose = hanging(after, pos.turn);
  if (loose.length > 0) {
    return "Your " + describe(after, loose[0]) + " can now be captured for free or cheaply.";
  }
  return "That move is safe, but there is a stronger one. Try again!";
}

if (typeof module !== "undefined") {
  module.exports = { newPosition, legalMoves, makeMove, moveForcesMate, inCheck, whyWrong, nameOf };
}
