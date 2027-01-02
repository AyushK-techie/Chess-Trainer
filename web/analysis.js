// Game analysis with the Stockfish engine (loaded from cdnjs, needs internet).
const ENGINE_URL = "https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js";
const quick = {};    // our own rough scores, used until Stockfish answers
const scores = {};   // position text -> { score (White's view), best move }
let engine = null, waiting = [], busy = null, latest = 0;

// Turn our board back into the FEN text that Stockfish understands.
function toFen(p) {
  const rows = p.board.map(row => row.join("").replace(/\.+/g, dots => dots.length));
  const passant = p.enPassant ? nameOf(p.enPassant) : "-";
  return rows.join("/") + " " + p.turn + " " + (p.castling || "-") + " " + passant + " 0 1";
}

function startEngine() {
  try {
    const code = 'importScripts("' + ENGINE_URL + '");';
    engine = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    engine.onmessage = event => readLine(String(event.data));
    engine.onerror = () => { engine = null; };
  } catch (error) {
    engine = null;
  }
}

function readLine(line) {
  if (!busy) return;
  const found = line.match(/score (cp|mate) (-?\d+)/);
  if (found) {
    let value = Number(found[2]);
    // A mate counts as a huge score. "mate 0" means this side is already mated.
    if (found[1] === "mate") value = value > 0 ? 10000 - value : -10000 - value;
    busy.score = busy.fen.includes(" w ") ? value : -value;
    busy.mate = found[1] === "mate" ? Math.abs(Number(found[2])) : null;
  }
  if (line.startsWith("bestmove")) {
    scores[busy.fen] = { score: busy.score || 0, mate: busy.mate, best: line.split(" ")[1] };
    busy = null;
    nextJob();
    showAnalysis();
  }
}

// A rough score of our own: count the pieces and the best capture available.
function count(p) {
  const moves = legalMoves(p);
  const sign = p.turn === "w" ? 1 : -1;
  if (moves.length === 0) return inCheck(p, p.turn) ? -10000 * sign : 0;
  let total = 0;
  for (const piece of p.board.flat()) {
    if (piece === "." || piece.toLowerCase() === "k") continue;
    total += (colorOf(piece) === "w" ? 100 : -100) * VALUE[piece.toLowerCase()];
  }
  let gain = 0;
  for (const move of moves) {
    const victim = pieceAt(p, move.to);
    if (victim === ".") continue;
    let win = VALUE[victim.toLowerCase()];
    if (isAttacked(p, move.to, p.turn === "w" ? "b" : "w")) win -= VALUE[pieceAt(p, move.from).toLowerCase()];
    gain = Math.max(gain, 100 * win);
  }
  return total + sign * (gain + moves.length);
}

function estimate(p) {
  const sign = p.turn === "w" ? 1 : -1;
  let best = "", top = -Infinity;
  for (const move of legalMoves(p)) {
    const value = count(makeMove(p, move)) * sign;
    if (value > top) { top = value; best = nameOf(move.from) + nameOf(move.to); }
  }
  return { score: best ? top * sign : count(p), mate: best ? null : 0, best: best };
}

// Stockfish looks at one position at a time.
function nextJob() {
  if (!engine || busy || waiting.length === 0) return;
  busy = { fen: waiting.shift() };
  engine.postMessage("position fen " + busy.fen);
  engine.postMessage("go depth 12");
}

// Compare the position before and after a move, like chess.com labels.
function judge(before, move, after) {
  // Compare two scores from the same source only.
  const both = scores[toFen(before)] && scores[toFen(after)];
  const from = both ? scores : quick;
  const a = from[toFen(before)], b = from[toFen(after)];
  if (!a || !b) return "";
  if (a.best.startsWith(nameOf(move.from) + nameOf(move.to))) return "★ Best";
  const sign = before.turn === "w" ? 1 : -1;
  const lost = (a.score - b.score) * sign;
  if (lost < 50) return "Good";
  if (lost < 100) return "?! Inaccuracy";
  if (lost < 250) return "? Mistake";
  return "?? Blunder";
}

function showAnalysis() {
  const positions = history.map(h => h.pos).concat([pos]);
  for (const p of positions) {
    const fen = toFen(p);
    if (!quick[fen]) quick[fen] = estimate(p);
    if (!scores[fen] && !waiting.includes(fen) && !(busy && busy.fen === fen)) waiting.push(fen);
  }
  nextJob();

  // The bar: the white part grows when White is doing better.
  const fen = toFen(pos);
  const now = scores[fen] || quick[fen];
  if (now) {
    const percent = 100 / (1 + Math.pow(10, -now.score / 400));
    $("white").style.height = percent + "%";
    $("bar").style.transform = flipped ? "rotate(180deg)" : "";
    const who = now.score >= 0 ? "White" : "Black";
    if (now.mate === 0) $("score").textContent = "Checkmate";
    else if (now.mate) $("score").textContent = who + " has mate in " + now.mate;
    else $("score").textContent = "Score: " + (now.score > 0 ? "+" : "") + (now.score / 100).toFixed(1);
    $("score").textContent += scores[fen] ? " (Stockfish)" : " (quick estimate)";
  }

  $("moves").textContent = moveList.map((text, i) =>
    text + " " + judge(history[i].pos, history[i].move, positions[i + 1])).join("   ") || "No moves yet.";
}

startEngine();
