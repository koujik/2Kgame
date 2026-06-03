import { useState, useEffect, useCallback } from "react";

const SIZE = 4;

function createEmptyGrid() {
  return Array(SIZE).fill(null).map(() => Array(SIZE).fill(0));
}

function addRandomTile(grid) {
  const empty = [];
  grid.forEach((row, r) => row.forEach((val, c) => { if (!val) empty.push([r, c]); }));
  if (!empty.length) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const newGrid = grid.map(row => [...row]);
  newGrid[r][c] = Math.random() < 0.9 ? 2 : 4;
  return newGrid;
}

function initGrid() {
  let g = createEmptyGrid();
  g = addRandomTile(g);
  g = addRandomTile(g);
  return g;
}

function slideRow(row) {
  let arr = row.filter(v => v !== 0);
  let score = 0;
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === arr[i + 1]) {
      arr[i] *= 2;
      score += arr[i];
      arr.splice(i + 1, 1);
    }
  }
  while (arr.length < SIZE) arr.push(0);
  return { row: arr, score };
}

function moveLeft(grid) {
  let score = 0;
  const newGrid = grid.map(row => {
    const { row: newRow, score: s } = slideRow(row);
    score += s;
    return newRow;
  });
  return { grid: newGrid, score };
}

function rotateGrid(grid) {
  return grid[0].map((_, c) => grid.map(row => row[c]).reverse());
}

function move(grid, dir) {
  let g = grid.map(r => [...r]);
  let totalScore = 0;
  if (dir === "left") {
    const r = moveLeft(g); g = r.grid; totalScore = r.score;
  } else if (dir === "right") {
    g = g.map(row => [...row].reverse());
    const r = moveLeft(g); g = r.grid; totalScore = r.score;
    g = g.map(row => [...row].reverse());
  } else if (dir === "up") {
    g = rotateGrid(rotateGrid(rotateGrid(g)));
    const r = moveLeft(g); g = r.grid; totalScore = r.score;
    g = rotateGrid(g);
  } else if (dir === "down") {
    g = rotateGrid(g);
    const r = moveLeft(g); g = r.grid; totalScore = r.score;
    g = rotateGrid(rotateGrid(rotateGrid(g)));
  }
  return { grid: g, score: totalScore };
}

function gridsEqual(a, b) {
  return a.every((row, r) => row.every((val, c) => val === b[r][c]));
}

function isGameOver(grid) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!grid[r][c]) return false;
      if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return false;
      if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return false;
    }
  }
  return true;
}

const TILE_STYLES = {
  0:    { bg: "#ede0d0", color: "#ede0d0" },
  2:    { bg: "#eee4da", color: "#776e65" },
  4:    { bg: "#ede0c8", color: "#776e65" },
  8:    { bg: "#f2b179", color: "#f9f6f2" },
  16:   { bg: "#f59563", color: "#f9f6f2" },
  32:   { bg: "#f67c5f", color: "#f9f6f2" },
  64:   { bg: "#f65e3b", color: "#f9f6f2" },
  128:  { bg: "#edcf72", color: "#f9f6f2" },
  256:  { bg: "#edcc61", color: "#f9f6f2" },
  512:  { bg: "#edc850", color: "#f9f6f2" },
  1024: { bg: "#edc53f", color: "#f9f6f2" },
  2048: { bg: "#edc22e", color: "#f9f6f2" },
};

function getTileStyle(val) {
  return TILE_STYLES[val] || { bg: "#3c3a32", color: "#f9f6f2" };
}

function fontSize(val) {
  if (val >= 1024) return "1.2rem";
  if (val >= 128) return "1.5rem";
  return "1.8rem";
}

