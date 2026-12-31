"""Chess Trainer: solve puzzles or check your own games."""
import os

from analyser import analyse
from chess_rules import Position, name, parse_move, make_move
from tactics import describe, move_forces_mate, why_wrong


def show(pos):
    print()
    for r, row in enumerate(pos.board):
        print(8 - r, " ".join(row))
    print("  a b c d e f g h")
    print("White" if pos.turn == "w" else "Black", "to move")
    print("(CAPITAL = White, small = Black)")


def load_puzzles(path):
    with open(path, encoding="utf-8") as file:
        lines = [x for x in file if x.strip() and not x.startswith("#")]
    return [[part.strip() for part in line.split("|")] for line in lines]


def solve(fen, solution, theme, depth):
    pos = Position(fen)
    answer = parse_move(pos, solution)
    used = 0  # hints taken so far
    show(pos)
    while True:
        text = input("Your move (or hint / quit): ").strip()
        if text == "quit":
            return False
        if text == "hint":
            used += 1
            if used == 1:
                print("Theme:", theme)
            elif used == 2:
                print("Move your", describe(pos, answer[0]))
            else:
                print("The answer is", solution)
            continue
        move = parse_move(pos, text)
        if move is None:
            print("Not a legal move. Try like Nf3 or g1f3.")
        elif move == answer or (depth and move_forces_mate(pos, move, depth)):
            print("Correct!" + (" (first move of the mate)" if depth == 2 else ""))
            return True
        else:
            print(why_wrong(pos, move))


def play_puzzles(path):
    if not os.path.exists(path):
        print("No puzzles yet. Analyse a game first.")
        return
    for fen, solution, theme, depth in load_puzzles(path):
        if not solve(fen, solution, theme, int(depth)):
            break


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    mine = os.path.join(here, "my_puzzles.txt")
    while True:
        print("\n1. Puzzles\n2. Analyse a game\n3. Puzzles from my mistakes\n4. Exit")
        choice = input("Choose: ").strip()
        if choice == "1":
            play_puzzles(os.path.join(here, "puzzles.txt"))
        elif choice == "2":
            path = input("PGN file (Enter for sample): ").strip()
            path = path or os.path.join(here, "sample_game.pgn")
            if os.path.exists(path):
                analyse(path, mine)
            else:
                print("File not found.")
        elif choice == "3":
            play_puzzles(mine)
        elif choice == "4":
            break


if __name__ == "__main__":
    main()
