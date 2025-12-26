
import { Player, Match, Round, Tournament } from '../types';

export const calculateStandings = (players: Player[], rounds: Round[]): Player[] => {
  const updatedPlayers = players.map(p => ({
    ...p,
    points: 0,
    setsWon: 0,
    setsLost: 0,
    playedOpponents: [],
    hadBye: false,
    buchholz: 0
  }));

  const playerMap = new Map(updatedPlayers.map(p => [p.id, p]));

  rounds.forEach(round => {
    round.matches.forEach(match => {
      if (!match.isCompleted) return;

      const p1 = playerMap.get(match.player1Id);
      if (!p1) return;

      if (match.player2Id === null) {
        // BYE case
        p1.points += 1;
        p1.hadBye = true;
      } else {
        const p2 = playerMap.get(match.player2Id);
        if (!p2) return;

        p1.playedOpponents.push(p2.id);
        p2.playedOpponents.push(p1.id);

        p1.setsWon += match.player1Sets;
        p1.setsLost += match.player2Sets;
        p2.setsWon += match.player2Sets;
        p2.setsLost += match.player1Sets;

        if (match.player1Sets > match.player2Sets) {
          p1.points += 1;
        } else if (match.player2Sets > match.player1Sets) {
          p2.points += 1;
        } else {
          // Draws are rare in TT but can happen depending on rules. 
          // Usually best of X means no draw.
          p1.points += 0.5;
          p2.points += 0.5;
        }
      }
    });
  });

  // Calculate Buchholz (sum of opponents' points)
  updatedPlayers.forEach(p => {
    p.buchholz = p.playedOpponents.reduce((acc, oppId) => {
      const opp = playerMap.get(oppId);
      return acc + (opp ? opp.points : 0);
    }, 0);
  });

  return updatedPlayers.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
    const aSetDiff = a.setsWon - a.setsLost;
    const bSetDiff = b.setsWon - b.setsLost;
    return bSetDiff - aSetDiff;
  });
};

export const generateNextRound = (players: Player[], currentRounds: Round[]): Round => {
  const sortedPlayers = [...players].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return Math.random() - 0.5; // Randomize within same points for variety
  });

  const matches: Match[] = [];
  const paired = new Set<string>();
  const roundId = currentRounds.length + 1;

  for (let i = 0; i < sortedPlayers.length; i++) {
    const p1 = sortedPlayers[i];
    if (paired.has(p1.id)) continue;

    let foundOpponent = false;
    for (let j = i + 1; j < sortedPlayers.length; j++) {
      const p2 = sortedPlayers[j];
      if (paired.has(p2.id)) continue;

      // Check if they already played
      if (!p1.playedOpponents.includes(p2.id)) {
        matches.push({
          id: `${roundId}-${p1.id}-${p2.id}`,
          player1Id: p1.id,
          player2Id: p2.id,
          player1Sets: 0,
          player2Sets: 0,
          isCompleted: false
        });
        paired.add(p1.id);
        paired.add(p2.id);
        foundOpponent = true;
        break;
      }
    }

    if (!foundOpponent) {
      // If no opponent found that hasn't played p1, check if p1 already had a bye
      // Or if this is the last player in an odd-numbered list
      const canHaveBye = !p1.hadBye;
      const isLastUnpaired = [...sortedPlayers].filter(p => !paired.has(p.id)).length === 1;

      if (isLastUnpaired) {
        matches.push({
          id: `${roundId}-${p1.id}-BYE`,
          player1Id: p1.id,
          player2Id: null,
          player1Sets: 3, // Standard bye is usually a 3-0 win
          player2Sets: 0,
          isCompleted: true
        });
        paired.add(p1.id);
      } else {
        // Force pair with next available even if repeat (last resort for small player pools)
        for (let j = i + 1; j < sortedPlayers.length; j++) {
           const p2 = sortedPlayers[j];
           if (paired.has(p2.id)) continue;
           matches.push({
            id: `${roundId}-${p1.id}-${p2.id}`,
            player1Id: p1.id,
            player2Id: p2.id,
            player1Sets: 0,
            player2Sets: 0,
            isCompleted: false
          });
          paired.add(p1.id);
          paired.add(p2.id);
          break;
        }
      }
    }
  }

  return { id: roundId, matches };
};
