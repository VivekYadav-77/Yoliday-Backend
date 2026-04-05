import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../db";
import { errorResponse } from "../utils/errorResponse";
import type { LoginInput, SignupInput } from "../validators/auth.validator";

const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 10;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is required.");
}

type AuthServiceResult = {
  status: number;
  body: Record<string, unknown>;
};

type UserRow = {
  id: number;
  email: string;
  password_hash: string;
  role: "admin" | "host" | "user";
};

export const signup = (input: SignupInput): AuthServiceResult => {
  const existingUser = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(input.email);

  if (existingUser) {
    return {
      status: 409,
      body: errorResponse("EMAIL_CONFLICT", "Email already in use"),
    };
  }

  const passwordHash = bcrypt.hashSync(input.password, SALT_ROUNDS);
  const result = db
    .prepare(
      `
        INSERT INTO users (email, password_hash, role)
        VALUES (?, ?, ?)
      `
    )
    .run(input.email, passwordHash, input.role);

  return {
    status: 201,
    body: {
      user: {
        id: Number(result.lastInsertRowid),
        email: input.email,
        role: input.role,
      },
    },
  };
};

export const login = (input: LoginInput): AuthServiceResult => {
  const user = db
    .prepare("SELECT id, email, password_hash, role FROM users WHERE email = ?")
    .get(input.email) as UserRow | undefined;

  if (!user || !bcrypt.compareSync(input.password, user.password_hash)) {
    return {
      status: 401,
      body: errorResponse("INVALID_CREDENTIALS", "Invalid email or password"),
    };
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    status: 200,
    body: {
      token,
      user: {
        id: user.id,
        role: user.role,
      },
    },
  };
};
