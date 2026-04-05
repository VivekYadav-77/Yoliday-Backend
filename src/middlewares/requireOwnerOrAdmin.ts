import { NextFunction, Request, Response } from "express";
import { db } from "../db";
import { errorResponse } from "../utils/errorResponse";

type ExperienceOwnerRow = {
  created_by: number;
};

export const requireOwnerOrAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  if (!req.user) {
    return res
      .status(401)
      .json(errorResponse("UNAUTHORIZED", "Authentication required"));
  }

  if (req.user.role === "admin") {
    return next();
  }

  const experienceId = Number.parseInt(String(req.params.id), 10);

  if (Number.isNaN(experienceId)) {
    return res
      .status(400)
      .json(errorResponse("INVALID_ID", "Experience ID must be a number"));
  }

  const experience = db
    .prepare("SELECT created_by FROM experiences WHERE id = ?")
    .get(experienceId) as ExperienceOwnerRow | undefined;

  if (!experience) {
    return res
      .status(404)
      .json(errorResponse("NOT_FOUND", "Experience not found"));
  }

  if (experience.created_by !== req.user.userId) {
    return res
      .status(403)
      .json(errorResponse("FORBIDDEN", "You do not own this experience"));
  }

  next();
};
