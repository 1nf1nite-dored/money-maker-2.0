export interface Product {
  id: number;
  name: string;
  barcode: string | null;
  costPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export type NewProduct = Omit<Product, "id" | "createdAt" | "updatedAt">;

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  createdAt: string;
}

export type NewCustomer = Omit<Customer, "id" | "createdAt">;

export interface CartLine {
  productId: number;
  name: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  stockQuantity: number;
}

export type PaymentMethod = "cash" | "mobile_money" | "credit";

export interface Sale {
  id: number;
  customerId: number | null;
  totalAmount: number;
  totalCost: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  createdAt: string;
}

export interface SaleItem {
  id: number;
  saleId: number;
  productId: number;
  productName: string;
  unitPrice: number;
  unitCost: number;
  quantity: number;
  lineTotal: number;
}

export interface SaleWithItems extends Sale {
  items: SaleItem[];
  customerName: string | null;
}

export interface DebtPayment {
  id: number;
  customerId: number;
  saleId: number | null;
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface CustomerBalance extends Customer {
  balance: number;
  lastActivity: string | null;
}

export interface DashboardStats {
  todaySalesTotal: number;
  todayProfit: number;
  todayTransactionCount: number;
  lowStockCount: number;
  totalOutstandingDebt: number;
}
