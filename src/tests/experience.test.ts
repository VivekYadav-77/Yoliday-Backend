import request from "supertest";
import app from "../app";

const uniqueEmail = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;

const getToken = async (email: string, password: string): Promise<string> => {
  const response = await request(app)
    .post("/auth/login")
    .send({ email, password });

  return response.body.token;
};

describe("Experience RBAC", () => {
  let hostToken: string;
  let experienceId: number;

  beforeAll(async () => {
    const hostEmail = uniqueEmail("hostrbac");

    await request(app)
      .post("/auth/signup")
      .send({ email: hostEmail, password: "host123", role: "host" });

    hostToken = await getToken(hostEmail, "host123");
  });

  it("host can create an experience and it starts as draft", async () => {
    const response = await request(app)
      .post("/experiences")
      .set("Authorization", `Bearer ${hostToken}`)
      .send({
        title: "Test Hike",
        location: "Manali",
        price: 1000,
        start_time: "2026-12-01T09:00:00Z",
      });

    expect(response.status).toBe(201);
    expect(response.body.experience.status).toBe("draft");
    expect(response.body.experience.created_by).toBeDefined();
    experienceId = response.body.experience.id as number;
  });

  it("host can publish their own experience", async () => {
    const response = await request(app)
      .patch(`/experiences/${experienceId}/publish`)
      .set("Authorization", `Bearer ${hostToken}`);

    expect(response.status).toBe(200);
    expect(response.body.experience.status).toBe("published");
  });

  it("user role cannot create an experience", async () => {
    const userEmail = uniqueEmail("userrbac");

    await request(app)
      .post("/auth/signup")
      .send({ email: userEmail, password: "user123", role: "user" });

    const userToken = await getToken(userEmail, "user123");

    const response = await request(app)
      .post("/experiences")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        title: "Test",
        location: "X",
        price: 100,
        start_time: "2026-12-01T09:00:00Z",
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });
});
