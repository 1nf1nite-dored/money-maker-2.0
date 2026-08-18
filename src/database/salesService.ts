import { getDb } from "./db";
import {
  CartLine,
  PaymentMethod,
  Sale,
  SaleItem,
  SaleWithItems,
} from "@/types";

interface CheckoutParams {
  cart: CartLine[];
  customerId: number | null;
  paymentMethod: PaymentMethod;
  amountPaid: number;
}

/**
 * Records a sale, its line items, and decrements stock for every product
 * sold — all inside a single transaction so a mid-checkout failure never
 * leaves stock or ledgers half-updated.
 */
export async function checkoutSale(params: CheckoutParams): Promise<number> {
  const { cart, customerId, paymentMethod, amountPaid } = params;
  if (cart.length === 0) throw new Error("Cannot checkout an empty cart.");

  const totalAmount = cart.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const totalCost = cart.reduce((sum, l) => sum + l.costPrice * l.quantity, 0);

  const db = await getDb();
  let saleId = 0;

  await db.withTransactionAsync(async () => {
    const saleResult = await db.runAsync(
      `INSERT INTO sales (customerId, totalAmount, totalCost, paymentMethod, amountPaid)
       VALUES (?, ?, ?, ?, ?);`,
      [customerId, totalAmount, totalCost, paymentMethod, amountPaid]
    );
    saleId = saleResult.lastInsertRowId;

    for (const line of cart) {
      await db.runAsync(
        `INSERT INTO sale_items (saleId, productId, productName, unitPrice, unitCost, quantity, lineTotal)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          saleId,
          line.productId,
          line.name,
          line.unitPrice,
          line.costPrice,
          line.quantity,
          line.unitPrice * line.quantity,
        ]
      );
      await db.runAsync(
        `UPDATE products SET stockQuantity = stockQuantity - ?, updatedAt = datetime('now') WHERE id = ?;`,
        [line.quantity, line.productId]
      );
    }

    // A credit sale that isn't fully paid up front books the shortfall
    // straight onto the customer's ledger as an implicit debt — the
    // DebtScreen derives balance from sales minus payments, so no extra
    // row is needed here.
  });

  return saleId;
}

export async function getTodaySalesStats(): Promise<{
  total: number;
  profit: number;
  count: number;
}> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    total: number | null;
    profit: number | null;
    count: number;
  }>(
    `SELECT
       COALESCE(SUM(totalAmount), 0) as total,
       COALESCE(SUM(totalAmount - totalCost), 0) as profit,
       COUNT(*) as count
     FROM sales
     WHERE date(createdAt) = date('now');`
  );
  return {
    total: row?.total ?? 0,
    profit: row?.profit ?? 0,
    count: row?.count ?? 0,
  };
}

export async function getRecentSales(limit = 20): Promise<Sale[]> {
  const db = await getDb();
  return db.getAllAsync<Sale>(
    "SELECT * FROM sales ORDER BY createdAt DESC LIMIT ?;",
    [limit]
  );
}

export async function getSaleWithItems(
  saleId: number
): Promise<SaleWithItems | null> {
  const db = await getDb();
  const sale = await db.getFirstAsync<Sale & { customerName: string | null }>(
    `SELECT s.*, c.name as customerName
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customerId
     WHERE s.id = ?;`,
    [saleId]
  );
  if (!sale) return null;
  const items = await db.getAllAsync<SaleItem>(
    "SELECT * FROM sale_items WHERE saleId = ?;",
    [saleId]
  );
  return { ...sale, items };
}
