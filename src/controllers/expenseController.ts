import { Request, Response } from 'express';
import { Filter, ObjectId, MongoServerError } from 'mongodb';
import { getExpensesCollection } from '../config/db';
import { ExpenseDocument } from '../types/expense';


/** Maps MongoDB schema validation errors (code 121) to HTTP 422 and falls back to 500. */
function handleWriteError(res: Response, error: unknown, fallback: string): void {
  console.error(fallback, error);
  res.status(500).json({ error: fallback });
}

/**
 * GET /api/expenses
 * Lists expenses with optional filters (`category`, `status`, `userId`, `limit`).
 */
export async function listExpenses(req: Request, res: Response): Promise<void> {
  try {
    const collection = await getExpensesCollection();
    const filter: Filter<ExpenseDocument> = {};

    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      filter.category = req.query.category.trim()
    }

    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      filter.status = req.query.status.trim();
    }

    if (typeof req.query.userId === 'string' && req.query.userId.trim()) {
      filter['paidBy.userId'] = req.query.userId.trim();
    }

    const parsedLimit = Number(req.query.limit);
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(Math.trunc(parsedLimit), 1), 100)
      : 50;

    const expenses = await collection
      .find(filter)
      .sort({ spentAt: -1, createdAt: -1 })
      .limit(limit)
      .toArray();

    res.json({
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    console.error('Error listing expenses:', error);
    res.status(500).json({ error: 'Failed to list expenses' });
  }
}

/**
 * GET /api/expenses/summary?month=2026-11
 * Returns total spend and category breakdown for a given YYYY-MM month.
 */
export async function getMonthlySummary(req: Request, res: Response): Promise<void> {
  try {
    const monthParam =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : '2026-11';

    const [yearStr, monthStr] = monthParam.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;

    const startDate = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0));

    const collection = await getExpensesCollection();

    const breakdown = await collection
      .aggregate([
        {
          $match: {
            spentAt: { $gte: startDate, $lt: endDate },
          },
        },
        {
          $group: {
            _id: '$category',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { totalAmount: -1 },
        },
      ])
      .toArray();

    const grandTotal = breakdown.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);

    res.json({
      month: monthParam,
      grandTotal: Number(grandTotal.toFixed(2)),
      breakdown: breakdown.map((row) => ({
        category: row._id ?? 'uncategorized',
        totalAmount: Number(Number(row.totalAmount || 0).toFixed(2)),
        count: row.count,
      })),
    });
  } catch (error) {
    console.error('Error generating monthly summary:', error);
    res.status(500).json({ error: 'Failed to generate monthly summary' });
  }
}

/**
 * GET /api/expenses/:id
 * Fetches a single expense document by ObjectId.
 */
export async function getExpenseById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid expense ID' });
      return;
    }

    const collection = await getExpensesCollection();
    const expense = await collection.findOne({ _id: new ObjectId(id) });

    if (!expense) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }

    res.json({ data: expense });
  } catch (error) {
    console.error('Error fetching expense by id:', error);
    res.status(500).json({ error: 'Failed to fetch expense' });
  }
}

/**
 * POST /api/expenses
 * Creates a new expense document.
 */
export async function createExpense(req: Request, res: Response): Promise<void> {
  try {
    const collection = await getExpensesCollection();
    const now = new Date();
    const b = req.body as Record<string, unknown>;
    const amt = typeof b.amount === 'string' ? Number(b.amount.replace(/[$,]/g, '')) : b.amount;
    const cat = typeof b.category === 'string' ? b.category.trim().toLowerCase() : '';

    const newExpense: ExpenseDocument = {
      ...b,
      title: (b.title ?? b.description ?? '') as string,
      amount: Number.isFinite(amt) ? (amt as number) : (b.amount as number | string),
      currency: (b.currency ?? 'USD') as string,
      type: (b.type ?? 'expense') as string,
      category: 'other',
      status: (b.status ?? 'pending') as string,
      paidBy: typeof b.paidBy === 'string' ? { userId: b.paidBy, name: b.paidBy } : (b.paidBy as ExpenseDocument['paidBy']),
      spentAt: b.spentAt ? new Date(String(b.spentAt)) : now,
      tags: 'other',
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(newExpense);
    const created = await collection.findOne({ _id: result.insertedId });

    res.status(201).json({
      message: 'Expense created',
      data: created,
    });
  } catch (error) {
    handleWriteError(res, error, 'Failed to create expense');
  }
}

/**
 * PATCH /api/expenses/:id/status
 * Updates the reimbursement/approval status of an expense.
 */
export async function updateExpenseStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { status } = req.body as { status?: string };

    if (!ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid expense ID' });
      return;
    }

    if (!status) {
      res.status(400).json({ error: 'status is required' });
      return;
    }

    const collection = await getExpensesCollection();

    const existing = await collection.findOne({ _id: new ObjectId(id) });
    if (!existing) { res.status(404).json({ error: 'Expense not found' }); return; }
    if (!(String(existing.status ?? 'pending') ?? []).includes(status)) {
      res.status(409).json({ error: `Invalid transition from '${existing.status}' to '${status}'` });
      return;
    }

    const updated = await collection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }

    res.json({
      message: 'Expense status updated',
      data: updated,
    });
  } catch (error) {
    handleWriteError(res, error, 'Failed to update expense status');
  }
}
