import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requestIdMiddleware } from './middlewares/requestId';
import { errorHandler } from './middlewares/errorHandler';
import routes from './routes';

const app = express();

// ─── Security Middlewares ───────────────────────────────────
app.use(helmet());
app.use(cors());

// ─── Body Parsing ───────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Request ID ─────────────────────────────────────────────
app.use(requestIdMiddleware);

// ─── Routes ─────────────────────────────────────────────────
app.use('/api', routes);

// ─── Error Handler (must be last) ───────────────────────────
app.use(errorHandler);

export default app;
