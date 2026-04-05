import { Request, Response, Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";
import { createBooking } from "../services/booking.service";
import { errorResponse } from "../utils/errorResponse";
import { validateBody } from "../utils/validate";
import { bookingSchema } from "../validators/booking.validator";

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
  "/:id",
  requireAuth,
  requireRole("user", "host", "admin"),
  (req: Request, res: Response) => {
    const experienceId = validateExperienceId(req, res);
    if (experienceId === null) {
      return;
    }

    const data = validateBody(bookingSchema, req, res);
    if (!data) {
      return;
    }

    const result = createBooking(
      String(experienceId),
      req.user!.userId,
      req.user!.role,
      data
    );

    return res.status(result.status).json(result.body);
  }
);

export default router;
