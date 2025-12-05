import { Request, Response } from "express";
import * as transactionService from "../services/transactionService";

export function addTransactionController(req: Request, res: Response) {
  const result = transactionService.addTransaction(req.body);
  res.json(result);
}

export function getTransactionsController(req: Request, res: Response) {
  res.json(transactionService.getTransactions());
}

export async function importProduct(req: Request, res: Response) {
  try {
    const data = await transactionService.importProduct(req.body);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
export async function exportProduct(req: Request, res: Response) {
  try {
    const data = await transactionService.exportProduct(req.body);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
export async function getInventory(req: Request, res: Response) {
  try {
    const data = await transactionService.getInventory();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
