// Runs the puzzles: checks answers, gives hints, moves to the next one.
// It uses the board and the rules, but draws nothing itself.
function createRunner(puzzles, board, say) {
  const runner = { index: 0, solved: false, hintsUsed: 0 };

  function current() { return puzzles[runner.index]; }

  runner.load = function () {
    board.setPosition(current().fen);
    runner.solved = false;
    runner.hintsUsed = 0;
    say("Find the best move. (" + (runner.index + 1) + " of " + puzzles.length + ", " + current().theme + ")");
  };

  function isSolution(move) {
    const puzzle = current();
    const sameAsAnswer = nameOf(move.from) + nameOf(move.to) === puzzle.answer;
    // A mate puzzle also accepts any other move that forces mate in time.
    return sameAsAnswer || (puzzle.depth > 0 && moveForcesMate(board.pos, move, puzzle.depth));
  }

  // The only path for a move: used by clicks now, drag and drop later.
  runner.attempt = function (from, to) {
    if (runner.solved) return;
    const move = legalMoves(board.pos).find(m =>
      sameSquare(m.from, from) && sameSquare(m.to, to) && (m.promo === "" || m.promo === "q"));
    if (!move) return;
    if (isSolution(move)) {
      board.play(move);
      runner.solved = true;
      say("Correct! Press Next puzzle.");
    } else {
      say(whyWrong(board.pos, move));
    }
  };

  runner.hint = function () {
    const answer = current().answer;
    runner.hintsUsed++;
    if (runner.hintsUsed === 1) say("Theme: " + current().theme);
    else if (runner.hintsUsed === 2) say("Move your " + describe(board.pos, toSquare(answer.slice(0, 2))));
    else say("The answer is " + answer.slice(0, 2) + " to " + answer.slice(2));
  };

  runner.retry = function () { if (runner.solved) { board.undo(); runner.solved = false; say("Try again."); } };
  runner.next = function () { runner.index = (runner.index + 1) % puzzles.length; runner.load(); };
  return runner;
}
