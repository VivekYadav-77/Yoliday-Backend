import { db } from "../db";
import { errorResponse } from "../utils/errorResponse";
import type {
  CreateExperienceInput,
  ListExperiencesInput,
} from "../validators/experience.validator";

type ExperienceRow = {
  id: number;
  title: string;
  description: string | null;
  location: string;
  price: number;
  start_time: string;
  created_by: number;
  status: "draft" | "published" | "blocked";
  created_at: string;
};

type ServiceResult = {
  status: number;
  body: Record<string, unknown>;
};

export const createExperience = (
  input: CreateExperienceInput,
  createdBy: number
): ServiceResult => {
  const result = db
    .prepare(
      `
        INSERT INTO experiences (
          title,
          description,
          location,
          price,
          start_time,
          created_by,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'draft')
      `
    )
    .run(
      input.title,
      input.description ?? null,
      input.location,
      input.price,
      input.start_time,
      createdBy
    );

  const experience = db
    .prepare("SELECT * FROM experiences WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as ExperienceRow;

  return {
    status: 201,
    body: { experience },
  };
};

export const publishExperience = (id: string): ServiceResult => {
  const experience = db
    .prepare("SELECT * FROM experiences WHERE id = ?")
    .get(id) as ExperienceRow | undefined;

  if (!experience) {
    return {
      status: 404,
      body: errorResponse("NOT_FOUND", "Experience not found"),
    };
  }

  if (experience.status === "blocked") {
    return {
      status: 400,
      body: errorResponse("BLOCKED", "Cannot publish a blocked experience"),
    };
  }

  db.prepare("UPDATE experiences SET status = 'published' WHERE id = ?").run(id);

  const updatedExperience = db
    .prepare("SELECT * FROM experiences WHERE id = ?")
    .get(id) as ExperienceRow;

  return {
    status: 200,
    body: { experience: updatedExperience },
  };
};

export const blockExperience = (id: string): ServiceResult => {
  const experience = db
    .prepare("SELECT * FROM experiences WHERE id = ?")
    .get(id) as ExperienceRow | undefined;

  if (!experience) {
    return {
      status: 404,
      body: errorResponse("NOT_FOUND", "Experience not found"),
    };
  }

  db.prepare("UPDATE experiences SET status = 'blocked' WHERE id = ?").run(id);

  const updatedExperience = db
    .prepare("SELECT * FROM experiences WHERE id = ?")
    .get(id) as ExperienceRow;

  return {
    status: 200,
    body: { experience: updatedExperience },
  };
};

export const listExperiences = (query: ListExperiencesInput): ServiceResult => {
  const { location, from, to, page, limit, sort } = query;
  const offset = (page - 1) * limit;
  const conditions: string[] = ["status = 'published'"];
  const params: Array<string | number> = [];

  if (location) {
    conditions.push("location LIKE ? COLLATE NOCASE");
    params.push(`%${location}%`);
  }

  if (from) {
    conditions.push("start_time >= ?");
    params.push(from);
  }

  if (to) {
    conditions.push("start_time <= ?");
    params.push(to);
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;
  const total = db
    .prepare(`SELECT COUNT(*) as total FROM experiences ${whereClause}`)
    .get(...params) as { total: number };

  const data = db
    .prepare(
      `
        SELECT *
        FROM experiences
        ${whereClause}
        ORDER BY start_time ${sort.toUpperCase()}
        LIMIT ? OFFSET ?
      `
    )
    .all(...params, limit, offset) as ExperienceRow[];

  return {
    status: 200,
    body: {
      data,
      pagination: {
        page,
        limit,
        total: total.total,
      },
    },
  };
};
