import { useState } from "react";
import type { CSSProperties } from "react";
import "./index.css";

type Player = {
  name: string;
  handicap: number;
  scores: number[];
};

type Course = {
  name: string;
  pars: number[];
  strokeIndexes: number[];
};

const savedCourses: Course[] = [
  {
    name: "Branston Championship Course",
    pars: [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
    strokeIndexes: [8, 4, 16, 2, 10, 6, 18, 14, 12, 7, 3, 17, 1, 11, 5, 15, 9, 13],
  },
];

export default function App() {
  const [tab, setTab] = useState("home");

  return (
    <div style={appShell}>
      <h1 style={appTitle}>GolfOS</h1>

      {tab === "home" && <Home />}
      {tab === "round" && <RoundMode />}

      {tab !== "home" && tab !== "round" && (
        <div style={{ marginTop: 20 }}>
          <h2>{tab.toUpperCase()}</h2>
          <p style={{ opacity: 0.6 }}>Coming next...</p>
        </div>
      )}

      <NavBar setTab={setTab} activeTab={tab} />
    </div>
  );
}

function Home() {
  return (
    <div style={{ marginTop: 20 }}>
      <div style={cardAccent}>
        <p style={label}>Current Training Focus</p>
        <p style={title}>Driver control, lag putting & wedge distance</p>
      </div>

      <div style={card}>
        <p style={label}>This Week&apos;s Plan</p>
        <ul style={{ lineHeight: 1.8 }}>
          <li>Driver: 15 mins smooth tempo</li>
          <li>Putting: lag from 25ft</li>
          <li>Wedges: distance ladder</li>
        </ul>
      </div>
    </div>
  );
}

function NavBar({
  setTab,
  activeTab,
}: {
  setTab: (tab: string) => void;
  activeTab: string;
}) {
  const tabs = ["home", "swing", "practice", "round", "caddie", "fitness"];

  return (
    <div style={nav}>
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => setTab(tab)}
          style={{
            ...navBtn,
            color: activeTab === tab ? "#d4af37" : "#9ca3af",
            fontWeight: activeTab === tab ? 800 : 600,
          }}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

function RoundMode() {
  const [roundStarted, setRoundStarted] = useState(false);
  const [courseName, setCourseName] = useState(savedCourses[0].name);
  const [format, setFormat] = useState("Stroke Play");
  const [hole, setHole] = useState(1);
  const [pars, setPars] = useState<number[]>(savedCourses[0].pars);
  const [strokeIndexes, setStrokeIndexes] = useState<number[]>(savedCourses[0].strokeIndexes);
  const [guinnessHole, setGuinnessHole] = useState<number | null>(null);
  const [guinnessWinners, setGuinnessWinners] = useState<Record<number, string | null>>({});
  const [showGuinnessPour, setShowGuinnessPour] = useState(false);

  const [players, setPlayers] = useState<Player[]>([
    { name: "Jake", handicap: 22, scores: Array(18).fill(0) },
    { name: "Player 2", handicap: 24, scores: Array(18).fill(0) },
  ]);

  const guinnessActive = guinnessHole === hole;

  function handleCourseChange(courseNameValue: string) {
    const course = savedCourses.find((c) => c.name === courseNameValue);
    if (!course) return;

    setCourseName(course.name);
    setPars([...course.pars]);
    setStrokeIndexes([...course.strokeIndexes]);
  }

  function addPlayer() {
    if (players.length >= 4) return;

    setPlayers([
      ...players,
      {
        name: `Player ${players.length + 1}`,
        handicap: 18,
        scores: Array(18).fill(0),
      },
    ]);
  }

  function updatePlayer(index: number, field: "name" | "handicap", value: string) {
    setPlayers((prev) =>
      prev.map((player, playerIndex) =>
        playerIndex === index
          ? {
              ...player,
              [field]: field === "handicap" ? Number(value) || 0 : value,
            }
          : player
      )
    );
  }

  function updateCourseHole(index: number, field: "par" | "si", value: string) {
    const numberValue = Number(value) || 0;

    if (field === "par") {
      setPars((prev) => {
        const updated = [...prev];
        updated[index] = numberValue;
        return updated;
      });
    } else {
      setStrokeIndexes((prev) => {
        const updated = [...prev];
        updated[index] = numberValue;
        return updated;
      });
    }
  }

  function strokesOnHole(handicap: number, holeIndex: number) {
    const si = strokeIndexes[holeIndex];

    if (handicap <= 0 || si <= 0) return 0;

    const base = Math.floor(handicap / 18);
    const extra = handicap % 18;

    return base + (si <= extra ? 1 : 0);
  }

  function netScore(score: number, handicap: number, holeIndex: number) {
    if (score === 0) return 0;
    return score - strokesOnHole(handicap, holeIndex);
  }

  function updateScore(playerIndex: number, change: number) {
    setPlayers((prev) => {
      const updatedPlayers = prev.map((player, index) => {
        if (index !== playerIndex) return player;

        const scores = [...player.scores];
        scores[hole - 1] = Math.max(0, scores[hole - 1] + change);

        return { ...player, scores };
      });

      if (guinnessActive) {
        const everyoneScored = updatedPlayers.every((player) => player.scores[hole - 1] > 0);

        if (everyoneScored) {
          const sorted = [...updatedPlayers].sort((a, b) => {
            const netA = netScore(a.scores[hole - 1], a.handicap, hole - 1);
            const netB = netScore(b.scores[hole - 1], b.handicap, hole - 1);
            return netA - netB;
          });

          const best = sorted[0];
          const second = sorted[1];

          const bestNet = netScore(best.scores[hole - 1], best.handicap, hole - 1);
          const secondNet = second
            ? netScore(second.scores[hole - 1], second.handicap, hole - 1)
            : null;

          setGuinnessWinners((prevWinners) => ({
            ...prevWinners,
            [hole]: secondNet !== null && bestNet === secondNet ? null : best.name,
          }));
        } else {
          setGuinnessWinners((prevWinners) => ({
            ...prevWinners,
            [hole]: null,
          }));
        }
      }

      return updatedPlayers;
    });
  }

  function resetCurrentHole() {
    setPlayers((prev) =>
      prev.map((player) => {
        const scores = [...player.scores];
        scores[hole - 1] = 0;
        return { ...player, scores };
      })
    );

    setGuinnessWinners((prev) => ({ ...prev, [hole]: null }));
  }

  function playedScores(scores: number[]) {
    return scores.filter((score) => score > 0);
  }

  function holesPlayed(scores: number[]) {
    return playedScores(scores).length;
  }

  function totalScore(scores: number[]) {
    return playedScores(scores).reduce((total, score) => total + score, 0);
  }

  function grossParPlayed(scores: number[]) {
    return scores.reduce((total, score, index) => {
      return score > 0 ? total + pars[index] : total;
    }, 0);
  }

  function grossToPar(scores: number[]) {
    return totalScore(scores) - grossParPlayed(scores);
  }

  function totalNetScore(player: Player) {
    return player.scores.reduce((total, score, index) => {
      if (score === 0) return total;
      return total + netScore(score, player.handicap, index);
    }, 0);
  }

  function netToPar(player: Player) {
    return totalNetScore(player) - grossParPlayed(player.scores);
  }

  function stablefordPointsForHole(score: number, handicap: number, holeIndex: number) {
    if (score === 0) return 0;

    const net = netScore(score, handicap, holeIndex);
    const diff = net - pars[holeIndex];

    if (diff <= -2) return 4;
    if (diff === -1) return 3;
    if (diff === 0) return 2;
    if (diff === 1) return 1;

    return 0;
  }

  function totalStableford(player: Player) {
    return player.scores.reduce((total, score, index) => {
      return total + stablefordPointsForHole(score, player.handicap, index);
    }, 0);
  }

  function formatToPar(value: number) {
    if (value === 0) return "E";
    return value > 0 ? `+${value}` : `${value}`;
  }

  function projectedScore(scores: number[]) {
    const played = holesPlayed(scores);
    if (played === 0) return "-";
    return Math.round((totalScore(scores) / played) * 18);
  }

  function matchPlayStatus() {
    if (players.length < 2) return "Add 2 players";

    let playerOneWins = 0;
    let playerTwoWins = 0;

    for (let index = 0; index < 18; index++) {
      const playerOneScore = players[0].scores[index];
      const playerTwoScore = players[1].scores[index];

      if (playerOneScore === 0 || playerTwoScore === 0) continue;

      const playerOneNet = netScore(playerOneScore, players[0].handicap, index);
      const playerTwoNet = netScore(playerTwoScore, players[1].handicap, index);

      if (playerOneNet < playerTwoNet) playerOneWins++;
      if (playerTwoNet < playerOneNet) playerTwoWins++;
    }

    const difference = playerOneWins - playerTwoWins;

    if (difference === 0) return "All Square";

    return difference > 0
      ? `${players[0].name} ${difference} Up`
      : `${players[1].name} ${Math.abs(difference)} Up`;
  }

  function guinnessCount(playerName: string) {
    return Object.values(guinnessWinners).filter((winner) => winner === playerName).length;
  }

  const currentGuinnessWinner = guinnessWinners[hole];

  const leaderboard = [...players].sort((a, b) => {
    if (format === "Stableford") return totalStableford(b) - totalStableford(a);
    return netToPar(a) - netToPar(b);
  });

  if (!roundStarted) {
    return (
      <div style={{ marginTop: 20, paddingBottom: 90 }}>
        <div style={heroCard}>
          <p style={label}>Round Mode</p>
          <h2 style={{ margin: 0 }}>Start a new round</h2>
          <p style={{ opacity: 0.72, fontSize: 14 }}>
            Select a course, add players, choose format, then start scoring.
          </p>
        </div>

        <div style={card}>
          <p style={label}>Course</p>
          <select
            value={courseName}
            onChange={(event) => handleCourseChange(event.target.value)}
            style={input}
          >
            {savedCourses.map((course) => (
              <option key={course.name} value={course.name}>
                {course.name}
              </option>
            ))}
          </select>

          <p style={{ ...label, marginTop: 14 }}>Format</p>
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            style={input}
          >
            <option>Stroke Play</option>
            <option>Stableford</option>
            <option>Match Play</option>
          </select>
        </div>

        <div style={card}>
          <p style={label}>Players</p>

          {players.map((player, index) => (
            <div key={index} style={playerSetupRow}>
              <input
                value={player.name}
                onChange={(event) => updatePlayer(index, "name", event.target.value)}
                style={{ ...input, marginTop: 0, flex: 1 }}
              />
              <input
                type="number"
                value={player.handicap}
                onChange={(event) => updatePlayer(index, "handicap", event.target.value)}
                style={{ ...input, marginTop: 0, width: 90 }}
              />
            </div>
          ))}

          <button onClick={addPlayer} style={secondary}>
            + Add Player
          </button>
        </div>

        <div style={card}>
          <p style={label}>Course Setup</p>
          <p style={{ fontSize: 13, opacity: 0.65 }}>
            Auto-filled from selected course. Edit if needed.
          </p>

          <div style={courseGridHeader}>
            <span>Hole</span>
            <span>Par</span>
            <span>SI</span>
          </div>

          {pars.map((par, index) => (
            <div key={index} style={courseGridRow}>
              <span>{index + 1}</span>
              <input
                type="number"
                value={par}
                onChange={(event) => updateCourseHole(index, "par", event.target.value)}
                style={smallInput}
              />
              <input
                type="number"
                value={strokeIndexes[index]}
                onChange={(event) => updateCourseHole(index, "si", event.target.value)}
                style={smallInput}
              />
            </div>
          ))}
        </div>

        <button onClick={() => setRoundStarted(true)} style={primary}>
          Start Round
        </button>
      </div>
    );
  }

  return (
    <div
      className={guinnessActive ? "guinness-bg" : ""}
      style={{
        marginTop: 20,
        paddingBottom: 100,
        ...(guinnessActive ? guinnessPage : {}),
      }}
    >
      {showGuinnessPour && <div className="guinness-foam-overlay" />}

      <div style={guinnessActive ? guinnessHeader : roundHeader}>
        <div>
          <p style={label}>{courseName}</p>
          <h2 style={{ margin: 0 }}>
            Hole {hole} {guinnessActive ? "— Guinness Hole" : ""}
          </h2>
          <p style={{ margin: 0, opacity: 0.68 }}>
            Par {pars[hole - 1]} · SI {strokeIndexes[hole - 1]} · {format}
          </p>
        </div>

        <div style={guinnessActive ? guinnessPill : holePill}>{hole}/18</div>
      </div>

      {format === "Match Play" && (
        <div style={matchCard}>
          <p style={label}>Match Status</p>
          <p style={{ ...title, margin: 0 }}>{matchPlayStatus()}</p>
        </div>
      )}

      <div style={guinnessActive ? guinnessLeaderboard : tvLeaderboard}>
        <div style={tvHeader}>
          <span>POS</span>
          <span>PLAYER</span>
          <span>THRU</span>
          <span>GROSS</span>
          <span>NET</span>
          <span>PTS</span>
          <span>PROJ</span>
          <span>🍺</span>
        </div>

        {leaderboard.map((player, index) => (
          <div
            key={player.name}
            style={{
              ...tvRow,
              background:
                index === 0
                  ? "linear-gradient(135deg, #173b2b, #10251d)"
                  : "#111614",
              border:
                index === 0
                  ? "1px solid #d4af37"
                  : "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <span>{index + 1}</span>
            <span style={{ fontWeight: 800 }}>{player.name}</span>
            <span>{holesPlayed(player.scores)}</span>
            <span>{formatToPar(grossToPar(player.scores))}</span>
            <span style={{ color: "#d4af37", fontWeight: 800 }}>
              {formatToPar(netToPar(player))}
            </span>
            <span>{totalStableford(player)}</span>
            <span>{projectedScore(player.scores)}</span>
            <span>{guinnessCount(player.name)}</span>
          </div>
        ))}
      </div>

      <div style={guinnessActive ? guinnessCard : cardAccent}>
        <p style={label}>Current Hole Score Entry</p>
        <p style={title}>
          Hole {hole} · Par {pars[hole - 1]} · Stroke Index {strokeIndexes[hole - 1]}
        </p>

        <button
          onClick={() => {
            if (!guinnessActive) {
              setShowGuinnessPour(true);
              setTimeout(() => setShowGuinnessPour(false), 1600);
              setGuinnessHole(hole);
              setGuinnessWinners((prev) => ({ ...prev, [hole]: null }));
            } else {
              setGuinnessHole(null);
              setGuinnessWinners((prev) => ({ ...prev, [hole]: null }));
            }
          }}
          style={guinnessToggle}
        >
          {guinnessActive ? "Exit Guinness Mode" : "Enter Guinness Mode"}
        </button>

        {guinnessActive && (
          <div style={{ textAlign: "center", marginTop: 14 }}>
            <div className="guinness-pint">🍺</div>
            <p style={{ fontWeight: 900, color: "#f5d76e", letterSpacing: 2 }}>
              GUINNESS HOLE
            </p>
          </div>
        )}

        {guinnessActive && (
          <p style={{ fontSize: 13, opacity: 0.85 }}>
            Pint of Guinness on the line. Lowest net score wins automatically once everyone has scored.
          </p>
        )}

        {guinnessActive && currentGuinnessWinner && (
          <p style={guinnessWinnerBanner}>
            Guinness currently awarded to {currentGuinnessWinner}
          </p>
        )}

        {guinnessActive && !currentGuinnessWinner && (
          <p style={guinnessPendingBanner}>
            Enter all player scores to award the Guinness.
          </p>
        )}
      </div>

      {players.map((player, index) => {
        const currentScore = player.scores[hole - 1];
        const currentNet = netScore(currentScore, player.handicap, hole - 1);
        const currentStableford = stablefordPointsForHole(
          currentScore,
          player.handicap,
          hole - 1
        );
        const currentStrokes = strokesOnHole(player.handicap, hole - 1);

        return (
          <div
            key={player.name}
            style={guinnessActive ? guinnessPlayerCard : playerCard}
          >
            <div>
              <p style={{ margin: 0, fontWeight: 800 }}>{player.name}</p>
              <p style={{ margin: 0, fontSize: 12, opacity: 0.68 }}>
                HCP {player.handicap} · Gets {currentStrokes} shot
                {currentStrokes === 1 ? "" : "s"} ·{" "}
                {currentScore > 0
                  ? `Net ${currentNet} · ${currentStableford} pts`
                  : "No score yet"}
              </p>
            </div>

            <div style={scoreControls}>
              <button onClick={() => updateScore(index, -1)} style={scoreBtn}>
                −
              </button>
              <span style={scoreDisplay}>{currentScore || "-"}</span>
              <button onClick={() => updateScore(index, 1)} style={scoreBtn}>
                +
              </button>
            </div>
          </div>
        );
      })}

      <button onClick={resetCurrentHole} style={resetBtn}>
        Reset Hole Scores
      </button>

      <div style={holeNav}>
        <button
          onClick={() => setHole((currentHole) => Math.max(1, currentHole - 1))}
          style={secondary}
        >
          Previous
        </button>
        <button
          onClick={() => setHole((currentHole) => Math.min(18, currentHole + 1))}
          style={primary}
        >
          Next Hole
        </button>
      </div>
    </div>
  );
}

/* STYLES */

const appShell: CSSProperties = {
  minHeight: "100vh",
  padding: 16,
  background: "linear-gradient(180deg, #0b0f0c 0%, #111714 100%)",
  color: "#e5e7eb",
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
};

const appTitle: CSSProperties = {
  fontSize: 28,
  fontWeight: 900,
  letterSpacing: -0.8,
  color: "#f9fafb",
};

const card: CSSProperties = {
  background: "rgba(20, 26, 23, 0.92)",
  padding: 16,
  borderRadius: 20,
  marginTop: 14,
  border: "1px solid rgba(255,255,255,0.06)",
  boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
};

const cardAccent: CSSProperties = {
  ...card,
  background: "linear-gradient(135deg, #0f2a1f, #163d2e)",
  border: "1px solid rgba(212,175,55,0.35)",
};

const heroCard: CSSProperties = {
  ...cardAccent,
  padding: 20,
};

const label: CSSProperties = {
  fontSize: 11,
  opacity: 0.72,
  letterSpacing: 1.2,
  textTransform: "uppercase",
  color: "#a7b0aa",
};

const title: CSSProperties = {
  fontWeight: 850,
  fontSize: 18,
  color: "#f9fafb",
};

const nav: CSSProperties = {
  position: "fixed",
  bottom: 0,
  left: 0,
  right: 0,
  display: "flex",
  justifyContent: "space-around",
  background: "rgba(10, 14, 12, 0.96)",
  padding: 12,
  borderTop: "1px solid rgba(255,255,255,0.06)",
  backdropFilter: "blur(10px)",
};

const navBtn: CSSProperties = {
  background: "none",
  border: "none",
  fontSize: 12,
  textTransform: "capitalize",
};

const input: CSSProperties = {
  width: "100%",
  padding: 13,
  marginTop: 8,
  borderRadius: 14,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "#0f1412",
  color: "#e5e7eb",
  boxSizing: "border-box",
};

const smallInput: CSSProperties = {
  width: "100%",
  padding: 8,
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "#0f1412",
  color: "#e5e7eb",
  boxSizing: "border-box",
};

const primary: CSSProperties = {
  flex: 1,
  width: "100%",
  padding: 14,
  borderRadius: 16,
  border: "none",
  background: "linear-gradient(135deg, #1f7a4d, #d4af37)",
  color: "#07110c",
  fontWeight: 900,
  marginTop: 12,
};

const secondary: CSSProperties = {
  flex: 1,
  width: "100%",
  padding: 14,
  borderRadius: 16,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "#141a18",
  color: "#d1d5db",
  fontWeight: 750,
  marginTop: 12,
};

const playerSetupRow: CSSProperties = {
  display: "flex",
  gap: 10,
  marginTop: 10,
};

const courseGridHeader: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr 1fr",
  gap: 8,
  marginTop: 14,
  fontSize: 11,
  opacity: 0.6,
};

const courseGridRow: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr 1fr",
  gap: 8,
  alignItems: "center",
  marginTop: 8,
};

const roundHeader: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 14,
};

const holePill: CSSProperties = {
  background: "linear-gradient(135deg, #1f7a4d, #d4af37)",
  color: "#07110c",
  padding: "10px 14px",
  borderRadius: 999,
  fontWeight: 900,
};

const tvLeaderboard: CSSProperties = {
  background: "rgba(8, 12, 10, 0.92)",
  borderRadius: 18,
  padding: 10,
  border: "1px solid rgba(255,255,255,0.06)",
  marginTop: 14,
  overflowX: "auto",
};

const tvHeader: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "0.5fr 1.5fr 0.7fr 0.8fr 0.8fr 0.7fr 0.8fr 0.5fr",
  fontSize: 9,
  opacity: 0.55,
  padding: "6px 8px",
  minWidth: 520,
};

