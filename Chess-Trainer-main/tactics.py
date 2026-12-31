"""Tactic checks. Each one is a simple question about the board."""
from chess_rules import (color, is_attacked, in_check, legal_moves,
                         make_move, name, other, targets)

VALUE = {"p": 1, "n": 3, "b": 3, "r": 5, "q": 9, "k": 100}
WORD = {"p": "pawn", "n": "knight", "b": "bishop",
        "r": "rook", "q": "queen", "k": "king"}


def piece_at(pos, square):
    return pos.board[square[0]][square[1]]


def describe(pos, square):
    return f"{WORD[piece_at(pos, square).lower()]} on {name(square)}"


def can_force_mate(pos, depth):
    """Can the side to move checkmate within `depth` of its own moves?"""
    for move in legal_moves(pos):
        if move_forces_mate(pos, move, depth):
            return True
    return False


def move_forces_mate(pos, move, depth):
    after = make_move(pos, move)
    replies = legal_moves(after)
    if not replies:
        return in_check(after, after.turn)  # mate, not stalemate
    if depth == 1:
        return False
    # every reply of the opponent must still lose
    for reply in replies:
        if not can_force_mate(make_move(after, reply), depth - 1):
            return False
    return True


def hanging(pos, side):
    """Pieces of `side` that the opponent can win by capturing."""
    enemy_view = make_move_pass(pos, other(side))
    found = []
    for start, end, _ in legal_moves(enemy_view):
        victim = piece_at(pos, end)
        if color(victim) != side or end in found:
            continue
        attacker = piece_at(pos, start)
        cheaper = VALUE[attacker.lower()] < VALUE[victim.lower()]
        if cheaper or not is_attacked(pos, end, side):
            found.append(end)
    return found


def make_move_pass(pos, side):
    """The same board, but with `side` to move."""
    copy = type(pos)(pos.fen())
    if copy.turn != side:
        copy.turn = side
        copy.en_passant = None
    return copy


def fork_targets(pos, square):
    """Valuable or undefended enemies hit by the piece on `square`."""
    piece = piece_at(pos, square)
    enemy = other(color(piece))
    hit = []
    for end in targets(pos, *square):
        victim = piece_at(pos, end)
        if color(victim) != enemy or victim.lower() == "p":  # pawns are too small
            continue
        bigger = VALUE[victim.lower()] > VALUE[piece.lower()]
        if bigger or not is_attacked(pos, end, enemy):
            hit.append(end)
    return hit


def is_fork(pos, move):
    after = make_move(pos, move)
    end = move[1]
    return end not in hanging(after, pos.turn) and len(fork_targets(after, end)) >= 2


def why_wrong(pos, move):
    """Explain in one sentence what is wrong with a move."""
    after = make_move(pos, move)
    if not legal_moves(after) and not in_check(after, after.turn):
        return "Careful, that is stalemate, so the game ends in a draw."
    for reply in legal_moves(after):
        if move_forces_mate(after, reply, 1):
            return "Watch out, your opponent can now checkmate you in one move."
    loose = hanging(after, pos.turn)
    if loose:
        biggest = loose[0]
        for square in loose:
            if VALUE[piece_at(after, square).lower()] > VALUE[piece_at(after, biggest).lower()]:
                biggest = square
        return f"Your {describe(after, biggest)} can now be captured for free or cheaply."
    return "That move is safe, but there is a stronger one. Try again!"
