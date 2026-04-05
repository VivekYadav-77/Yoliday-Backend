import request from "supertest";
import app from "../app";

const uniqueEmail = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;

describe("Auth", () => {
  it("should signup a new host", async () => {
    const email = uniqueEmail("newhost");

    const response = await request(app)
      .post("/auth/signup")
      .send({ email, password: "pass123", role: "host" });

    expect(response.status).toBe(201);
    expect(response.body.user).toHaveProperty("id");
    expect(response.body.user.email).toBe(email);
    expect(response.body.user.role).toBe("host");
    expect(response.body.user).not.toHaveProperty("password_hash");
  });

  it("should reject signup with admin role", async () => {
    const response = await request(app)
      .post("/auth/signup")
      .send({
        email: uniqueEmail("admin-reject"),
        password: "pass123",
        role: "admin",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should login and return JWT with user id and role", async () => {
    const email = uniqueEmail("logintest");

    await request(app)
      .post("/auth/signup")
      .send({ email, password: "pass123", role: "user" });

    const response = await request(app)
      .post("/auth/login")
      .send({ email, password: "pass123" });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("token");
    expect(response.body.user).toHaveProperty("id");
    expect(response.body.user).toHaveProperty("role", "user");
  });

  it("should return 401 for wrong password", async () => {
    const email = uniqueEmail("wrongpass");

    await request(app)
      .post("/auth/signup")
      .send({ email, password: "pass123", role: "user" });

    const response = await request(app)
      .post("/auth/login")
      .send({ email, password: "wrongpass" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });
});
