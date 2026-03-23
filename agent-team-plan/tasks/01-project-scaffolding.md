# Task 01: Project Scaffolding & Configuration

**Assignee:** Architect Teammate
**Priority:** Critical (Blocker for all other tasks)
**Estimated Time:** 1 hour
**Dependencies:** None

---

## Objective

Initialize the TypeScript + MongoDB project with a clean, professional folder structure, all necessary dependencies, environment configuration, and base server setup.

## Acceptance Criteria

### Node.js / TypeScript Setup
- [ ] Initialize Node.js project with `package.json` (name: `food-ordering-pos`)
- [ ] Configure TypeScript with strict mode (`tsconfig.json`)
- [ ] Install and configure core dependencies:
  - `express` + `@types/express`
  - `mongoose` + `@types/mongoose`
  - `dotenv`
  - `zod` (validation)
  - `cors`, `helmet` (security)
  - `ts-node-dev` (development)
- [ ] Install dev dependencies:
  - `typescript`, `jest`, `ts-jest`, `@types/jest`
  - `eslint`, `prettier`
  - `supertest` + `@types/supertest`

### Docker Setup (Single-Command Startup)
- [ ] Create `Dockerfile` for the backend:
  - Multi-stage build (builder → production)
  - Stage 1: `node:18-alpine` — install deps, compile TS
  - Stage 2: `node:18-alpine` — copy only `dist/` + `node_modules` (production)
  - Expose port 3000
  - `CMD ["node", "dist/server.js"]`
- [ ] Create `.dockerignore` (node_modules, dist, .env, .git, coverage, bruno)
- [ ] Create `docker-compose.yml`:
  ```yaml
  version: "3.9"
  services:
    mongodb:
      image: mongo:7
      container_name: food-pos-mongo
      ports:
        - "27017:27017"
      volumes:
        - mongo-data:/data/db
      healthcheck:
        test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
        interval: 10s
        timeout: 5s
        retries: 5

    backend:
      build: .
      container_name: food-pos-api
      ports:
        - "3000:3000"
      environment:
        - PORT=3000
        - MONGODB_URI=mongodb://mongodb:27017/food-ordering-pos
        - NODE_ENV=development
        - JWT_SECRET=dev-secret-key
      depends_on:
        mongodb:
          condition: service_healthy
      volumes:
        - ./src:/app/src   # Hot-reload in dev
      restart: unless-stopped

  volumes:
    mongo-data:
  ```
- [ ] Create `docker-compose.dev.yml` override for development (uses `ts-node-dev` instead of compiled JS):
  ```yaml
  version: "3.9"
  services:
    backend:
      build:
        context: .
        target: builder
      command: npx ts-node-dev --respawn --transpile-only src/server.ts
      volumes:
        - .:/app
        - /app/node_modules
  ```
- [ ] **Single-command startup:** `docker compose up --build` starts MongoDB + backend
- [ ] Dev mode: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build`

### Environment & Config
- [ ] Create `.env.example` with:
  ```
  PORT=3000
  MONGODB_URI=mongodb://mongodb:27017/food-ordering-pos
  NODE_ENV=development
  JWT_SECRET=your-secret-key-here
  ```
- [ ] Create folder structure:
  ```
  src/
  ├── config/         # DB connection, env config
  ├── models/         # Mongoose schemas
  ├── routes/         # Express route definitions
  ├── controllers/    # Request handlers
  ├── services/       # Business logic layer
  ├── middlewares/     # Auth, error handling, validation
  ├── utils/          # Helpers, constants
  ├── types/          # TypeScript interfaces/types
  └── app.ts          # Express app setup
      server.ts       # Entry point
  ```
- [ ] Create `src/config/database.ts` with Mongoose connection logic (retry, graceful shutdown)
- [ ] Create `src/app.ts` with Express app setup (JSON parsing, CORS, helmet, base error handler)
- [ ] Create `src/server.ts` entry point
- [ ] Add npm scripts: `dev`, `build`, `start`, `test`, `lint`, `docker:up`, `docker:dev`, `docker:down`
- [ ] Verify the entire stack starts with a single command: `docker compose up --build`

## Technical Notes

- Use ES modules syntax with TypeScript
- Mongoose connection should support connection pooling
- Error handling middleware should return consistent JSON error responses
- Include a health-check endpoint at `GET /api/health`
- MongoDB runs inside Docker — no local MongoDB installation required
- The `depends_on` with `service_healthy` ensures the backend waits for MongoDB to be ready
- Use named volumes (`mongo-data`) for persistent data across container restarts
- Keep the Dockerfile optimized: leverage Docker layer caching by copying `package*.json` first, then `npm ci`, then source code
