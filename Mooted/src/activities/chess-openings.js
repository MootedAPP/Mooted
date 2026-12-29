// Common openings, used by the game review to name the opening and mark known moves.
const OPENINGS = `
King's Pawn Opening|e4
Open Game|e4 e5
King's Knight Opening|e4 e5 Nf3 Nc6
Ruy Lopez|e4 e5 Nf3 Nc6 Bb5
Ruy Lopez: Morphy Defence|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7
Ruy Lopez: Exchange|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6
Ruy Lopez: Berlin Defence|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4
Italian Game|e4 e5 Nf3 Nc6 Bc4
Italian Game: Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6
Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4
Two Knights Defence|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5
Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6
Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6
Petrov's Defence|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4
Philidor Defence|e4 e5 Nf3 d6 d4
King's Gambit|e4 e5 f4 exf4 Nf3
Vienna Game|e4 e5 Nc3 Nf6 f4
Bishop's Opening|e4 e5 Bc4 Nf6 d3
Danish Gambit|e4 e5 d4 exd4 c3
Sicilian Defence|e4 c5
Open Sicilian|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3
Sicilian Defence: Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
Sicilian Defence: Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
Sicilian Defence: Classical|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3
Sicilian Defence: Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6
Sicilian Defence: Alapin|e4 c5 c3 d5 exd5 Qxd5
Closed Sicilian|e4 c5 Nc3 Nc6 g3
French Defence|e4 e6 d4 d5
French Defence: Advance|e4 e6 d4 d5 e5 c5 c3
French Defence: Winawer|e4 e6 d4 d5 Nc3 Bb4
French Defence: Classical|e4 e6 d4 d5 Nc3 Nf6
French Defence: Exchange|e4 e6 d4 d5 exd5 exd5
Caro-Kann Defence|e4 c6 d4 d5
Caro-Kann: Advance|e4 c6 d4 d5 e5 Bf5
Caro-Kann: Classical|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5
Caro-Kann: Exchange|e4 c6 d4 d5 exd5 cxd5
Scandinavian Defence|e4 d5 exd5 Qxd5 Nc3 Qa5
Pirc Defence|e4 d6 d4 Nf6 Nc3 g6
Modern Defence|e4 g6 d4 Bg7
Alekhine's Defence|e4 Nf6 e5 Nd5 d4 d6
Queen's Pawn Opening|d4 d5
Queen's Gambit|d4 d5 c4
Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6
Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6
Queen's Gambit Declined: Main Line|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O
Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4
Semi-Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6
London System|d4 d5 Bf4 Nf6 e3
London System|d4 d5 Nf3 Nf6 Bf4
Indian Defence|d4 Nf6 c4
King's Indian Defence|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O
Grünfeld Defence|d4 Nf6 c4 g6 Nc3 d5
Nimzo-Indian Defence|d4 Nf6 c4 e6 Nc3 Bb4
Queen's Indian Defence|d4 Nf6 c4 e6 Nf3 b6
Catalan Opening|d4 Nf6 c4 e6 g3 d5 Bg2
Benoni Defence|d4 Nf6 c4 c5 d5 e6
Dutch Defence|d4 f5 g3 Nf6 Bg2
English Opening|c4 e5 Nc3 Nf6
Symmetrical English|c4 c5 Nc3 Nc6
Réti Opening|Nf3 d5 c4
Bird's Opening|f4 d5 Nf3 Nf6
Nimzowitsch-Larsen Attack|b3 e5 Bb2 Nc6`.trim().split('\n').map((row) => { const [name, moves] = row.split('|'); return { name, moves: moves.split(' ') }; });

/** { name, ply }: the opening played and how many moves of the game are known opening moves. */
export function findOpening(sans) {
  const shared = (moves) => { let n = 0; while (n < moves.length && moves[n] === sans[n]) n += 1; return n; };
  let ply = 0;
  let best = null;
  for (const opening of OPENINGS) {
    const n = shared(opening.moves);
    ply = Math.max(ply, n);
    if (n === opening.moves.length && n > (best?.moves.length || 0)) best = opening;
  }
  return best ? { name: best.name, ply } : null;
}