const tvRow: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "0.5fr 1.5fr 0.7fr 0.8fr 0.8fr 0.7fr 0.8fr 0.5fr",
  alignItems: "center",
  padding: "10px 8px",
  borderRadius: 12,
  marginTop: 6,
  fontSize: 12,
  minWidth: 520,
};

const playerCard: CSSProperties = {
  ...card,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const scoreControls: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
};

const scoreBtn: CSSProperties = {
  width: 46,
  height: 46,
  borderRadius: 16,
  border: "none",
  background: "linear-gradient(135deg, #1f7a4d, #d4af37)",
  color: "#07110c",
  fontSize: 24,
  fontWeight: 900,
};

const scoreDisplay: CSSProperties = {
  minWidth: 34,
  textAlign: "center",
  fontSize: 28,
  fontWeight: 900,
};

const resetBtn: CSSProperties = {
  width: "100%",
  marginTop: 12,
  padding: 12,
  borderRadius: 14,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "transparent",
  color: "#9ca3af",
};

const holeNav: CSSProperties = {
  display: "flex",
  gap: 12,
  marginTop: 16,
};

const matchCard: CSSProperties = {
  ...card,
  background: "linear-gradient(135deg, #121826, #07111c)",
  border: "1px solid rgba(212,175,55,0.25)",
};

