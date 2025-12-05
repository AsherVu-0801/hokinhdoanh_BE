import express from "express";

const router = express.Router();

// Demo tài khoản đăng nhập
const USER = {
  username: "admin",
  password: "123",
};

router.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (username === USER.username && password === USER.password) {
    return res.json({ success: true });
  }

  return res
    .status(401)
    .json({ success: false, message: "Sai tài khoản hoặc mật khẩu" });
});

export default router;
