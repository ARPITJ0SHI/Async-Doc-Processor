const rateLimit = require("express-rate-limit");

const createRateLimiter = (windowMs = 60000, max = 60) =>
  rateLimit({
    windowMs,
    max,
    handler: (_req, res) => {
      res.status(429).json({
        status: 429,
        message: `Too many requests. Please try again later.`,
      });
    },
  });

// 30 req/min for submission
const submitLimiter = createRateLimiter(60000, 30);

// 60 req/min for read endpoints
const readLimiter = createRateLimiter(60000, 60);

module.exports = { createRateLimiter, submitLimiter, readLimiter };
