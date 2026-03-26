const IORedis = require("ioredis");

const { REDIS_URL } = process.env;

const redis = new IORedis(REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

redis.on("connect", () => {
  console.log("• Connected to Redis");
});

redis.on("error", (err) => {
  console.error("Redis error:", err.message);
});

module.exports = redis;
