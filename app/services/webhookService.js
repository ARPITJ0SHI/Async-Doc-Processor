const axios = require("axios");

const deliver = async (job) => {
  if (!job.webhook_url) return;

  const payload = job.toJSON();
  const headers = {
    "X-Job-Id": job.id,
    "X-Job-Status": job.status,
    "Content-Type": "application/json",
  };

  try {
    await axios.post(job.webhook_url, payload, { headers, timeout: 10000 });
    console.log(`[WEBHOOK] Delivered for job ${job.id}`);
  } catch (err) {
    console.warn(`[WEBHOOK] Failed for job ${job.id}, retrying in 2s...`);
    await new Promise((r) => setTimeout(r, 2000));
    try {
      await axios.post(job.webhook_url, payload, { headers, timeout: 10000 });
      console.log(`[WEBHOOK] Retry success for job ${job.id}`);
    } catch {
      console.warn(`[WEBHOOK] Retry failed for job ${job.id}`);
    }
  }
};

module.exports = { deliver };
