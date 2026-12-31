"""The rules of chess, written with plain lists and loops.

The board is 8 lists of 8 squares. Row 0 is rank 8, column 0 is file a.
Capital letters are White, small letters are Black, "." is empty.
"""

FILES = "abcdefgh"
START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

# (row step, column step)
STRAIGHT = [(-1, 0), (1, 0), (0, -1), (0, 1)]
DIAGONAL = [(-1, -1), (-1, 1), (1, -1), (1, 1)]
KNIGHT = [(-2, -1), (-2, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (2, -1), (2, 1)]
SLIDERS = {"r": STRAIGHT, "b": DIAGONAL, "q": STRAIGHT + DIAGONAL}


class Position:
    def __init__(self, fen=START):
        parts = fen.split()
        self.board = []
        for text in parts[0].split("/"):
            row = []
            for ch in text:
                row += ["."] * int(ch) if ch.isdigit() else [ch]
            self.board.append(row)
        self.turn = parts[1]
        self.castling = parts[2]
        self.en_passant = None if parts[3] == "-" else to_square(parts[3])

    def fen(self):
        rows = []
        for row in self.board:
            text, empty = "", 0
            for piece in row:
                if piece == ".":
                    empty += 1
                    continue
                if empty:
                    text += str(empty)
                    empty = 0
                text += piece
            rows.append(text + (str(empty) if empty else ""))
        ep = name(self.en_passant) if self.en_passant else "-"
        return f"{'/'.join(rows)} {self.turn} {self.castling or '-'} {ep} 0 1"


def to_square(text):
    return 8 - int(text[1]), FILES.index(text[0])


def name(square):
    return FILES[square[1]] + str(8 - square[0])


def on_board(row, col):
    return 0 <= row < 8 and 0 <= col < 8


def color(piece):
    if piece == ".":
        return None
    return "w" if piece.isupper() else "b"


def other(side):
    return "b" if side == "w" else "w"


def targets(pos, row, col):
    """Squares the piece on (row, col) is attacking."""
    piece = pos.board[row][col]
    kind = piece.lower()
    if kind in SLIDERS:
        for dr, dc in SLIDERS[kind]:
            r, c = row + dr, col + dc
            while on_board(r, c):
                yield r, c
                if pos.board[r][c] != ".":
                    break
                r, c = r + dr, c + dc
        return
    if kind == "n":
        steps = KNIGHT
    elif kind == "k":
        steps = STRAIGHT + DIAGONAL
    else:  # pawns attack one square diagonally forward
        forward = -1 if piece == "P" else 1
        steps = [(forward, -1), (forward, 1)]
    for dr, dc in steps:
        if on_board(row + dr, col + dc):
            yield row + dr, col + dc


def is_attacked(pos, square, by):
    for r in range(8):
        for c in range(8):
            if color(pos.board[r][c]) == by and square in targets(pos, r, c):
                return True
    return False


def in_check(pos, side):
    king = "K" if side == "w" else "k"
    for r in range(8):
        for c in range(8):
            if pos.board[r][c] == king:
                return is_attacked(pos, (r, c), other(side))
    return False


def pseudo_moves(pos):
    """All moves, before checking whether our own king is left in check."""
    moves = []
    for r in range(8):
        for c in range(8):
            piece = pos.board[r][c]
            if color(piece) != pos.turn:
                continue
            if piece.lower() == "p":
                forward = -1 if piece == "P" else 1
                ends = []
                if pos.board[r + forward][c] == ".":
                    ends.append((r + forward, c))
                    start_row = 6 if piece == "P" else 1
                    if r == start_row and pos.board[r + 2 * forward][c] == ".":
                        ends.append((r + 2 * forward, c))
                for end in targets(pos, r, c):
                    enemy = color(pos.board[end[0]][end[1]]) == other(pos.turn)
                    if enemy or end == pos.en_passant:
                        ends.append(end)
                for end in ends:
                    if end[0] in (0, 7):
                        moves += [((r, c), end, p) for p in "qrbn"]
                    else:
                        moves.append(((r, c), end, ""))
            else:
                for end in targets(pos, r, c):
                    if color(pos.board[end[0]][end[1]]) != pos.turn:
                        moves.append(((r, c), end, ""))
    return moves + castle_moves(pos)


def castle_moves(pos):
    row = 7 if pos.turn == "w" else 0
    enemy = other(pos.turn)
    king, rook = ("K", "R") if pos.turn == "w" else ("k", "r")
    if pos.board[row][4] != king or in_check(pos, pos.turn):
        return []
    moves = []
    # right letter, rook column, must be empty, king passes, king lands
    for letter, rook_col, empty, passes, lands in (
            ("K", 7, (5, 6), 5, 6), ("Q", 0, (1, 2, 3), 3, 2)):
        if pos.turn == "b":
            letter = letter.lower()
        if (letter in pos.castling and pos.board[row][rook_col] == rook
                and all(pos.board[row][c] == "." for c in empty)
                and not is_attacked(pos, (row, passes), enemy)):
            moves.append(((row, 4), (row, lands), ""))
    return moves


def make_move(pos, move):
    """Return a new position. The old one is not changed."""
    (r1, c1), (r2, c2), promo = move
    new = Position.__new__(Position)
    new.board = [row[:] for row in pos.board]
    piece = new.board[r1][c1]
    new.board[r1][c1] = "."
    if piece.lower() == "p" and (r2, c2) == pos.en_passant:
        new.board[r1][c2] = "."
    if promo:
        piece = promo.upper() if piece.isupper() else promo
    new.board[r2][c2] = piece
    if piece.lower() == "k" and abs(c2 - c1) == 2:  # move the rook too
        old_col, new_col = (7, 5) if c2 == 6 else (0, 3)
        new.board[r1][new_col] = new.board[r1][old_col]
        new.board[r1][old_col] = "."
    lost = {(7, 4): "KQ", (0, 4): "kq", (7, 7): "K",
            (7, 0): "Q", (0, 7): "k", (0, 0): "q"}
    gone = lost.get((r1, c1), "") + lost.get((r2, c2), "")
    new.castling = "".join(x for x in pos.castling if x not in gone + "-")
    double = piece.lower() == "p" and abs(r2 - r1) == 2
    new.en_passant = ((r1 + r2) // 2, c1) if double else None
    new.turn = other(pos.turn)
    return new


def legal_moves(pos):
    return [m for m in pseudo_moves(pos)
            if not in_check(make_move(pos, m), pos.turn)]


def is_mate(pos):
    return in_check(pos, pos.turn) and not legal_moves(pos)


def san(pos, move):
    """Normal chess notation, like Nf3, exd5, O-O or e8=Q."""
    start, end, promo = move
    piece = pos.board[start[0]][start[1]].lower()
    capture = pos.board[end[0]][end[1]] != "." or (
        piece == "p" and end == pos.en_passant)
    if piece == "k" and abs(end[1] - start[1]) == 2:
        text = "O-O" if end[1] == 6 else "O-O-O"
    elif piece == "p":
        text = (FILES[start[1]] + "x" if capture else "") + name(end)
        if promo:
            text += "=" + promo.upper()
    else:
        rivals = [m[0] for m in legal_moves(pos)
                  if m[1] == end and m[0] != start
                  and pos.board[m[0][0]][m[0][1]].lower() == piece]
        extra = ""
        if rivals:
            if all(r[1] != start[1] for r in rivals):
                extra = FILES[start[1]]
            elif all(r[0] != start[0] for r in rivals):
                extra = name(start)[1]
            else:
                extra = name(start)
        text = piece.upper() + extra + ("x" if capture else "") + name(end)
    after = make_move(pos, move)
    if in_check(after, after.turn):
        text += "#" if not legal_moves(after) else "+"
    return text


def parse_move(pos, text):
    """Accept Nf3 style or g1f3 style. Return None if it is not legal."""
    wanted = text.strip().rstrip("+#!?").replace("0", "O")
    for move in legal_moves(pos):
        plain = name(move[0]) + name(move[1]) + move[2]
        if wanted == plain or wanted == san(pos, move).rstrip("+#"):
            return move
    return None
