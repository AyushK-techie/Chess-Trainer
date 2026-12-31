import unittest

from chess_rules import Position, legal_moves, make_move, parse_move
from main import load_puzzles
from tactics import is_fork, move_forces_mate


def count(pos, depth):
    if depth == 0:
        return 1
    return sum(count(make_move(pos, m), depth - 1) for m in legal_moves(pos))


class ChessTests(unittest.TestCase):
    def test_move_counts(self):  # known correct totals
        self.assertEqual(count(Position(), 3), 8902)
        hard = "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"
        self.assertEqual(count(Position(hard), 2), 2039)

    def test_puzzles(self):
        for fen, answer, theme, depth in load_puzzles("puzzles.txt"):
            pos = Position(fen)
            move = parse_move(pos, answer)
            self.assertIsNotNone(move, answer)
            if int(depth) > 0:
                self.assertTrue(move_forces_mate(pos, move, int(depth)), answer)
            if theme == "Fork":
                self.assertTrue(is_fork(pos, move))


if __name__ == "__main__":
    unittest.main()
