// Run with: node test_web.js
const c = require("./chess.js");
function count(pos, depth) {
  if (depth === 0) return 1;
  return c.legalMoves(pos).reduce((sum, m) => sum + count(c.makeMove(pos, m), depth - 1), 0);
}
const start = c.newPosition("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
const hard = c.newPosition("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
console.log(count(start, 3) === 8902 ? "start ok" : "start WRONG");
console.log(count(hard, 2) === 2039 ? "hard ok" : "hard WRONG");
const { PUZZLES } = require("./puzzles.js");
PUZZLES.forEach((p, i) => {
  const pos = c.newPosition(p.fen);
  const move = c.legalMoves(pos).find(m => c.nameOf(m.from) + c.nameOf(m.to) === p.answer);
  const ok = move && (p.depth === 0 || c.moveForcesMate(pos, move, p.depth));
  console.log("puzzle", i + 1, ok ? "ok" : "WRONG");
});
