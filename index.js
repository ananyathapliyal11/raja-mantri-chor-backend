const express = require("express");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(express.json());

// In-memory storage
const rooms = {};

// Game constants
const ROLES = ["Raja", "Mantri", "Chor", "Sipahi"];
const POINTS = {
  Raja: 1000,
  Mantri: 800,
  Sipahi: 500,
  Chor: 0
};

/* ======================
   CREATE ROOM
====================== */
app.post("/room/create", (req, res) => {
  const roomId = uuidv4();
  const playerId = uuidv4();

  rooms[roomId] = {
    players: [
      {
        id: playerId,
        name: req.body.name || "Player1",
        role: null,
        score: 0
      }
    ],
    status: "waiting",
    mantriGuess: null
  };

  res.json({ roomId, playerId });
});

/* ======================
   JOIN ROOM
====================== */
app.post("/room/join", (req, res) => {
  const { roomId, name } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  if (room.players.length >= 4) {
    return res.status(400).json({ error: "Room is full" });
  }

  const playerId = uuidv4();
  room.players.push({
    id: playerId,
    name: name,
    role: null,
    score: 0
  });

  res.json({ playerId });
});

/* ======================
   LIST PLAYERS
====================== */
app.get("/room/players/:roomId", (req, res) => {
  const room = rooms[req.params.roomId];

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const players = room.players.map(player => ({
    id: player.id,
    name: player.name
  }));

  res.json(players);
});

/* ======================
   ASSIGN ROLES
====================== */
app.post("/room/assign/:roomId", (req, res) => {
  const room = rooms[req.params.roomId];

  if (!room || room.players.length !== 4) {
    return res.status(400).json({ error: "Exactly 4 players required" });
  }

  const shuffledRoles = [...ROLES].sort(() => Math.random() - 0.5);

  room.players.forEach((player, index) => {
    player.role = shuffledRoles[index];
    player.score = POINTS[player.role];
  });

  room.status = "assigned";
  res.json({ message: "Roles assigned successfully" });
});

/* ======================
   VIEW MY ROLE
====================== */
app.get("/role/me/:roomId/:playerId", (req, res) => {
  const room = rooms[req.params.roomId];

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  const player = room.players.find(p => p.id === req.params.playerId);

  if (!player) {
    return res.status(404).json({ error: "Player not found" });
  }

  res.json({ role: player.role });
});

/* ======================
   MANTRI GUESS
====================== */
app.post("/guess/:roomId", (req, res) => {
  const room = rooms[req.params.roomId];

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  room.mantriGuess = req.body.guessedPlayerId;
  res.json({ message: "Guess submitted" });
});

/* ======================
   FINAL RESULT
====================== */
app.get("/result/:roomId", (req, res) => {
  const room = rooms[req.params.roomId];

  if (!room || !room.mantriGuess) {
    return res.status(400).json({ error: "Game not completed" });
  }

  const chor = room.players.find(p => p.role === "Chor");
  const mantri = room.players.find(p => p.role === "Mantri");
  const sipahi = room.players.find(p => p.role === "Sipahi");

  // If guess is wrong, Chor steals points
  if (room.mantriGuess !== chor.id) {
    chor.score += mantri.score + sipahi.score;
    mantri.score = 0;
    sipahi.score = 0;
  }

  room.status = "completed";
  res.json(room.players);
});

/* ======================
   START SERVER
====================== */
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
