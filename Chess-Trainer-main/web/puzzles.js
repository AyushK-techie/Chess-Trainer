// fen, answer (from-square + to-square), theme (just a label), depth (moves to mate, 0 = not a mate puzzle)
const PUZZLES = [
  { fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", answer: "d1d8", theme: "Back rank mate", depth: 1 },
  { fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1", answer: "h5f7", theme: "Weak square mate", depth: 1 },
  { fen: "r3k3/8/8/3N4/8/8/5PPP/6K1 w - - 0 1", answer: "d5c7", theme: "Fork", depth: 0 },
  { fen: "4k3/1p6/2n5/1B6/3P4/8/8/4K3 w - - 0 1", answer: "d4d5", theme: "Pin", depth: 0 },
  { fen: "2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1", answer: "d2d8", theme: "Mate in 2", depth: 2 },
];
if (typeof module !== "undefined") module.exports = { PUZZLES };
