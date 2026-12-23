import { test, after } from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app";
import { db } from "../src/db";

const server = app.listen(0);
const base = `http://localhost:${(server.address() as { port: number }).port}/api/v1`;
after(async () => { server.close(); await db.$disconnect(); });

const post = (path: string, body: object, token = "") =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
const login = async (username: string) =>
  (await (await post("/auth/login", { username, password: process.env.SEED_PASSWORD })).json()) as
    { token: string; user: { id: string } };

test("wrong password is refused", async () => {
  assert.equal((await post("/auth/login", { username: "admin", password: "wrong" })).status, 401);
});
test("cashier cannot manage users", async () => {
  const { token } = await login("cashier.kp");
  assert.equal((await post("/users", {}, token)).status, 403);
});
test("another company gets not found", async () => {
  const cashier = await login("cashier.kp");
  const other = await login("other.admin");
  assert.equal((await post(`/users/${cashier.user.id}/deactivate`, {}, other.token)).status, 404);
});
test("a switched-off user loses access at once", async () => {
  const admin = await login("admin");
  const bar = await login("bar.kp");
  assert.equal((await post(`/users/${bar.user.id}/deactivate`, {}, admin.token)).status, 200);
  assert.equal((await post("/users", {}, bar.token)).status, 401);
  await db.user.update({ where: { id: bar.user.id }, data: { isActive: true } });
});
