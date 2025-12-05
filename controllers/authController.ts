import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Request, Response } from "express";
import { findUserByUsername, createUser } from "../services/userService";

export const register = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ success: false, message: "Thiếu thông tin" });

  const exist = await findUserByUsername(username);
  if (exist)
    return res.json({ success: false, message: "User đã tồn tại" });

  const hashed = await bcrypt.hash(password, 10);
  const newUser = await createUser(username, hashed);

  res.json({ success: true, user: newUser });
};

export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  const user = await findUserByUsername(username);
  if (!user)
    return res.status(401).json({ success: false, message: "Sai tài khoản" });

  const match = await bcrypt.compare(password, user.password);
  if (!match)
    return res.status(401).json({ success: false, message: "Sai mật khẩu" });

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" }
  );

  res.json({ success: true, token });
};
