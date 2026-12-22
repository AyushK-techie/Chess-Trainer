"""Go through a game move by move and point out mistakes."""
import re

from chess_rules import Position, legal_moves, make_move, parse_move, san
from tactics import describe, hanging, is_fork, move_forces_mate


def read_moves(path):
    """Read a PGN file with one game and return only the moves."""
    with open(path, encoding="utf-8-sig") as file:
        text = file.read()
    text = re.sub(r"\[.*?\]|\{.*?\}|\(.*?\)|;[^\n]*|\$\d+", " ", text, flags=re.S)
    text = re.sub(r"\d+\.+", " ", text)
    return [w for w in text.split() if w not in ("1-0", "0-1", "1/2-1/2", "*")]


def check_move(pos, move):
    """Return a list of (tag, message, best_move_or_None)."""
    notes = []
    moves = legal_moves(pos)
    mates = [m for m in moves if move_forces_mate(pos, m, 1)]
    after = make_move(pos, move)
    if mates:
        if move not in mates:
            notes.append(("Missed mate", f"{san(pos, mates[0])} was checkmate", mates[0]))
        return notes
    forks = [m for m in moves if is_fork(pos, m)]
    if forks and move not in forks:
        notes.append(("Missed fork", f"{san(pos, forks[0])} was a fork", forks[0]))
    if any(move_forces_mate(after, r, 1) for r in legal_moves(after)):
        notes.append(("Allowed mate", "this lets the opponent mate in one", None))
    else:
        for square in hanging(after, pos.turn):
            notes.append(("Loose piece", f"the {describe(after, square)} can be won", None))
    return notes


def analyse(path, save_to="my_puzzles.txt"):
    pos = Position()
    count, puzzles = {}, []
    for number, text in enumerate(read_moves(path)):
        move = parse_move(pos, text)
        if move is None:
            print(f"Stopped: '{text}' is not a legal move here.")
            break
        label = f"{number // 2 + 1}{'.' if number % 2 == 0 else '...'} {text}"
        for tag, message, best in check_move(pos, move):
            print(f"{label:<14} {tag}: {message}")
            count[tag] = count.get(tag, 0) + 1
            if best:
                depth = 1 if tag == "Missed mate" else 0
                puzzles.append(f"{pos.fen()} | {san(pos, best)} | {tag} | {depth}")
        pos = make_move(pos, move)

    print("\nSummary:", count or "no simple mistakes found")
    if puzzles:
        with open(save_to, "w", encoding="utf-8") as file:
            file.write("\n".join(puzzles) + "\n")
        print(f"{len(puzzles)} puzzle(s) from your mistakes saved to {save_to}")
