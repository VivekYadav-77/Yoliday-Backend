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

describe("Bookings", () => {
  let hostToken: string;
  let userToken: string;
  let publishedExperienceId: number;
  let draftExperienceId: number;

  beforeAll(async () => {
    const hostEmail = uniqueEmail("booking-host");
    const userEmail = uniqueEmail("booking-user");

    await request(app)
      .post("/auth/signup")
      .send({ email: hostEmail, password: "host123", role: "host" });
    await request(app)
      .post("/auth/signup")
      .send({ email: userEmail, password: "user123", role: "user" });

    hostToken = await getToken(hostEmail, "host123");
    userToken = await getToken(userEmail, "user123");

    const publishedResponse = await request(app)
      .post("/experiences")
      .set("Authorization", `Bearer ${hostToken}`)
      .send({
        title: "Booking Published Experience",
        location: "Goa",
        price: 800,
        start_time: "2026-12-11T09:00:00Z",
      });

    publishedExperienceId = publishedResponse.body.experience.id as number;

    await request(app)
      .patch(`/experiences/${publishedExperienceId}/publish`)
      .set("Authorization", `Bearer ${hostToken}`);

    const draftResponse = await request(app)
      .post("/experiences")
      .set("Authorization", `Bearer ${hostToken}`)
      .send({
        title: "Booking Draft Experience",
        location: "Goa",
        price: 500,
        start_time: "2026-12-12T09:00:00Z",
      });

    draftExperienceId = draftResponse.body.experience.id as number;
  });

  it("user can book a published experience via /bookings/:id", async () => {
    const response = await request(app)
      .post(`/bookings/${publishedExperienceId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking.experience_id).toBe(publishedExperienceId);
    expect(response.body.booking.seats).toBe(2);
  });

  it("duplicate booking returns 409", async () => {
    const response = await request(app)
      .post(`/bookings/${publishedExperienceId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("DUPLICATE_BOOKING");
  });

  it("booking a draft experience returns 400", async () => {
    const response = await request(app)
      .post(`/bookings/${draftExperienceId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("EXPERIENCE_NOT_PUBLISHED");
  });
});
