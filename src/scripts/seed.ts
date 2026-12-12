import fs from 'fs';
import path from 'path';
import { closeDatabase, getExpensesCollection } from '../config/db';
import { ExpenseDocument } from '../types/expense';

const baseTemplates: ExpenseDocument[] = [
  // Clean v2 documents
  {
    title: 'Team Sprint Lunch',
    merchant: 'Sweetgreen',
    amount: 84.5,
    currency: 'USD',
    type: 'expense',
    category: 'food',
    status: 'approved',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-11-02T12:30:00Z'),
    tags: ['team', 'sprint-14'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-02T13:05:00Z'),
    updatedAt: new Date('2026-11-03T09:00:00Z'),
  },
  {
    title: 'Airport Uber to SFO',
    merchant: 'Uber',
    amount: 62.75,
    currency: 'USD',
    type: 'expense',
    category: 'travel',
    status: 'reimbursed',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-11-04T07:45:00Z'),
    tags: ['client-visit', 'q4'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-04T08:10:00Z'),
    updatedAt: new Date('2026-11-08T16:20:00Z'),
  },
  {
    title: 'Figma Organization Seat',
    merchant: 'Figma',
    amount: 45,
    currency: 'USD',
    type: 'expense',
    category: 'software',
    status: 'approved',
    paidBy: { userId: 'usr_103', name: 'Priya Nair', department: 'Design' },
    spentAt: new Date('2026-11-05T10:00:00Z'),
    tags: ['saas', 'monthly'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-05T10:05:00Z'),
    updatedAt: new Date('2026-11-05T14:00:00Z'),
  },
  {
    title: 'USB-C Dock for Onboarding',
    merchant: 'Anker Direct',
    amount: 149.99,
    currency: 'USD',
    type: 'expense',
    category: 'equipment',
    status: 'pending',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-11-09T15:20:00Z'),
    tags: ['hardware', 'onboarding'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-09T15:40:00Z'),
    updatedAt: new Date('2026-11-09T15:40:00Z'),
  },
  {
    title: 'Office Fiber Internet',
    merchant: 'Sonic Fiber',
    amount: 199,
    currency: 'USD',
    type: 'expense',
    category: 'utilities',
    status: 'reimbursed',
    paidBy: { userId: 'usr_104', name: 'Carlos Vega', department: 'Operations' },
    spentAt: new Date('2026-11-01T09:00:00Z'),
    tags: ['office', 'recurring'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-01T09:10:00Z'),
    updatedAt: new Date('2026-11-02T11:00:00Z'),
  },
  {
    title: 'Client Coffee Sync',
    merchant: 'Blue Bottle Coffee',
    amount: 24.8,
    currency: 'USD',
    type: 'expense',
    category: 'food',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-10-12T10:15:00Z'),
    tags: ['client-visit'],
    schemaVersion: 2,
    createdAt: new Date('2026-10-12T11:00:00Z'),
    updatedAt: new Date('2026-10-13T09:00:00Z'),
  },
  {
    title: 'Vercel Pro Plan',
    merchant: 'Vercel',
    amount: 20,
    currency: 'USD',
    type: 'expense',
    category: 'software',
    status: 'reimbursed',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-10-15T08:00:00Z'),
    tags: ['hosting', 'saas'],
    schemaVersion: 2,
    createdAt: new Date('2026-10-15T08:05:00Z'),
    updatedAt: new Date('2026-10-18T12:00:00Z'),
  },
  {
    title: 'Duplicate Hotel Charge Refund',
    merchant: 'Marriott',
    amount: 215,
    currency: 'USD',
    type: 'refund',
    category: 'travel',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-11-11T16:00:00Z'),
    tags: ['refund', 'q4'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-11T16:15:00Z'),
    updatedAt: new Date('2026-11-11T16:15:00Z'),
  },
  {
    title: 'Ergonomic Mouse',
    merchant: 'Logitech',
    amount: 99.5,
    currency: 'USD',
    type: 'expense',
    category: 'equipment',
    status: 'rejected',
    paidBy: { userId: 'usr_105', name: 'Hannah Kim', department: 'Engineering' },
    spentAt: new Date('2026-11-14T14:20:00Z'),
    tags: ['hardware'],
    notes: 'Duplicate request from Oct',
    schemaVersion: 2,
    createdAt: new Date('2026-11-14T14:25:00Z'),
    updatedAt: new Date('2026-11-15T10:00:00Z'),
  },
  {
    title: 'Cloud Monitoring Overage',
    merchant: 'Datadog',
    amount: 310.25,
    currency: 'USD',
    type: 'expense',
    category: 'software',
    status: 'pending',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-11-18T18:00:00Z'),
    tags: ['infra', 'observability'],
    schemaVersion: 2,
    createdAt: new Date('2026-11-18T18:10:00Z'),
    updatedAt: new Date('2026-11-18T18:10:00Z'),
  },

  // Historical records across older API/import shapes
  {
    title: 'Working Dinner - Release Night',
    merchant: 'Chipotle',
    amount: '64.20',
    currency: 'USD',
    category: 'food',
    status: 'approved',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-11-06T20:10:00Z'),
    tags: ['release', 'team'],
    createdAt: new Date('2026-11-06T20:30:00Z'),
    updatedAt: new Date('2026-11-07T09:15:00Z'),
  },
  {
    title: 'AWS Sandbox Bill (CSV Import)',
    merchant: 'Amazon Web Services',
    amount: '$128.90',
    currency: 'USD',
    category: 'software',
    status: 'reimbursed',
    paidBy: { userId: 'usr_104', name: 'Carlos Vega', department: 'Operations' },
    spentAt: new Date('2026-11-03T11:00:00Z'),
    tags: ['cloud', 'csv-import'],
    createdAt: new Date('2026-11-03T11:05:00Z'),
    updatedAt: new Date('2026-11-04T10:00:00Z'),
  },
  {
    title: 'Annual Conference Booth Deposit',
    merchant: 'SaaStr Events',
    amount: '1,250.00',
    currency: 'USD',
    category: 'other',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-10-22T15:00:00Z'),
    tags: ['events', 'q4'],
    createdAt: new Date('2026-10-22T15:20:00Z'),
    updatedAt: new Date('2026-10-24T12:00:00Z'),
  },
  {
    title: 'Flight Seat Upgrade Credit',
    merchant: 'United Airlines',
    amount: -75.0,
    currency: 'USD',
    category: 'travel',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-11-07T09:40:00Z'),
    tags: ['credit', 'flight'],
    notes: 'Refund from airline',
    createdAt: new Date('2026-11-07T10:00:00Z'),
    updatedAt: new Date('2026-11-07T10:00:00Z'),
  },
  {
    title: 'Cancelled Monitor Stand Refund',
    merchant: 'Best Buy',
    amount: -48.5,
    currency: 'USD',
    category: 'equipment',
    status: 'reimbursed',
    paidBy: { userId: 'usr_105', name: 'Hannah Kim', department: 'Engineering' },
    spentAt: new Date('2026-10-28T13:10:00Z'),
    tags: ['refund'],
    createdAt: new Date('2026-10-28T13:15:00Z'),
    updatedAt: new Date('2026-10-29T09:00:00Z'),
  },
  {
    title: 'Design Stock Assets',
    merchant: 'Shutterstock',
    amount: '39.00',
    currency: 'USD',
    category: 'software',
    status: 'pending',
    paidBy: { userId: 'usr_103', name: 'Priya Nair', department: 'Design' },
    spentAt: new Date('2026-11-16T11:45:00Z'),
    tags: ['design'],
    createdAt: new Date('2026-11-16T11:50:00Z'),
    updatedAt: new Date('2026-11-16T11:50:00Z'),
  },
  {
    title: 'Austin Client Flight',
    merchant: 'Delta Air Lines',
    amount: 412.4,
    currency: 'USD',
    type: 'expense',
    category: 'travel',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: '2026-11-08T14:00:00Z',
    tags: ['flight', 'client-visit'],
    createdAt: new Date('2026-11-08T14:30:00Z'),
    updatedAt: new Date('2026-11-09T10:00:00Z'),
  },
  {
    title: 'Hotel Stay - Austin',
    merchant: 'Hyatt Regency',
    amount: 340,
    currency: 'USD',
    type: 'expense',
    category: 'travel',
    status: 'reimbursed',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: '2026-11-09',
    tags: ['lodging'],
    createdAt: new Date('2026-11-10T09:00:00Z'),
    updatedAt: new Date('2026-11-12T17:00:00Z'),
  },
  {
    title: 'Postage & Courier',
    merchant: 'FedEx',
    amount: 31.2,
    currency: 'USD',
    category: 'other',
    status: 'approved',
    paidBy: { userId: 'usr_104', name: 'Carlos Vega', department: 'Operations' },
    date: '2026-10-19',
    tags: ['shipping'],
    createdAt: new Date('2026-10-19T16:40:00Z'),
    updatedAt: new Date('2026-10-20T09:00:00Z'),
  },
  {
    title: 'Team Bagels',
    merchant: 'Wise Sons Deli',
    amount: 54.0,
    currency: 'USD',
    category: 'food',
    status: 'approved',
    paidBy: { userId: 'usr_103', name: 'Priya Nair', department: 'Design' },
    date: '2026-11-13',
    tags: ['team'],
    createdAt: new Date('2026-11-13T09:30:00Z'),
    updatedAt: new Date('2026-11-13T12:00:00Z'),
  },
  {
    title: 'Slack Add-on Storage',
    merchant: 'Slack',
    amount: 29.99,
    currency: 'USD',
    category: 'software',
    status: 'pending',
    paidBy: { userId: 'usr_104', name: 'Carlos Vega', department: 'Operations' },
    tags: ['saas'],
    createdAt: new Date('2026-11-17T10:15:00Z'),
    updatedAt: new Date('2026-11-17T10:15:00Z'),
  },
  {
    title: 'Co-working Day Pass',
    merchant: 'WeWork',
    amount: 45.0,
    currency: 'USD',
    category: 'utilities',
    status: 'approved',
    paidBy: { userId: 'usr_105', name: 'Hannah Kim', department: 'Engineering' },
    tags: ['workspace'],
    createdAt: '2026-11-15T09:00:00Z',
    updatedAt: '2026-11-15T09:00:00Z',
  },
  {
    title: 'Prospect Lunch Downtown',
    merchant: 'Mendocino Farms',
    amount: 72.35,
    currency: 'USD',
    category: 'Food & Dining',
    approved: true,
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-11-10T13:00:00Z'),
    tags: ['client-visit'],
    createdAt: new Date('2026-11-10T14:00:00Z'),
    updatedAt: new Date('2026-11-11T09:00:00Z'),
  },
  {
    title: 'Late Night Cab',
    merchant: 'Lyft',
    amount: 38.6,
    currency: 'USD',
    category: 'Travel & Lodging',
    approved: true,
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-11-12T23:10:00Z'),
    tags: ['commute'],
    createdAt: new Date('2026-11-12T23:20:00Z'),
    updatedAt: new Date('2026-11-13T08:00:00Z'),
  },
  {
    title: 'Midnight Hackathon Pizza',
    merchant: 'Tony Pizza',
    amount: 96.0,
    currency: 'USD',
    category: 'FOOD',
    approved: false,
    paidBy: { userId: 'usr_105', name: 'Hannah Kim', department: 'Engineering' },
    spentAt: new Date('2026-11-14T22:00:00Z'),
    tags: ['hackathon'],
    createdAt: new Date('2026-11-14T22:15:00Z'),
    updatedAt: new Date('2026-11-14T22:15:00Z'),
  },
  {
    title: 'Customer Dinner NYC',
    merchant: 'Balthazar',
    amount: 245.8,
    currency: 'USD',
    category: 'meals',
    status: 'approved',
    paidBy: { userId: 'usr_102', name: 'Devon Brooks', department: 'Sales' },
    spentAt: new Date('2026-10-25T20:00:00Z'),
    tags: ['client-visit', 'nyc'],
    createdAt: new Date('2026-10-26T09:00:00Z'),
    updatedAt: new Date('2026-10-27T11:00:00Z'),
  },
  {
    title: 'Misc Office Supplies',
    merchant: 'Staples',
    amount: 28.4,
    currency: 'USD',
    category: null,
    approved: true,
    paidBy: { userId: 'usr_104', name: 'Carlos Vega', department: 'Operations' },
    spentAt: new Date('2026-11-04T15:30:00Z'),
    tags: ['office'],
    createdAt: new Date('2026-11-04T16:00:00Z'),
    updatedAt: new Date('2026-11-05T09:00:00Z'),
  },
  {
    title: 'Postman Team License',
    merchant: 'Postman',
    amount: 58.0,
    currency: 'USD',
    category: 'SaaS',
    status: 'approved',
    paidBy: { userId: 'usr_101', name: 'Maya Lin', department: 'Engineering' },
    spentAt: new Date('2026-10-10T10:00:00Z'),
    tags: ['tooling'],
    createdAt: new Date('2026-10-10T10:10:00Z'),
    updatedAt: new Date('2026-10-11T10:00:00Z'),
  },
  {
    description: 'Airport Parking SFO',
    merchant: 'SFO Garage',
    amount: '52.00',
    category: 'travel',
    approved: true,
    paidBy: 'usr_102',
    spentAt: '2026-11-05',
    tags: 'parking,client-visit',
    createdAt: new Date('2026-11-05T19:00:00Z'),
    updatedAt: new Date('2026-11-06T09:00:00Z'),
  },
  {
    description: 'Domain Renewal',
    merchant: 'Namecheap',
    amount: 18.98,
    category: 'software',
    status: 'reimbursed',
    employeeId: 'usr_104',
    date: '2026-10-08',
    tags: null,
    createdAt: new Date('2026-10-08T12:00:00Z'),
    updatedAt: new Date('2026-10-09T12:00:00Z'),
  },
  {
    title: 'Client Gift Basket',
    merchant: 'Harry & David',
    amount: '$89.00',
    category: 'other',
    status: 'pending',
    paidBy: 'usr_102',
    spentAt: new Date('2026-11-19T14:00:00Z'),
    tags: 'client,q4,gifting',
    createdAt: new Date('2026-11-19T14:10:00Z'),
    updatedAt: new Date('2026-11-19T14:10:00Z'),
  },
  {
    description: 'External Monitor Cable',
    merchant: 'Apple Store',
    amount: 39,
    category: 'equipment',
    approved: true,
    employeeId: 'usr_103',
    spentAt: new Date('2026-11-11T17:00:00Z'),
    tags: 'hardware,design',
    createdAt: new Date('2026-11-11T17:15:00Z'),
    updatedAt: new Date('2026-11-12T09:00:00Z'),
  },
];

function shiftDays(value: Date | string | undefined, dayOffset: number): Date | string | undefined {
  if (!value) return value;
  const parsed = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  parsed.setUTCDate(parsed.getUTCDate() - (dayOffset % 14));
  if (typeof value === 'string') {
    return value.length === 10 ? parsed.toISOString().slice(0, 10) : parsed.toISOString();
  }
  return parsed;
}

export function buildSeedExpenses(batches = 12): ExpenseDocument[] {
  const docs: ExpenseDocument[] = [];
  for (let batch = 0; batch < batches; batch += 1) {
    for (const template of baseTemplates) {
      const clone: ExpenseDocument = {
        ...template,
        spentAt: shiftDays(template.spentAt, batch),
        date: shiftDays(template.date, batch) as string | undefined,
        createdAt: shiftDays(template.createdAt, batch),
        updatedAt: shiftDays(template.updatedAt, batch),
      };
      if (clone.date === undefined) delete clone.date;
      if (clone.spentAt === undefined) delete clone.spentAt;
      if (batch > 0 && typeof clone.title === 'string') {
        clone.title = `${clone.title} #${batch + 1}`;
      }
      if (batch > 0 && typeof clone.description === 'string') {
        clone.description = `${clone.description} #${batch + 1}`;
      }
      docs.push(clone);
    }
  }
  return docs;
}

function toExtendedJson(doc: ExpenseDocument): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(doc)) {
    if (val instanceof Date) {
      out[key] = { $date: val.toISOString() };
    } else {
      out[key] = val;
    }
  }
  return out;
}

async function seed(): Promise<void> {
  const docs = buildSeedExpenses(12);

  if (process.argv.includes('--export-json')) {
    const outPath = path.resolve(__dirname, '../../seed-data/expenses.json');
    fs.writeFileSync(outPath, JSON.stringify(docs.map(toExtendedJson), null, 2));
    console.log(`Exported ${docs.length} documents to ${outPath}`);
    return;
  }

  try {
    const collection = await getExpensesCollection();
    await collection.deleteMany({});
    // Historical seed rows predate the collection validator (string amounts,
    // missing type/status, date strings). Load them so the audit data exists;
    // the validator still applies to normal API writes.
    const result = await collection.insertMany(docs, { bypassDocumentValidation: true });
    console.log(`Seeded ${result.insertedCount} expense documents into 'expenses' collection.`);
  } catch (error) {
    console.error('Failed to seed database:', error);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

if (require.main === module) {
  void seed();
}
