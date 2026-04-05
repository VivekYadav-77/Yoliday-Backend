import { Request, Response, Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireOwnerOrAdmin } from "../middlewares/requireOwnerOrAdmin";
import { requireRole } from "../middlewares/requireRole";
import {
  blockExperience,
  createExperience,
  listExperiences,
  publishExperience,
} from "../services/experience.service";
import { errorResponse } from "../utils/errorResponse";
import { validateBody, validateQuery } from "../utils/validate";
import {
  createExperienceSchema,
  listExperiencesSchema,
} from "../validators/experience.validator";

const router = Router();

const validateExperienceId = (
  req: Request,
  res: Response
): number | null => {
  const experienceId = Number.parseInt(String(req.params.id), 10);

  if (Number.isNaN(experienceId)) {
    res
      .status(400)
      .json(errorResponse("INVALID_ID", "Experience ID must be a number"));
    return null;
  }

  return experienceId;
};

router.post(
  "/",
  requireAuth,
  requireRole("host", "admin"),
  (req: Request, res: Response) => {
    const data = validateBody(createExperienceSchema, req, res);
    if (!data) {
      return;
    }

    const result = createExperience(data, req.user!.userId);
    return res.status(result.status).json(result.body);
  }
);

router.patch(
  "/:id/publish",
  requireAuth,
  requireOwnerOrAdmin,
  (req: Request, res: Response) => {
    const experienceId = validateExperienceId(req, res);
    if (experienceId === null) {
      return;
    }

    const result = publishExperience(String(experienceId));
    return res.status(result.status).json(result.body);
  }
);

router.patch(
  "/:id/block",
  requireAuth,
  requireRole("admin"),
  (req: Request, res: Response) => {
    const experienceId = validateExperienceId(req, res);
    if (experienceId === null) {
      return;
    }

    const result = blockExperience(String(experienceId));
    return res.status(result.status).json(result.body);
  }
);

router.get("/", (req: Request, res: Response) => {
  const data = validateQuery(listExperiencesSchema, req, res);
  if (!data) {
    return;
  }

  const result = listExperiences(data);
  return res.status(result.status).json(result.body);
});

export default router;
