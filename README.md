# Chess Trainer

A chess puzzle solver and game analyser in Python. It also runs as a website. No installs needed.

## Run in the browser
Open `web/index.html`, or turn on GitHub Pages for the repo.
Click a piece, then click where it should go. Test the rules with `node web/test_web.js`.

## Run in the terminal
    python main.py
Needs Python 3.8 or newer. Type moves like `Nf3` or `g1f3`. Type `hint` for help.

## Features
- Puzzles: mate, fork and pin, with step-by-step hints
- Explains why a wrong move is wrong
- Analyses a PGN game: missed mates and forks, loose pieces, allowed mates
- Turns your missed mates and forks into new puzzles

## How it works
| File | Job |
|---|---|
| chess_rules.py | Board as an 8x8 list, legal moves, notation |
| tactics.py | Loops that check mate, fork and loose pieces |
| analyser.py | Runs those checks on each move of a game |
| main.py | Menu and puzzle screen |

## Test
    python -m unittest

## Limits
The checks are simple rules, not a chess engine. They do not calculate long
exchanges, so some warnings can be wrong. Draw by repetition and the 50-move
rule are not tracked in the terminal version. One game per PGN file.

## Layout (web)
Put it online with GitHub Pages: Settings, Pages, deploy from the main branch, then visit `/web/` on your Pages link.
`chess.js` rules, `app.js` the board, game modes and clocks, `puzzles.js` the data.

## Analysis
The website uses the Stockfish engine (GPL v3), loaded from cdnjs, so it needs internet.
`analysis.js` draws the score bar and labels each move.

## Add a puzzle
Add a line to `puzzles.txt`: `FEN | answer | theme | moves to mate`
