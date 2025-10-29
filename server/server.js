import express from "express";
import cors from "cors";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

const app = express();
app.use(cors());
app.use(express.json());

// 🗃️ Connect to SQLite
const dbPromise = open({
  filename: "./leaderboard.db",
  driver: sqlite3.Database,
});

// Initialize DB
(async () => {
  const db = await dbPromise;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS leaderboard (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT,
      wins INTEGER DEFAULT 0,
      losses INTEGER DEFAULT 0
    )
  `);
})();

// 🏆 Get all leaderboard entries
app.get("/leaderboard", async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all("SELECT * FROM leaderboard ORDER BY wins DESC");
  res.json(rows);
});

// 🥇 Add or update score
app.post("/leaderboard", async (req, res) => {
  const { username, result } = req.body; // result = "win" | "loss"
  if (!username) return res.status(400).json({ error: "Missing username" });

  const db = await dbPromise;
  const existing = await db.get("SELECT * FROM leaderboard WHERE username = ?", username);

  if (existing) {
    if (result === "win")
      await db.run("UPDATE leaderboard SET wins = wins + 1 WHERE username = ?", username);
    else
      await db.run("UPDATE leaderboard SET losses = losses + 1 WHERE username = ?", username);
  } else {
    await db.run(
      "INSERT INTO leaderboard (username, wins, losses) VALUES (?, ?, ?)",
      username,
      result === "win" ? 1 : 0,
      result === "loss" ? 1 : 0
    );
  }

  const updated = await db.all("SELECT * FROM leaderboard ORDER BY wins DESC");
  res.json(updated);
});

app.listen(4000, () => console.log("✅ Server running on http://localhost:4000"));
