import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../app";
import { db } from "../db";

const uniqueEmail = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;

const getToken = async (email: string, password: string): Promise<string> => {
  const response = await request(app)
    .post("/auth/login")
    .send({ email, password });

  return response.body.token;
};

describe("Block Experience RBAC", () => {
  let adminToken: string;
  let userToken: string;
  let experienceId: number;

  beforeAll(async () => {
    const adminEmail = "admin@yoliday.com";
    const existingAdmin = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(adminEmail);

    if (!existingAdmin) {
      const hash = bcrypt.hashSync("admin123", 1);
      db.prepare(
        `
          INSERT INTO users (email, password_hash, role)
          VALUES (?, ?, 'admin')
        `
      ).run(adminEmail, hash);
    }

    adminToken = await getToken(adminEmail, "admin123");

    const userEmail = uniqueEmail("block-user");
    await request(app)
      .post("/auth/signup")
      .send({ email: userEmail, password: "user123", role: "user" });
    userToken = await getToken(userEmail, "user123");

    const hostEmail = uniqueEmail("block-host");
    await request(app)
      .post("/auth/signup")
      .send({ email: hostEmail, password: "host123", role: "host" });
    const hostToken = await getToken(hostEmail, "host123");

    const createResponse = await request(app)
      .post("/experiences")
      .set("Authorization", `Bearer ${hostToken}`)
      .send({
        title: "Block Test",
        location: "Delhi",
        price: 500,
        start_time: "2026-12-05T10:00:00Z",
      });

    experienceId = createResponse.body.experience.id as number;
  });

  it("user cannot block an experience", async () => {
    const response = await request(app)
      .patch(`/experiences/${experienceId}/block`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("admin can block an experience", async () => {
    const response = await request(app)
      .patch(`/experiences/${experienceId}/block`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.experience.status).toBe("blocked");
  });
});
