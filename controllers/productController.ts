import * as productService from "../services/productService";
import { Request, Response } from "express";
import { productSchema } from "../validations/productValidation";

export async function getProducts(req: Request, res: Response) {
  try {
    const data = await productService.getProducts();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
}

export async function addProduct(req: Request, res: Response) {
  try {
    // Validate input
    const body = productSchema.parse(req.body);

    // Gọi service
    const data = await productService.addProduct(body);

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}


export async function updateProduct(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    // Validate input
    const body = productSchema.parse(req.body);

    // Gọi service
    const data = await productService.updateProduct(id, body);

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}


export async function removeProduct(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const deleted = await productService.deleteProduct(id);

    if (!deleted) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }

    res.json({ message: "Đã xoá thành công", deleted });
  } catch (error: any) {
  res.status(500).json({ error: error.message });
}

}
export async function getProduct(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const data = await productService.getProduct(id);

    if (!data) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }

    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
