declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        role: "admin" | "host" | "user";
      };
    }
  }
}

export type UserRole = "admin" | "host" | "user";
export type ExperienceStatus = "draft" | "published" | "blocked";
export type BookingStatus = "confirmed" | "cancelled";

export {};
