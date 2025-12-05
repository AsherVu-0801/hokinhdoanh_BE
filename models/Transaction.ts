export interface Transaction {
  id: number;
  productId: number;
  date: string;
  type: "IMPORT" | "EXPORT";
  quantity: number;
  costPrice?: number;
  priceSell?: number;
  totalAmount: number;
  vat: number;
  tncn: number;
}
