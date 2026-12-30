// The whole website: draw the board, handle clicks, run the three modes.
const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const $ = id => document.getElementById(id);

let mode = "puzzle";      // "puzzle", "two" or "computer"
let number = 0;           // which puzzle we are on
let pos, picked, history, moveList, flipped = false;
let solved, hints, time, timer;

function say(text) { $("msg").textContent = text; }

function start() {
  clearTimeout(timer);
  const puzzle = PUZZLES[number];
  pos = newPosition(mode === "puzzle" ? puzzle.fen : START);
  picked = null;
  history = [];
  moveList = [];
  solved = false;
  hints = 0;
  time = { w: 600, b: 600 };  // 10 minutes each
  for (const id of ["puzzle", "two", "computer"]) $(id).classList.toggle("on", id === mode);
  $("hint").hidden = $("next").hidden = mode !== "puzzle";
  if (mode === "puzzle") say("Puzzle " + (number + 1) + " of " + PUZZLES.length + ": " + puzzle.theme + ". Your move.");
  else say("White to move.");
  draw();
}

function draw() {
  $("board").innerHTML = "";
  const moves = legalMoves(pos);
  const last = history.length ? history[history.length - 1].move : null;
  for (let i = 0; i < 64; i++) {
    const n = flipped ? 63 - i : i;
    const r = Math.floor(n / 8), c = n % 8;
    const piece = pos.board[r][c];
    const square = document.createElement("div");
    square.className = "sq " + ((r + c) % 2 === 0 ? "light" : "dark");
    square.dataset.name = nameOf([r, c]);
    if (picked && picked[0] === r && picked[1] === c) square.classList.add("picked");
    if (last && nameOf(last.to) === nameOf([r, c])) square.classList.add("last");
    for (const move of moves) {
      if (picked && sameSquare(move.from, picked) && sameSquare(move.to, [r, c])) square.classList.add("target");
    }
    if (piece !== ".") {
      const icon = document.createElement("span");
      icon.className = colorOf(piece);
      icon.textContent = GLYPH[piece.toLowerCase()] + "\uFE0E";
      square.appendChild(icon);
    }
    square.onclick = () => click([r, c]);
    $("board").appendChild(square);
  }
  $("moves").textContent = moveList.join("   ") || "No moves yet.";
  showClocks();
}

function showClocks() {
  const show = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  $("clocks").textContent = mode === "puzzle" ? "" : "White " + show(time.w) + "  |  Black " + show(time.b);
}

function isOver() {
  return legalMoves(pos).length === 0 || time.w === 0 || time.b === 0 || drawReason() !== "";
}

// Draws other than stalemate.
function drawReason() {
  const key = p => JSON.stringify([p.board, p.turn, p.castling, p.enPassant]);
  let repeats = 1, quiet = 0;
  for (const old of history) {
    if (key(old.pos) === key(pos)) repeats++;
    quiet = old.quiet ? quiet + 1 : 0;
  }
  if (repeats >= 3) return "Draw: the same position happened three times.";
  if (quiet >= 100) return "Draw: 50 moves without a capture or pawn move.";
  if (pos.board.flat().filter(p => p !== ".").length === 2) return "Draw: only the kings are left.";
  return "";
}

function play(move) {
  const piece = pieceAt(pos, move.from).toLowerCase();
  const capture = pieceAt(pos, move.to) !== ".";
  history.push({ pos: pos, move: move, quiet: piece !== "p" && !capture });
  const step = Math.floor(moveList.length / 2) + 1;
  const text = nameOf(move.from) + (capture ? "x" : "-") + nameOf(move.to);
  moveList.push((moveList.length % 2 === 0 ? step + ". " : "") + text);
  pos = makeMove(pos, move);
  picked = null;

  const side = pos.turn === "w" ? "White" : "Black";
  const check = inCheck(pos, pos.turn);
  if (legalMoves(pos).length === 0) {
    say(check ? "Checkmate! " + (side === "White" ? "Black" : "White") + " wins." : "Stalemate. It is a draw.");
  } else {
    say(drawReason() || side + " to move." + (check ? " Check!" : ""));
  }
  draw();
}

function click(square) {
  if (solved || isOver() || (mode === "computer" && pos.turn === "b")) return;
  if (colorOf(pieceAt(pos, square)) === pos.turn) {
    picked = square;
    draw();
    return;
  }
  if (!picked) return;
  let move = null;
  for (const m of legalMoves(pos)) {
    const promoOk = m.promo === "" || m.promo === $("promo").value;
    if (sameSquare(m.from, picked) && sameSquare(m.to, square) && promoOk) move = m;
  }
  picked = null;
  if (!move) { draw(); return; }

  if (mode === "puzzle") {
    checkAnswer(move);
  } else {
    play(move);
    if (mode === "computer" && !isOver()) timer = setTimeout(computerMove, 500);
  }
}

function checkAnswer(move) {
  const puzzle = PUZZLES[number];
  const same = nameOf(move.from) + nameOf(move.to) === puzzle.answer;
  if (same || (puzzle.depth > 0 && moveForcesMate(pos, move, puzzle.depth))) {
    play(move);
    solved = true;
    say("Well done! Press Next puzzle.");
  } else {
    say(whyWrong(pos, move));
    draw();
  }
}

// A beginner-level opponent: mate if it can, else grab material and stay safe.
function computerMove() {
  let best = null, bestScore = -Infinity;
  for (const move of legalMoves(pos)) {
    const after = makeMove(pos, move);
    const victim = pieceAt(pos, move.to);
    let score = Math.random();
    if (victim !== ".") score += 10 * VALUE[victim.toLowerCase()];
    if (isAttacked(after, move.to, after.turn)) score -= 10 * VALUE[pieceAt(after, move.to).toLowerCase()];
    if (moveForcesMate(pos, move, 1)) score += 10000;
    else if (legalMoves(after).some(reply => moveForcesMate(after, reply, 1))) score -= 5000;
    if (score > bestScore) { best = move; bestScore = score; }
  }
  play(best);
}

function undo() {
  clearTimeout(timer);
  if (history.length === 0) return;
  // Against the computer, go back to your own turn.
  do {
    pos = history.pop().pos;
    moveList.pop();
  } while (mode === "computer" && pos.turn === "b");
  picked = null;
  solved = false;
  say("Move taken back.");
  draw();
}

function hint() {
  const answer = PUZZLES[number].answer;
  if (solved) return;
  hints++;
  if (hints === 1) say("Think about: " + PUZZLES[number].theme);
  else if (hints === 2) say("Try moving your " + describe(pos, toSquare(answer.slice(0, 2))));
  else say("The answer is " + answer.slice(0, 2) + " to " + answer.slice(2));
}

// The clock runs only after the first move.
setInterval(() => {
  if (mode === "puzzle" || history.length === 0 || isOver()) return;
  time[pos.turn]--;
  if (time[pos.turn] === 0) say("Time is up! " + (pos.turn === "w" ? "Black" : "White") + " wins.");
  showClocks();
}, 1000);

for (const id of ["puzzle", "two", "computer"]) $(id).onclick = () => { mode = id; start(); };
$("new").onclick = start;
$("undo").onclick = undo;
$("hint").onclick = hint;
$("next").onclick = () => { number = (number + 1) % PUZZLES.length; start(); };
$("flip").onclick = () => { flipped = !flipped; draw(); };
start();