const guinnessPage: CSSProperties = {
  background: "radial-gradient(circle at top, rgba(212,175,55,0.18), transparent 35%)",
  borderRadius: 22,
  padding: 12,
};

const guinnessHeader: CSSProperties = {
  ...roundHeader,
  background: "linear-gradient(135deg, #070707, #332300)",
  border: "1px solid #d4af37",
  padding: 16,
  borderRadius: 20,
  boxShadow: "0 0 22px rgba(212,175,55,0.22)",
};

const guinnessPill: CSSProperties = {
  background: "linear-gradient(135deg, #d4af37, #f5d76e)",
  color: "#1f1300",
  padding: "10px 14px",
  borderRadius: 999,
  fontWeight: 900,
};

const guinnessCard: CSSProperties = {
  ...card,
  background: "linear-gradient(135deg, #070707, #2a1a00)",
  border: "1px solid #d4af37",
};

const guinnessLeaderboard: CSSProperties = {
  ...tvLeaderboard,
  border: "1px solid #d4af37",
  boxShadow: "0 0 22px rgba(212,175,55,0.16)",
};

const guinnessPlayerCard: CSSProperties = {
  ...playerCard,
  border: "1px solid #d4af37",
  background: "linear-gradient(135deg, #111, #1f1400)",
};

const guinnessToggle: CSSProperties = {
  width: "100%",
  padding: 12,
  borderRadius: 14,
  border: "1px solid #d4af37",
  background: "#111",
  color: "#f5d76e",
  fontWeight: 850,
  marginTop: 10,
};

const guinnessWinnerBanner: CSSProperties = {
  marginTop: 10,
  padding: 10,
  borderRadius: 14,
  background: "linear-gradient(135deg, #d4af37, #f5d76e)",
  color: "#1f1300",
  fontWeight: 900,
};

const guinnessPendingBanner: CSSProperties = {
  marginTop: 10,
  padding: 10,
  borderRadius: 14,
  background: "#111",
  color: "#f5d76e",
  border: "1px solid #d4af37",
};
