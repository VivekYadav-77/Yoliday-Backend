import { db } from "../db";
import type { UserRole } from "../types";
import { errorResponse } from "../utils/errorResponse";
import type { BookingInput } from "../validators/booking.validator";

type ExperienceRow = {
  id: number;
  created_by: number;
  status: "draft" | "published" | "blocked";
};

type BookingRow = {
  id: number;
  experience_id: number;
  user_id: number;
  seats: number;
  status: "confirmed" | "cancelled";
  created_at: string;
};

type ServiceResult = {
  status: number;
  body: Record<string, unknown>;
};

export const createBooking = (
  experienceId: string,
  userId: number,
  userRole: UserRole,
  input: BookingInput
): ServiceResult => {
  const experience = db
    .prepare("SELECT id, created_by, status FROM experiences WHERE id = ?")
    .get(experienceId) as ExperienceRow | undefined;

  if (!experience) {
    return {
      status: 404,
      body: errorResponse("NOT_FOUND", "Experience not found"),
    };
  }

  if (experience.status !== "published") {
    return {
      status: 400,
      body: errorResponse(
        "EXPERIENCE_NOT_PUBLISHED",
        "Cannot book an unpublished experience"
      ),
    };
  }

  if (input.seats < 1) {
    return {
      status: 400,
      body: errorResponse("INVALID_SEATS", "Seats must be at least 1"),
    };
  }

  if (userRole === "host" && experience.created_by === userId) {
    return {
      status: 403,
      body: errorResponse(
        "CANNOT_BOOK_OWN_EXPERIENCE",
        "Hosts cannot book their own experiences"
      ),
    };
  }

  const existingBooking = db
    .prepare(
      `
        SELECT id
        FROM bookings
        WHERE user_id = ? AND experience_id = ? AND status = 'confirmed'
      `
    )
    .get(userId, experienceId);

  if (existingBooking) {
    return {
      status: 409,
      body: errorResponse(
        "DUPLICATE_BOOKING",
        "You have already booked this experience"
      ),
    };
  }

  const result = db
    .prepare(
      `
        INSERT INTO bookings (experience_id, user_id, seats, status)
        VALUES (?, ?, ?, 'confirmed')
      `
    )
    .run(experienceId, userId, input.seats);

  const booking = db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as BookingRow;

  return {
    status: 201,
    body: { booking },
  };
};
