import { Server } from "socket.io";
import { getFirebaseAuth } from "./config/firebase.js";
import User from "./models/User.js";
import { env } from "./config/env.js";

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, { cors: { origin: env.clientOrigins, credentials: true } });

  // Same Firebase token as the REST API
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("unauthorized"));
      const decoded = await getFirebaseAuth().verifyIdToken(token);
      const user = await User.findOne({ firebaseUid: decoded.uid, isActive: true }).select("_id");
      if (!user) return next(new Error("unauthorized"));
      socket.data.userId = String(user._id);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
};

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};
