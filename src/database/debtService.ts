import { getDb } from "./db";
import { Customer, CustomerBalance, DebtPayment, NewCustomer } from "@/types";

export async function getAllCustomers(): Promise<Customer[]> {
  const db = await getDb();
  return db.getAllAsync<Customer>("SELECT * FROM customers ORDER BY name ASC;");
}

export async function createCustomer(customer: NewCustomer): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    "INSERT INTO customers (name, phone) VALUES (?, ?);",
    [customer.name, customer.phone]
  );
  return result.lastInsertRowId;
}

/**
 * Balance per customer = (credit sales total - what was paid at checkout)
 * minus every subsequent debt payment. Cash/mobile-money sales never
 * touch the ledger.
 */
export async function getCustomerBalances(): Promise<CustomerBalance[]> {
  const db = await getDb();
  return db.getAllAsync<CustomerBalance>(`
    SELECT
      c.id, c.name, c.phone, c.createdAt,
      COALESCE(sale_debt.owed, 0) - COALESCE(pay.paid, 0) as balance,
      COALESCE(sale_debt.lastSale, pay.lastPay) as lastActivity
    FROM customers c
    LEFT JOIN (
      SELECT customerId,
             SUM(totalAmount - amountPaid) as owed,
             MAX(createdAt) as lastSale
      FROM sales
      WHERE paymentMethod = 'credit' AND customerId IS NOT NULL
      GROUP BY customerId
    ) sale_debt ON sale_debt.customerId = c.id
    LEFT JOIN (
      SELECT customerId, SUM(amount) as paid, MAX(createdAt) as lastPay
      FROM debt_payments
      GROUP BY customerId
    ) pay ON pay.customerId = c.id
    ORDER BY balance DESC, c.name ASC;
  `);
}

export async function getCustomerBalance(
  customerId: number
): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ balance: number }>(
    `SELECT
       COALESCE((SELECT SUM(totalAmount - amountPaid) FROM sales WHERE customerId = ? AND paymentMethod = 'credit'), 0)
       - COALESCE((SELECT SUM(amount) FROM debt_payments WHERE customerId = ?), 0) as balance;`,
    [customerId, customerId]
  );
  return row?.balance ?? 0;
}

export async function recordDebtPayment(
  customerId: number,
  amount: number,
  note: string | null = null
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO debt_payments (customerId, amount, note) VALUES (?, ?, ?);",
    [customerId, amount, note]
  );
}

export async function getPaymentHistory(
  customerId: number
): Promise<DebtPayment[]> {
  const db = await getDb();
  return db.getAllAsync<DebtPayment>(
    "SELECT * FROM debt_payments WHERE customerId = ? ORDER BY createdAt DESC;",
    [customerId]
  );
}

export async function getTotalOutstandingDebt(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number }>(`
    SELECT
      COALESCE((SELECT SUM(totalAmount - amountPaid) FROM sales WHERE paymentMethod = 'credit'), 0)
      - COALESCE((SELECT SUM(amount) FROM debt_payments), 0) as total;
  `);
  return row?.total ?? 0;
}
