const { Job } = require("../models");
const { docQueue } = require("../services/queueWorker");
const redis = require("../config/redis");

const VALID_STATUSES = new Set(["queued", "processing", "completed", "failed"]);
const submitJob = async (req, res, next) => {
  try {
    const hasFile = !!req.file;
    const hasUrl = !!(req.body && req.body.url);

    if (!hasFile && !hasUrl) {
      return res.status(400).json({
        status: 400,
        message: "Provide a 'file' (multipart) or 'url' (JSON body)",
      });
    }

    if (hasUrl) {
      try {
        const parsed = new URL(req.body.url);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          return res.status(400).json({ status: 400, message: "URL must be HTTP or HTTPS" });
        }
      } catch {
        return res.status(400).json({ status: 400, message: "Invalid URL format" });
      }
    }

    const job = await Job.create({
      source_type: hasFile ? "file" : "url",
      file_name: hasFile ? req.file.originalname : null,
      file_path: hasFile ? req.file.filename : null,
      file_size: hasFile ? req.file.size : null,
      file_url: hasUrl ? req.body.url : null,
      webhook_url: req.body.webhookUrl || null,
    });

    await docQueue.add("process", { jobId: job.id }, { jobId: job.id });

    console.log(`[SUBMIT] Job ${job.id} queued (${job.source_type})`);

    return res.status(201).json({
      status: 201,
      message: "Job created successfully",
      data: {
        jobId: job.id,
        status: job.status,
        createdAt: job.created_at,
      },
    });
  } catch (err) {
    console.error("[ERROR] submitJob:", err.message);
    next(err);
  }
};

const getJobById = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    // Check cache for completed/failed
    const cached = await redis.get(`cache:${jobId}`);
    if (cached) {
      return res.status(200).json({
        status: 200,
        message: "Job fetched successfully (cached)",
        data: JSON.parse(cached),
      });
    }

    const job = await Job.findByPk(jobId);
    if (!job) {
      return res.status(404).json({ status: 404, message: "Job not found" });
    }

    // Cache immutable states
    if (["completed", "failed"].includes(job.status)) {
      await redis.setex(`cache:${job.id}`, 5, JSON.stringify(job));
    }

    return res.status(200).json({
      status: 200,
      message: "Job fetched successfully",
      data: job,
    });
  } catch (err) {
    console.error("[ERROR] getJobById:", err.message);
    next(err);
  }
};


const listJobs = async (req, res, next) => {
  try {
    const { status, page: rawPage, limit: rawLimit } = req.query;

    if (status !== undefined && !VALID_STATUSES.has(status)) {
      return res.status(400).json({
        error: `Invalid status.`,
      });
    }

    const page = Math.max(1, parseInt(rawPage) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(rawLimit) || 20));
    const where = status ? { status } : {};

    const { count: total, rows: jobs } = await Job.findAndCountAll({
      where,
      order: [["created_at", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });

    return res.status(200).json({
      status: 200,
      message: "Jobs fetched successfully",
      data: { total, page, limit, jobs },
    });
  } catch (err) {
    console.error("[ERROR] listJobs:", err.message);
    next(err);
  }
};

module.exports = { submitJob, getJobById, listJobs };
