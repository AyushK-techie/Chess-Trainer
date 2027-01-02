// fen, answer (from-square + to-square), theme (just a label), depth (moves to mate, 0 = not a mate puzzle)
// easiest first, hardest last
const PUZZLES = [
  { fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", answer: "d1d8", theme: "Back rank mate", depth: 1 },
  { fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1", answer: "h5f7", theme: "Weak square mate", depth: 1 },
  { fen: "1k6/pp1R4/Q7/8/8/6K1/8/8 w - - 0 1", answer: "a6b7", theme: "Mate in 1", depth: 1 },
  { fen: "7k/6pp/N5p1/8/8/5R2/5K2/8 w - - 0 1", answer: "f3f8", theme: "Mate in 1", depth: 1 },
  { fen: "k7/pp6/8/7R/1r6/8/8/KB6 w - - 0 1", answer: "h5h8", theme: "Mate in 1", depth: 1 },
  { fen: "3k4/Q2pp3/2p2r2/8/8/4K2N/8/8 w - - 0 1", answer: "a7b8", theme: "Mate in 1", depth: 1 },
  { fen: "k2rn3/pp1Q4/8/B7/8/6K1/8/8 w - - 0 1", answer: "d7d8", theme: "Mate in 1", depth: 1 },
  { fen: "5k2/4ppp1/8/3R4/2N1bq2/8/3R4/2K5 w - - 0 1", answer: "d5d8", theme: "Mate in 1", depth: 1 },
  { fen: "r3k3/8/8/3N4/8/8/5PPP/6K1 w - - 0 1", answer: "d5c7", theme: "Fork", depth: 0, line: ["e8d7", "c7a8"] },
  { fen: "4k3/1p6/2n5/1B6/3P4/8/8/4K3 w - - 0 1", answer: "d4d5", theme: "Pin", depth: 0, line: ["e8e7", "d5c6"] },
  { fen: "2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1", answer: "d2d8", theme: "Mate in 2", depth: 2 },
  { fen: "7k/8/6pp/8/8/5R2/5R2/K7 w - - 0 1", answer: "f3f8", theme: "Mate in 2", depth: 2 },
  { fen: "1k6/1p6/1p6/B5Q1/8/8/8/3K4 w - - 0 1", answer: "a5b6", theme: "Mate in 2", depth: 2 },
  { fen: "7k/6Np/6pp/8/8/2K5/Q7/8 w - - 0 1", answer: "a2f7", theme: "Mate in 2", depth: 2 },
  { fen: "k7/1p6/1p1r4/2B5/8/1K6/8/1R4R1 w - - 0 1", answer: "c5d6", theme: "Mate in 2", depth: 2 },
  { fen: "1k6/p1p5/2p4n/4Q3/6R1/1K6/8/8 w - - 0 1", answer: "g4b4", theme: "Mate in 2", depth: 2 },
  { fen: "6k1/7p/4N1pp/6B1/8/2R5/7K/8 w - - 0 1", answer: "c3f3", theme: "Mate in 2", depth: 2 },
  { fen: "6kr/5p2/5b1p/7N/8/1KQ5/8/8 w - - 0 1", answer: "c3f6", theme: "Mate in 2", depth: 2 },
  { fen: "4k3/8/4p3/8/8/5R1R/7K/8 w - - 0 1", answer: "h3h7", theme: "Mate in 3", depth: 3 },
  { fen: "1k6/2p5/p7/8/N7/5K2/8/2Q5 w - - 0 1", answer: "c1c6", theme: "Mate in 3", depth: 3 },
];
if (typeof module !== "undefined") module.exports = { PUZZLES };
