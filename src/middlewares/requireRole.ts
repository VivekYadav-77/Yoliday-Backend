import { NextFunction, Request, Response } from "express";
import type { UserRole } from "../types";
import { errorResponse } from "../utils/errorResponse";

export const requireRole =
  (...roles: UserRole[]) =>
  (req: Request, res: Response, next: NextFunction): Response | void => {
    if (!req.user) {
      return res
        .status(401)
        .json(errorResponse("UNAUTHORIZED", "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json(
        errorResponse(
          "FORBIDDEN",
          `Access denied. Required role: ${roles.join(" or ")}`
        )
      );
    }

    next();
  };
