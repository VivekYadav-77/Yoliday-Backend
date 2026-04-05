import express, { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import { ZodError } from "zod";
import { runMigrations } from "./db";
import authRoutes from "./routes/auth.routes";
import bookingRoutes from "./routes/booking.routes";
import experienceRoutes from "./routes/experience.routes";
import { errorResponse } from "./utils/errorResponse";

dotenv.config();
runMigrations();

const app = express();

app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRoutes);
app.use("/bookings", bookingRoutes);
app.use("/experiences", experienceRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json(errorResponse("NOT_FOUND", "Route not found"));
});

app.use(
  (
    err: Error & { code?: string },
    req: Request,
    res: Response,
    _next: NextFunction
  ): Response => {
    console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

    if (err instanceof ZodError) {
      const details = err.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`
      );
      return res
        .status(400)
        .json(errorResponse("VALIDATION_ERROR", "Validation failed", details));
    }

    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res
        .status(409)
        .json(errorResponse("CONFLICT", "Duplicate entry detected"));
    }

    return res
      .status(500)
      .json(errorResponse("INTERNAL_ERROR", "Something went wrong"));
  }
);

const PORT = Number(process.env.PORT) || 3000;

export default app;
