import cors from 'cors';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import { closeDatabase, connectToDatabase } from './config/db';
import expenseRoutes from './routes/expenseRoutes';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

app.get('/health', async (_req: Request, res: Response) => {
  try {
    const db = await connectToDatabase();
    await db.command({ ping: 1 });
    res.json({ status: 'ok', database: db.databaseName });
  } catch (error) {
    console.error('Healthcheck failed:', error);
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

app.use('/api/expenses', expenseRoutes);

async function startServer(): Promise<void> {
  try {
    await connectToDatabase();
    const server = app.listen(PORT, () => {
      console.log(`Expense Tracker API listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await closeDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  void startServer();
}

export default app;
