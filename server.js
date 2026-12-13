const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    },
    transports: ["websocket", "polling"]
  });

  // State
  // waitingUsers: Map of socketId => { id, socket, mode, interests, nickname }
  const waitingUsers = new Map();
  // userRooms: Map of socketId => { roomId, partnerId, mode }
  const userRooms = new Map();

  function broadcastOnlineCount() {
    const realConnected = io.engine.clientsCount;
    io.emit("online_count", {
      count: realConnected,
      waitingCount: waitingUsers.size
    });
  }

  function tryMatchUser(socketId) {
    const currentUser = waitingUsers.get(socketId);
    if (!currentUser) return;

    let bestMatch = null;
    let sharedInterests = [];

    // Search for other real waiting users with same chat mode
    for (const [candidateId, candidate] of waitingUsers.entries()) {
      if (candidateId === socketId) continue;
      if (candidate.mode !== currentUser.mode) continue;

      // Check if both users share interests
      const common = (currentUser.interests || []).filter(interest =>
        (candidate.interests || []).some(ci => ci.toLowerCase() === interest.toLowerCase())
      );

      if (common.length > 0) {
        bestMatch = candidate;
        sharedInterests = common;
        break; // prioritize shared interest match
      } else if (!bestMatch) {
        bestMatch = candidate;
      }
    }

    // If no same-mode match found, match with ANY waiting user (using text mode as common denominator)
    if (!bestMatch) {
      for (const [candidateId, candidate] of waitingUsers.entries()) {
        if (candidateId === socketId) continue;
        bestMatch = candidate;
        break;
      }
    }

    if (bestMatch) {
      // Remove both users from the waiting queue
      waitingUsers.delete(socketId);
      waitingUsers.delete(bestMatch.id);

      const roomId = `room_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      // If either user is text-only, match in text mode; otherwise video mode
      const activeMode = (currentUser.mode === "video" && bestMatch.mode === "video") ? "video" : "text";

      userRooms.set(socketId, { roomId, partnerId: bestMatch.id, mode: activeMode });
      userRooms.set(bestMatch.id, { roomId, partnerId: socketId, mode: activeMode });

      currentUser.socket.join(roomId);
      bestMatch.socket.join(roomId);

      currentUser.socket.emit("matched", {
        roomId,
        partnerId: bestMatch.id,
        isInitiator: true,
        mode: activeMode,
        partnerNickname: bestMatch.nickname || "Stranger",
        sharedInterests
      });

      bestMatch.socket.emit("matched", {
        roomId,
        partnerId: socketId,
        isInitiator: false,
        mode: activeMode,
        partnerNickname: currentUser.nickname || "Stranger",
        sharedInterests
      });

      console.log(`[MATCH SUCCESS] Real users connected: ${socketId} <-> ${bestMatch.id} in ${roomId} (Mode: ${activeMode})`);
      broadcastOnlineCount();
    }
  }

  function handleLeaveRoom(socket, notifyPartner = true) {
    const socketId = socket.id;
    const roomInfo = userRooms.get(socketId);

    if (roomInfo) {
      const { roomId, partnerId } = roomInfo;
      userRooms.delete(socketId);

      socket.leave(roomId);

      if (partnerId) {
        const partnerRoom = userRooms.get(partnerId);
        if (partnerRoom && partnerRoom.roomId === roomId) {
          userRooms.delete(partnerId);
          if (notifyPartner) {
            io.to(partnerId).emit("stranger_disconnected", {
              reason: "Stranger has disconnected."
            });
          }
        }
      }
    }

    waitingUsers.delete(socketId);
    broadcastOnlineCount();
  }

  io.on("connection", (socket) => {
    // Send immediate real online count
    socket.emit("online_count", {
      count: io.engine.clientsCount,
      waitingCount: waitingUsers.size
    });
    broadcastOnlineCount();

    // Join Matchmaking Queue
    socket.on("join_queue", ({ mode = "text", interests = [], nickname = "You" }) => {
      handleLeaveRoom(socket, true);

      waitingUsers.set(socket.id, {
        id: socket.id,
        socket,
        mode,
        interests: Array.isArray(interests) ? interests : [],
        nickname,
        joinedAt: Date.now()
      });

      socket.emit("searching", {
        message: "Looking for a stranger..."
      });

      tryMatchUser(socket.id);
      broadcastOnlineCount();
    });

    // Skip / Next Stranger
    socket.on("next_partner", ({ mode = "text", interests = [], nickname = "You" }) => {
      handleLeaveRoom(socket, true);

      waitingUsers.set(socket.id, {
        id: socket.id,
        socket,
        mode,
        interests: Array.isArray(interests) ? interests : [],
        nickname,
        joinedAt: Date.now()
      });

      socket.emit("searching", {
        message: "Looking for a stranger..."
      });

      tryMatchUser(socket.id);
      broadcastOnlineCount();
    });

    // Disconnect / Leave Chat
    socket.on("leave_chat", () => {
      handleLeaveRoom(socket, true);
      socket.emit("chat_ended");
    });

    // WebRTC Signaling Relay
    socket.on("signal", ({ to, signalData }) => {
      if (to) {
        io.to(to).emit("signal", {
          from: socket.id,
          signalData
        });
      }
    });

    // Chat Message
    socket.on("send_message", ({ text }) => {
      const roomInfo = userRooms.get(socket.id);
      if (!roomInfo || !text || typeof text !== "string") return;

      const trimmed = text.trim();
      if (!trimmed) return;

      const messageObj = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        senderId: socket.id,
        text: trimmed,
        timestamp: Date.now()
      };

      // Broadcast to both users in the room
      io.to(roomInfo.roomId).emit("chat_message", messageObj);
    });

    // Typing Status
    socket.on("typing", ({ isTyping }) => {
      const roomInfo = userRooms.get(socket.id);
      if (roomInfo && roomInfo.partnerId) {
        io.to(roomInfo.partnerId).emit("partner_typing", {
          isTyping: !!isTyping
        });
      }
    });

    // Fake Skip Toggle Relay
    socket.on("fake_skip", ({ isFake }) => {
      const roomInfo = userRooms.get(socket.id);
      if (roomInfo && roomInfo.partnerId) {
        io.to(roomInfo.partnerId).emit("partner_fake_skip", {
          isFake: !!isFake
        });
      }
    });

    socket.on("disconnect", () => {
      handleLeaveRoom(socket, true);
      broadcastOnlineCount();
    });
  });

  server.listen(port, (err) => {
    if (err) throw err;
    console.log(`> strangeLink ready on http://${hostname}:${port}`);
  });
});
