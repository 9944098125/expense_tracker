import { ObjectId } from 'mongodb';

export type ExpenseCategory =
  | 'food'
  | 'travel'
  | 'software'
  | 'equipment'
  | 'utilities'
  | 'other';

export type ExpenseStatus = 'pending' | 'approved' | 'rejected' | 'reimbursed';

export type ExpenseType = 'expense' | 'refund';

export interface PaidByInfo {
  userId: string;
  name: string;
  department?: string;
}

export interface Expense {
  _id?: ObjectId;
  title: string;
  merchant: string;
  amount: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR';
  type: ExpenseType;
  category: ExpenseCategory;
  status: ExpenseStatus;
  paidBy: PaidByInfo;
  spentAt: Date;
  tags: string[];
  notes?: string;
  receiptUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExpenseDocument {
  _id?: ObjectId;
  title?: string;
  description?: string;
  merchant?: string;
  amount: number | string;
  currency?: string;
  type?: string;
  category?: string | null;
  status?: string;
  approved?: boolean;
  paidBy?: PaidByInfo | string;
  employeeId?: string;
  spentAt?: Date | string;
  date?: string;
  tags?: string[] | string | null;
  notes?: string;
  receiptUrl?: string;
  schemaVersion?: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  [key: string]: unknown;
}
