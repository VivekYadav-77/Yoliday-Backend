import { Request, Response } from "express";
import { ZodType } from "zod";
import { errorResponse } from "./errorResponse";

const formatValidationDetails = (
  issues: Array<{ path: PropertyKey[]; message: string }>
): string[] =>
  issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "body";
    return `${path}: ${issue.message}`;
  });

export const validateBody = <T>(
  schema: ZodType<T>,
  req: Request,
  res: Response
): T | null => {
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json(
      errorResponse(
        "VALIDATION_ERROR",
        "Invalid request body",
        formatValidationDetails(parsed.error.issues)
      )
    );
    return null;
  }

  return parsed.data;
};

export const validateQuery = <T>(
  schema: ZodType<T>,
  req: Request,
  res: Response
): T | null => {
  const parsed = schema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json(
      errorResponse(
        "VALIDATION_ERROR",
        "Invalid query parameters",
        formatValidationDetails(parsed.error.issues)
      )
    );
    return null;
  }

  return parsed.data;
};
