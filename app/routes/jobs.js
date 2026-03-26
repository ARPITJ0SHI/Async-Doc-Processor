const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const { submitJob, getJobById, listJobs } = require("../controllers/jobController");
const { submitLimiter, readLimiter } = require("../middlewares/rateLimit");

// Multer config
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, path.join(__dirname, "../../uploads")),
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/", submitLimiter, upload.single("file"), submitJob);
router.get("/", readLimiter, listJobs);
router.get("/:jobId", readLimiter, getJobById);

module.exports = router;
