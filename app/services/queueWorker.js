const { Queue, Worker } = require("bullmq");
const fs = require("fs");
const path = require("path");
const redis = require("../config/redis");
const { Job } = require("../models");
const webhookService = require("./webhookService");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Queue
const docQueue = new Queue("docProcessingQueue", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: false,
    removeOnFail: false,
  },
});

// Worker
const worker = new Worker(
  "docProcessingQueue",
  async (bullJob) => {
    const { jobId } = bullJob.data;
    const start = Date.now();

    const job = await Job.findByPk(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);

    // Mark as processing
    await job.update({
      status: "processing",
      processing_started_at: new Date(),
      attempt_count: bullJob.attemptsMade + 1,
    });
    console.log(`[PROCESSING] Job ${jobId} (attempt ${bullJob.attemptsMade + 1})`);

    // Simulate processing (10-20 seconds delay)
    await sleep(rand(10000, 20000));

    // Build result from actual file content or URL
    let text = "";
    if (job.source_type === "file" && job.file_path) {
      const filePath = path.join(__dirname, "../../uploads", job.file_path);
      if (fs.existsSync(filePath)) {
        text = fs.readFileSync(filePath, "utf-8");
      }
    } else if (job.source_type === "url" && job.file_url) {
      text = `[Document fetched from ${job.file_url}]`;
    }

    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines = text.split(/\r?\n/).filter(Boolean);

    const result = {
      documentId: jobId,
      fileName: job.file_name || job.file_url || null,
      wordCount: words.length,
      lineCount: lines.length,
      fileSize: job.file_size || Buffer.byteLength(text, "utf-8"),
      processingTimeMs: Date.now() - start,
      extractedText: text.substring(0, 500) || "[no content]",
    };

    // Mark completed
    await job.update({ status: "completed", completed_at: new Date(), result });
    console.log(`[COMPLETED] Job ${jobId} in ${result.processingTimeMs}ms`);

    // Fire webhook
    await webhookService.deliver(job);
    return result;
  },
  { connection: redis, concurrency: 5, lockDuration: 30000 }
);

// Handle final failure after all retries
worker.on("failed", async (bullJob, err) => {
  if (bullJob && bullJob.attemptsMade >= 3) {
    const job = await Job.findByPk(bullJob.data.jobId);
    if (job) {
      await job.update({
        status: "failed",
        failed_at: new Date(),
        error: err.message,
        attempt_count: bullJob.attemptsMade,
      });
      console.error(`[FAILED] Job ${bullJob.data.jobId}: ${err.message}`);
      await webhookService.deliver(job);
    }
  }
});

worker.on("completed", (j) => console.log(`[DONE] Job ${j.data.jobId}`));

console.log("• Workers started (concurrency: 5)");

module.exports = { docQueue };
