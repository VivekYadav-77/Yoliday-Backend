import { Request, Response, Router } from "express";
import { login, signup } from "../services/auth.service";
import { validateBody } from "../utils/validate";
import { loginSchema, signupSchema } from "../validators/auth.validator";

const router = Router();

router.post("/signup", (req: Request, res: Response) => {
  const data = validateBody(signupSchema, req, res);
  if (!data) {
    return;
  }

  const result = signup(data);
  return res.status(result.status).json(result.body);
});

router.post("/login", (req: Request, res: Response) => {
  const data = validateBody(loginSchema, req, res);
  if (!data) {
    return;
  }

  const result = login(data);
  return res.status(result.status).json(result.body);
});

export default router;
