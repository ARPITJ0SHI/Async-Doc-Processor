# Document Processing API

A robust, production-ready backend system for asynchronous document processing using Node.js, Express, BullMQ, and PostgreSQL.

## 🚀 Key Features

- **Asynchronous Processing**: Immediate API response with background workers handling the heavy lift.
- **Job Status Tracking**: Real-time state management (`queued`, `processing`, `completed`, `failed`).
- **File & URL Support**: Handle document uploads or remote file URLs.
- **Rate Limiting**: Protection against abuse (30 req/min for submissions, 60 req/min for reads).
- **Redis Caching**: Performance optimization for terminal job states (5s TTL).
- **Webhook Callbacks**: Automatic POST notifications on job completion/failure with retry logic.
- **BullBoard UI**: Built-in dashboard for real-time queue monitoring.

## 🛠️ Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Queue**: BullMQ with Redis
- **ORM**: Sequelize with PostgreSQL
- **Monitoring**: BullBoard

---

## 🏃 Quick Start

### Prerequisites
- Docker & Docker Compose
- *OR* Local installations of Node.js, PostgreSQL, and Redis

### Using Docker (Recommended)
1. Clone the repository and navigate to the root directory.
2. Run the following command:
   ```bash
   docker compose up --build
   ```
   *The system will automatically initialize the database, synchronize models, and start both the API and background workers.*

### Manual Setup
1. **Environment**: Copy `.env` and configure your `DATABASE_URL` and `REDIS_URL`.
2. **Install**: `npm install`
3. **Run**: `npm start`

---

## 📜 API Documentation

### 1. Submit Job
- **URL**: `POST /api/v1/jobs`
- **Body (JSON)**: `{"url": "https://example.com/doc.pdf", "webhookUrl": "optional"}`
- **Body (Form Data)**: `file` field with document binary.

### 2. Get Job Status
- **URL**: `GET /api/v1/jobs/:jobId`
- **Note**: Responses are cached in Redis for 5 seconds for completed/failed jobs to minimize DB load.

### 3. List All Jobs
- **URL**: `GET /api/v1/jobs`
- **Query Params**: `status` (filter), `page`, `limit` (pagination).

### 4. Queue Dashboard
- **URL**: `http://localhost:3000/admin/queues`
- **Access**: Visual monitoring of active, waiting, and failed jobs.

---

## 🏗️ Architecture & Design Decisions

### 1. Service-Oriented Logic
Logic is separated into clear domains:
- **Controllers**: Handle HTTP request/response flow.
- **Services**: Encapsulate complex business logic like Queue management (`queueWorker.js`) and Webhook delivery (`webhookService.js`).
- **Models**: Standardized Sequelize definitions representing the `jobs` table.

### 2. Consolidated Worker
To minimize architectural complexity while maintaining scalability, the Queue definition and Worker processor are consolidated in `app/services/queueWorker.js`. This prevents "folder-bloat" while keeping the async logic isolated from the main API thread.

### 3. Performance & Reliability
- **Concurrency**: The system is tuned to handle 5 concurrent processing jobs per worker instance.
- **Retries**: BullMQ handles unexpected failures with a 3-attempt exponential backoff strategy.
- **Caching**: We only cache terminal states (`completed`, `failed`) because they are immutable, ensuring users always see the latest transition state for `queued` or `processing` jobs.

### 4. Document "Processing"
- **Local Files**: The system reads actual file contents to compute real word and line counts.
- **URLs**: To avoid external network dependencies during this demonstration, URL jobs simulate processing by acknowledging the fetch and returning metadata.

---

## 🧪 Testing

Run the automated test suite to verify all requirements (Health, Submissions, Pagination, Caching, Rate Limiting):

```bash
npm run test
```

---

## Assumptions
- PostgreSQL and Redis are available on their standard ports if running locally.
- Uploaded files are saved to the local `uploads/` directory (mapped as a volume in Docker).
- Webhook delivery assumes the provided URL is a valid POST endpoint reachable by the server.
