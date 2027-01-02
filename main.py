"""Chess Trainer: solve puzzles or check your own games."""
import os
import random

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
        lines = file.readlines()

    puzzles = []
    for line in lines:
        # skip empty lines and comments
        if not line.strip() or line.startswith("#"):
            continue
        parts = [part.strip() for part in line.split("|")]
        puzzles.append(parts)
    return puzzles


def solve(fen, solution, theme, depth):
    pos = Position(fen)
    answer = parse_move(pos, solution)
    used = 0  # hints taken so far
    show(pos)
    while True:
        text = input("Your move? (type hint or quit): ").strip()
        if text == "quit":
            return False
        if text == "hint":
            used += 1
            if used == 1:
                print("Here is a clue. Think about:", theme)
            elif used == 2:
                print("Try moving your", describe(pos, answer[0]))
            else:
                print("No worries, the answer is", solution)
            continue
        move = parse_move(pos, text)
        if move is None:
            print("That move is not allowed. Try something like Nf3 or g1f3.")
        elif move == answer or (depth and move_forces_mate(pos, move, depth)):
            print(random.choice(["Correct!", "Well done!", "Nice move!"]))
            if depth > 1:
                print("That is the first move of the checkmate.")
            return True
        else:
            print(why_wrong(pos, move))


def play_puzzles(path):
    if not os.path.exists(path):
        print("No puzzles yet. Analyse a game first.")
        return

    puzzles = load_puzzles(path)
    solved = 0
    for number, puzzle in enumerate(puzzles, start=1):
        fen, solution, theme, depth = puzzle
        print(f"\nPuzzle {number} of {len(puzzles)}")
        if not solve(fen, solution, theme, int(depth)):
            break
        solved += 1
    print(f"\nYou finished {solved} of {len(puzzles)} puzzles.")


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
                print("I could not find that file. Please check the name.")
        elif choice == "3":
            play_puzzles(mine)
        elif choice == "4":
            print("Bye, see you next time!")
            break
        else:
            print("Please type 1, 2, 3 or 4.")


if __name__ == "__main__":
    main()