export default function App() {
  const [grid, setGrid] = useState(initGrid);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [newTiles, setNewTiles] = useState([]);

  const handleMove = useCallback((dir) => {
    if (gameOver) return;
    setGrid(prev => {
      const { grid: moved, score: gained } = move(prev, dir);
      if (gridsEqual(prev, moved)) return prev;
      const withTile = addRandomTile(moved);
      // find new tile
      const added = [];
      withTile.forEach((row, r) => row.forEach((v, c) => {
        if (moved[r][c] === 0 && v !== 0) added.push(`${r}-${c}`);
      }));
      setNewTiles(added);
      setTimeout(() => setNewTiles([]), 200);
      setScore(s => {
        const next = s + gained;
        setBest(b => Math.max(b, next));
        return next;
      });
      if (withTile.some(row => row.includes(2048))) setWon(true);
      if (isGameOver(withTile)) setGameOver(true);
      return withTile;
    });
  }, [gameOver]);

  useEffect(() => {
    const onKey = (e) => {
      const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      if (map[e.key]) { e.preventDefault(); handleMove(map[e.key]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleMove]);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    setTouchStart({ x: t.clientX, y: t.clientY });
  };

  const onTouchEnd = (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const absDx = Math.abs(dx), absDy = Math.abs(dy);
    if (Math.max(absDx, absDy) < 20) return;
    if (absDx > absDy) handleMove(dx > 0 ? "right" : "left");
    else handleMove(dy > 0 ? "down" : "up");
    setTouchStart(null);
  };

  const restart = () => {
    setGrid(initGrid());
    setScore(0);
    setGameOver(false);
    setWon(false);
  };

  const btnStyle = {
    background: "#bbada0",
    color: "#f9f6f2",
    border: "none",
    borderRadius: 10,
    fontSize: "1.8rem",
    cursor: "pointer",
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    WebkitTapHighlightColor: "transparent",
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#faf8f3",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Georgia', serif",
      padding: "20px",
      userSelect: "none",
    }}>
      {/* Header */}
      <div style={{ width: "100%", maxWidth: 360, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1 style={{ fontSize: "2.8rem", fontWeight: "bold", color: "#776e65", margin: 0, letterSpacing: "-2px" }}>2048</h1>
          <div style={{ display: "flex", gap: 8 }}>
            {[["SCORE", score], ["BEST", best]].map(([label, val]) => (
              <div key={label} style={{
                background: "#bbada0", borderRadius: 6, padding: "6px 14px",
                textAlign: "center", minWidth: 64,
              }}>
                <div style={{ fontSize: "0.6rem", color: "#eee4da", fontWeight: "bold", letterSpacing: 1 }}>{label}</div>
                <div style={{ fontSize: "1.1rem", color: "#fff", fontWeight: "bold" }}>{val}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <p style={{ color: "#a09688", fontSize: "0.8rem", margin: 0 }}>タイルを合わせて <strong>2048</strong> を作ろう</p>
          <button onClick={restart} style={{
            background: "#8f7a66", color: "#f9f6f2", border: "none",
            borderRadius: 6, padding: "7px 14px", fontSize: "0.8rem",
            fontWeight: "bold", cursor: "pointer", letterSpacing: 0.5,
          }}>新しいゲーム</button>
        </div>
      </div>

      {/* Board */}
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{
          background: "#bbada0",
          borderRadius: 12,
          padding: 10,
          display: "grid",
          gridTemplateColumns: `repeat(${SIZE}, 1fr)`,
          gap: 10,
          width: "100%",
          maxWidth: 360,
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            const key = `${r}-${c}`;
            const isNew = newTiles.includes(key);
            const style = getTileStyle(val);
            return (
              <div key={key} style={{
                background: style.bg,
                color: style.color,
                borderRadius: 8,
                aspectRatio: "1",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: fontSize(val),
                fontWeight: "bold",
                transition: "background 0.1s",
                transform: isNew ? "scale(0.5)" : "scale(1)",
                animation: isNew ? "pop 0.15s ease forwards" : "none",
              }}>
                {val !== 0 ? val : ""}
              </div>
            );
          })
        )}

        {/* Overlay */}
        {(gameOver || won) && (
          <div style={{
            position: "absolute", inset: 0, borderRadius: 12,
            background: "rgba(238,228,218,0.88)",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 16,
          }}>
            <div style={{ fontSize: "1.8rem", fontWeight: "bold", color: won ? "#f65e3b" : "#776e65" }}>
              {won ? "🎉 クリア！" : "ゲームオーバー"}
            </div>
            <button onClick={restart} style={{
              background: "#8f7a66", color: "#fff", border: "none",
              borderRadius: 8, padding: "12px 28px", fontSize: "1rem",
              fontWeight: "bold", cursor: "pointer",
            }}>もう一度</button>
          </div>
        )}
      </div>

      {/* 方向ボタン */}
      <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "75px 75px 75px", gridTemplateRows: "75px 75px", gap: 8 }}>
        <div />
        <button onClick={() => handleMove("up")} style={btnStyle}>▲</button>
        <div />
        <button onClick={() => handleMove("left")} style={btnStyle}>◀</button>
        <button onClick={() => handleMove("down")} style={btnStyle}>▼</button>
        <button onClick={() => handleMove("right")} style={btnStyle}>▶</button>
      </div>

      <style>{`
        @keyframes pop {
          0% { transform: scale(0.5); }
          80% { transform: scale(1.1); }
          100% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
