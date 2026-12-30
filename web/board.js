// The board on screen. It draws a position, handles clicks and keeps a history.
// It knows nothing about puzzles: it just reports "from, to" to whoever is listening.
const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

function createBoard(div, onAttempt) {
  const board = { pos: null, picked: null, history: [] };

  board.setPosition = function (fen) {
    board.pos = newPosition(fen);
    board.picked = null;
    board.history = [];
    board.draw();
  };

  // Play a legal move and remember the position before it.
  board.play = function (move) {
    board.history.push(board.pos);
    board.pos = makeMove(board.pos, move);
    board.picked = null;
    board.draw();
  };

  board.undo = function () {
    if (board.history.length > 0) board.pos = board.history.pop();
    board.picked = null;
    board.draw();
  };

  // Every square is named like "e4" (set once in draw), so clicks only deal with names.
  board.click = function (squareName) {
    const square = toSquare(squareName);
    if (colorOf(pieceAt(board.pos, square)) === board.pos.turn) {
      board.picked = square;
      board.draw();
    } else if (board.picked) {
      const from = board.picked;
      board.picked = null;
      onAttempt(from, square);
      board.draw();
    }
  };

  board.draw = function () {
    div.innerHTML = "";
    const moves = board.picked
      ? legalMoves(board.pos).filter(m => sameSquare(m.from, board.picked)) : [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board.pos.board[r][c];
        const square = document.createElement("div");
        square.className = "sq " + ((r + c) % 2 === 0 ? "light" : "dark");
        square.dataset.name = nameOf([r, c]);
        if (sameSquare(board.picked, [r, c])) square.classList.add("picked");
        if (moves.some(m => sameSquare(m.to, [r, c]))) square.classList.add("target");
        if (piece !== ".") {
          const icon = document.createElement("span");
          icon.className = colorOf(piece);
          icon.textContent = GLYPH[piece.toLowerCase()] + "\uFE0E";  // text, not emoji
          square.appendChild(icon);
        }
        square.onclick = () => board.click(square.dataset.name);
        div.appendChild(square);
      }
    }
  };

  return board;
}
