import { useState, useEffect } from "react";


const API_URL = "http://localhost:4000";

function App() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [winner, setWinner] = useState(null);
  const [mode, setMode] = useState(null);
  const [playerName, setPlayerName] = useState("");
  const [opponentName, setOpponentName] = useState("AI");
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch(`${API_URL}/leaderboard`);
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      const data = await res.json();
      setLeaderboard(data);
    } catch (error) {
      console.error(error);
    }
  };

  const postResult = async (username, result) => {
    try {
      await fetch(`${API_URL}/leaderboard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, result }),
      });
      fetchLeaderboard();
    } catch (error) {
      console.error("Failed to post result:", error);
    }
  };

  useEffect(() => {
    const win = calculateWinner(board);
    if (win) {
      setWinner(win);
      if (mode === "1P") {
        if (win === "X") postResult(playerName, "win");
        else postResult(playerName, "loss");
      } else if (mode === "2P") {
        if (win === "X") {
          postResult(playerName, "win");
          postResult(opponentName, "loss");
        } else {
          postResult(playerName, "loss");
          postResult(opponentName, "win");
        }
      }
    } else if (board.every((c) => c)) {
      setWinner("Draw");
    }
  }, [board, mode, playerName, opponentName]);

  useEffect(() => {
    if (mode === "1P" && !winner && !isXNext) {
      const timer = setTimeout(() => {
        makeSmartAIMove();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [isXNext, winner, mode, board]);

  const handleClick = (index) => {
    if (board[index] || winner) return;
    if (mode === "1P" && !isXNext) return;

    const newBoard = [...board];
    newBoard[index] = isXNext ? "X" : "O";
    setBoard(newBoard);
    setIsXNext(!isXNext);
  };

  const makeSmartAIMove = () => {
    const empty = board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
    if (empty.length === 0) return;

    for (let i of empty) {
      const test = [...board];
      test[i] = "O";
      if (calculateWinner(test) === "O") {
        setBoard(test);
        setIsXNext(true);
        return;
      }
    }

    for (let i of empty) {
      const test = [...board];
      test[i] = "X";
      if (calculateWinner(test) === "X") {
        const test2 = [...board];
        test2[i] = "O";
        setBoard(test2);
        setIsXNext(true);
        return;
      }
    }

    const random = empty[Math.floor(Math.random() * empty.length)];
    const newBoard = [...board];
    newBoard[random] = "O";
    setBoard(newBoard);
    setIsXNext(true);
  };

  const handleReset = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
  };

  const handleModeSelect = (m) => {
    if (m === "1P") {
      setOpponentName("AI");
    }
    setMode(m);
    handleReset();
  };

  // Main Menu Screen
  if (!mode) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col items-center justify-center p-4 font-sans">
        <h1 className="text-5xl font-bold mb-8 text-cyan-400 drop-shadow-lg">
          Tic Tac Toe
        </h1>
        
        <div className="bg-slate-800 p-8 rounded-xl shadow-2xl w-full max-w-md border border-slate-700">
          <input
            className="bg-slate-700 border border-slate-600 rounded-md px-4 py-3 w-full mb-4 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            placeholder="Enter your username"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
          />
          <button
            className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-3 px-4 rounded w-full mb-3 transition-colors duration-200 shadow-lg disabled:bg-slate-600 disabled:cursor-not-allowed"
            onClick={() => handleModeSelect("1P")}
            disabled={!playerName}
          >
            1 Player (vs AI)
          </button>
          <button
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-4 rounded w-full transition-colors duration-200 shadow-lg disabled:bg-slate-600 disabled:cursor-not-allowed"
            onClick={() => {
              const opp = prompt("Enter second player name:");
              if (opp) {
                setOpponentName(opp);
                handleModeSelect("2P");
              }
            }}
            disabled={!playerName}
          >
            2 Players
          </button>

          <h3 className="text-2xl font-semibold mt-10 mb-4 text-center text-slate-300">
            Leaderboard
          </h3>
          <div className="overflow-y-auto max-h-60">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-slate-800">
                <tr className="border-b border-slate-600">
                  <th className="p-2 text-slate-400 font-semibold">Username</th>
                  <th className="p-2 text-slate-400 font-semibold">Wins</th>
                  <th className="p-2 text-slate-400 font-semibold">Losses</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row) => (
                  <tr
                    key={row.id || row.username}
                    className="border-b border-slate-700 last:border-b-0"
                  >
                    <td className="p-2 font-medium">{row.username}</td>
                    <td className="p-2 text-emerald-400">{row.wins}</td>
                    <td className="p-2 text-rose-400">{row.losses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Game Screen
  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col items-center justify-center p-4 font-sans">
      <h1 className="text-5xl font-bold mb-6 text-cyan-400 drop-shadow-lg">
        Tic Tac Toe
      </h1>
      
      <div className="grid grid-cols-3 gap-3 mb-6 shadow-2xl">
        {board.map((cell, i) => (
          <button
            key={i}
            className="w-24 h-24 sm:w-28 sm:h-28 bg-slate-800 rounded-lg flex items-center justify-center text-5xl font-bold cursor-pointer transition-all duration-200 hover:bg-slate-700 border-2 border-slate-800"
            onClick={() => handleClick(i)}
            disabled={!!cell || !!winner || (mode === '1P' && !isXNext)}
          >
            <span
              className={`transition-all duration-300 ${
                cell === "X"
                  ? "text-rose-400"
                  : "text-yellow-400"
              }`}
            >
              {cell}
            </span>
          </button>
        ))}
      </div>

      <p className="text-2xl mb-6 h-8">
        {winner ? (
          winner === "Draw" ? (
            <span className="text-yellow-400">😐 It's a draw!</span>
          ) : (
            <span className="text-emerald-400">
              🎉 Winner: {winner === "X" ? playerName : opponentName}!
            </span>
          )
        ) : (
          `Next: ${isXNext ? playerName : opponentName} (${
            isXNext ? "X" : "O"
          })`
        )}
      </p>

      <div className="flex gap-4">
        <button
          className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-200 shadow-lg"
          onClick={handleReset}
        >
          Restart
        </button>
        <button
          className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-200 shadow-lg"
          onClick={() => {
            setMode(null);
            handleReset();
          }}
        >
          Main Menu
        </button>
      </div>
    </div>
  );
}

function calculateWinner(squares) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // (x)rows       [0, 1, 2]
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // (y)coloums    [3, 4, 5]
    [0, 4, 8], [2, 4, 6],            // (/)diagonals  [6, 7, 8]
  ];
  for (let [a, b, c] of lines) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
}

export default App;