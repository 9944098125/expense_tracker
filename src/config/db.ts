import { Collection, Db, MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { ExpenseDocument } from '../types/expense';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const MONGODB_DB = process.env.MONGODB_DB || 'expense_tracker';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToDatabase(): Promise<Db> {
  if (db) {
    return db;
  }

  client = new MongoClient(MONGODB_URI);
  await client.connect();
  db = client.db(MONGODB_DB);
  return db;
}

export async function getExpensesCollection(): Promise<Collection<ExpenseDocument>> {
  const database = await connectToDatabase();
  return database.collection<ExpenseDocument>('expenses');
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
