import { getDb } from "./db";
import { NewProduct, Product } from "@/types";

export async function getAllProducts(): Promise<Product[]> {
  const db = await getDb();
  return db.getAllAsync<Product>("SELECT * FROM products ORDER BY name ASC;");
}

export async function getLowStockProducts(): Promise<Product[]> {
  const db = await getDb();
  return db.getAllAsync<Product>(
    "SELECT * FROM products WHERE stockQuantity <= minStockThreshold ORDER BY stockQuantity ASC;"
  );
}

export async function getProductById(id: number): Promise<Product | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Product>(
    "SELECT * FROM products WHERE id = ?;",
    [id]
  );
  return row ?? null;
}

export async function getProductByBarcode(
  barcode: string
): Promise<Product | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Product>(
    "SELECT * FROM products WHERE barcode = ?;",
    [barcode]
  );
  return row ?? null;
}

export async function searchProducts(query: string): Promise<Product[]> {
  const db = await getDb();
  const like = `%${query}%`;
  return db.getAllAsync<Product>(
    "SELECT * FROM products WHERE name LIKE ? OR barcode LIKE ? ORDER BY name ASC;",
    [like, like]
  );
}

export async function createProduct(product: NewProduct): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO products (name, barcode, costPrice, sellingPrice, stockQuantity, minStockThreshold, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'));`,
    [
      product.name,
      product.barcode,
      product.costPrice,
      product.sellingPrice,
      product.stockQuantity,
      product.minStockThreshold,
    ]
  );
  return result.lastInsertRowId;
}

export async function updateProduct(
  id: number,
  product: NewProduct
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE products
     SET name = ?, barcode = ?, costPrice = ?, sellingPrice = ?, stockQuantity = ?, minStockThreshold = ?, updatedAt = datetime('now')
     WHERE id = ?;`,
    [
      product.name,
      product.barcode,
      product.costPrice,
      product.sellingPrice,
      product.stockQuantity,
      product.minStockThreshold,
      id,
    ]
  );
}

/** Positive delta restocks, negative delta deducts (e.g. after a sale). */
export async function adjustStock(id: number, delta: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE products SET stockQuantity = stockQuantity + ?, updatedAt = datetime('now') WHERE id = ?;`,
    [delta, id]
  );
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM products WHERE id = ?;", [id]);
}
