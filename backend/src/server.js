const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const path = require("path");
const { createServer } = require("http");
const { Server } = require("socket.io");

const SupportRequest = require("./models/SupportRequest");
const productRouter = require("./routes/productRouter");
const cartRouter = require("./routes/cartRouter");
const userRouter = require("./routes/userRouter");
const adminRoutes = require("./routes/adminRoutes");
const vnpayRoutes = require("./routes/vnpayRoutes");
const momoRoutes = require("./routes/momoRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const orderRoutes = require("./routes/orderRoutes");
const bankRoutes = require("./routes/bankRoutes");
const supportRoutes = require("./routes/supportRouter");
const articleRouter = require("./routes/articleRouter");
const pharmacyRouter = require("./routes/pharmacyRouter");


dotenv.config();
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(
  session({
    name: "sessionId",
    secret: process.env.SESSION_SECRET || "PharmacySessionSecret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      ttl: 24 * 60 * 60,
    }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

app.use("/uploads", express.static("uploads"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/products", productRouter);
app.use("/api/carts", cartRouter);
// Removed duplicate GitHub OAuth route - using NextAuth instead
app.use("/api/support", supportRoutes);
app.use("/api/users", userRouter);
app.use("/api/users", adminRoutes);
app.use("/api/payment/vnpay", vnpayRoutes);
app.use("/api/payment/momo", momoRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/bank", bankRoutes);
app.use("/api/articles", articleRouter);
app.use("/api/pharmacies", pharmacyRouter);


app.get("/api/provinces", async (req, res) => {
  try {
    const response = await fetch("https://provinces.open-api.vn/api/?depth=3");
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error("Lỗi khi lấy dữ liệu tỉnh/thành:", err);
    res.status(500).json({ error: "Không thể tải dữ liệu địa chỉ" });
  }
});

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);
const socketIo = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.set("socketIo", socketIo);

socketIo.on("connection", (socket) => {
  console.log(`[Socket] User connected: ${socket.id}`);

  if (socket.handshake.auth && socket.handshake.auth.token) {
    console.log(`[Socket] Admin authenticated: ${socket.id}`);
  }

  socket.on("join_request", (requestId) => {
    socket.join(requestId);
    console.log(`[Socket] ${socket.id} joined room: ${requestId}`);
  });

  socket.on("send_message", async (data) => {
    try {
      const { requestId, message, senderType, customerName, timestamp } = data;

      if (!requestId) {
        console.error("[Socket] Missing requestId in send_message");
        return;
      }

      const messageTime = timestamp ? new Date(timestamp) : new Date();

      const newHistoryItem = {
        type: senderType,
        message: message,
        time: messageTime,
      };

      let updatedRequest;
      const existingRequest = await SupportRequest.findById(requestId);

      if (!existingRequest) {
        if (senderType === "client") {
          const newRequest = new SupportRequest({
            _id: requestId,
            customerName: customerName || "Khách hàng",
            summary:
              message.length > 100
                ? message.substring(0, 100) + "..."
                : message,
            status: "new",
            history: [newHistoryItem],
          });

          updatedRequest = await newRequest.save();
          console.log(`[Socket] Created new request: ${requestId}`);

          socketIo.emit("new_request", updatedRequest);
        }
      } else {
        const isDuplicate = existingRequest.history.some(
          (msg) =>
            msg.message === message &&
            new Date(msg.time).getTime() === messageTime.getTime() &&
            msg.type === senderType
        );

        if (isDuplicate) {
          console.log(`[Socket] Duplicate message for ${requestId}, skipping`);
          return;
        }

        const updateData = {
          $push: { history: newHistoryItem },
          updatedAt: new Date(),
        };

        if (senderType === "staff") {
          updateData.status = "in_progress";
          updateData.assignedTo = socket.id;
        } else if (
          senderType === "client" &&
          existingRequest.status === "new"
        ) {
          updateData.status = "in_progress";
        }

        updatedRequest = await SupportRequest.findByIdAndUpdate(
          requestId,
          updateData,
          { new: true }
        );

        console.log(`[Socket] Updated request: ${requestId}`);
      }

      if (updatedRequest) {
        const messageToBroadcast = {
          type: senderType,
          message: message,
          time: messageTime.toISOString(),
          requestId: requestId,
        };

        socketIo.to(requestId).emit("receive_message", messageToBroadcast);

        socketIo.emit("request_updated", updatedRequest);
      }
    } catch (error) {
      console.error("[Socket] Error in send_message:", error);
    }
  });

  socket.on("status_update", async (data) => {
    try {
      const { requestId, status } = data;
      console.log(
        `[Socket] Status update requested: ${requestId} -> ${status}`
      );

      const updatedRequest = await SupportRequest.findByIdAndUpdate(
        requestId,
        {
          status: status,
          updatedAt: new Date(),
          ...(status === "completed" ? { assignedTo: "system" } : {}),
        },
        { new: true }
      );

      if (updatedRequest) {
        socketIo.to(requestId).emit("status_update", data);
        socketIo.emit("status_update", data);
        socketIo.emit("request_updated", updatedRequest);

        console.log(`[Socket] Status updated: ${requestId} -> ${status}`);
      }
    } catch (error) {
      console.error("[Socket] Error updating status:", error);
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(`[Socket] User disconnected: ${socket.id}, Reason: ${reason}`);
  });

  socket.on("error", (error) => {
    console.error(`[Socket] Error for ${socket.id}:`, error);
  });

  socket.on("request_deleted", (data) => {
    const { requestId } = data;
    console.log(`[Socket] Request deleted: ${requestId}`);

    // Gửi thông báo đến tất cả admin
    socketIo.emit("request_deleted", data);

    // Rời khỏi room nếu có
    socketIo.in(requestId).socketsLeave(requestId);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server chạy tại http://localhost:${PORT}`);
});
