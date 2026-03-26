require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { createBullBoard } = require("@bull-board/api");
const { BullMQAdapter } = require("@bull-board/api/bullMQAdapter");
const { ExpressAdapter } = require("@bull-board/express");
const { connectDb, sequelize } = require("./app/config/db");
const redis = require("./app/config/redis");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure uploads dir
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Health check
app.get("/health", async (_req, res) => {
  try {
    await sequelize.authenticate();
    await redis.ping();
    res.json({ status: "ok", uptime: process.uptime() });
  } catch (err) {
    res.status(503).json({ status: "error", error: err.message });
  }
});

// Routes
app.use("/api/v1", require("./app/routes"));

// Boot
const PORT = process.env.PORT || 3000;

connectDb().then(() => {
  // Start workers & get queue reference
  const { docQueue } = require("./app/services/queueWorker");

  // BullBoard UI
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath("/admin/queues");
  createBullBoard({
    queues: [new BullMQAdapter(docQueue)],
    serverAdapter,
  });
  app.use("/admin/queues", serverAdapter.getRouter());
  console.log("• BullBoard UI at /admin/queues");

  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
