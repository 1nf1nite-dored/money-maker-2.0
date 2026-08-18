import * as SQLite from "expo-sqlite";

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync("moneymaker.db");
  await dbInstance.execAsync("PRAGMA journal_mode = WAL;");
  await dbInstance.execAsync("PRAGMA foreign_keys = ON;");
  return dbInstance;
}

/**
 * Creates all tables if they do not already exist and runs any pending
 * lightweight migrations. Safe to call on every app launch.
 */
export async function initDatabase(): Promise<void> {
  const db = await getDb();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE,
      costPrice REAL NOT NULL DEFAULT 0,
      sellingPrice REAL NOT NULL DEFAULT 0,
      stockQuantity INTEGER NOT NULL DEFAULT 0,
      minStockThreshold INTEGER NOT NULL DEFAULT 5,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customerId INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      totalAmount REAL NOT NULL,
      totalCost REAL NOT NULL,
      paymentMethod TEXT NOT NULL CHECK(paymentMethod IN ('cash','mobile_money','credit')),
      amountPaid REAL NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      saleId INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      productId INTEGER REFERENCES products(id) ON DELETE SET NULL,
      productName TEXT NOT NULL,
      unitPrice REAL NOT NULL,
      unitCost REAL NOT NULL,
      quantity INTEGER NOT NULL,
      lineTotal REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS debt_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customerId INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      saleId INTEGER REFERENCES sales(id) ON DELETE SET NULL,
      amount REAL NOT NULL,
      note TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_sale_items_saleId ON sale_items(saleId);
    CREATE INDEX IF NOT EXISTS idx_sales_customerId ON sales(customerId);
    CREATE INDEX IF NOT EXISTS idx_debt_payments_customerId ON debt_payments(customerId);
  `);
}

/** Wraps a set of statements in a single SQLite transaction. */
export async function runInTransaction<T>(
  fn: (db: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDb();
  let result: T;
  await db.withTransactionAsync(async () => {
    result = await fn(db);
  });
  // @ts-expect-error assigned inside the transaction callback above
  return result;
}
