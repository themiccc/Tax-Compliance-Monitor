import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterBody, LoginBody, LoginResponse } from "@workspace/api-zod";
import { createHash, randomBytes } from "crypto";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function hashPassword(password: string): string {
  const salt = "gst_salt_2024";
  return createHash("sha256").update(password + salt).digest("hex");
}

function generateToken(userId: number, email: string, role: string): string {
  const payload = Buffer.from(JSON.stringify({ userId, email, role, exp: Date.now() + 86400000 * 7 })).toString("base64");
  const sig = createHash("sha256").update(payload + (process.env.SESSION_SECRET ?? "secret")).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): { userId: number; email: string; role: string } | null {
  try {
    const [payload, sig] = token.split(".");
    const expected = createHash("sha256").update(payload + (process.env.SESSION_SECRET ?? "secret")).digest("hex");
    if (sig !== expected) return null;
    const data = JSON.parse(Buffer.from(payload, "base64").toString());
    if (data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const [user] = await db.insert(usersTable).values({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: hashPassword(parsed.data.password),
    role: "user",
  }).returning();

  const token = generateToken(user.id, user.email, user.role);
  res.status(201).json(LoginResponse.parse({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  }));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (!user || user.passwordHash !== hashPassword(parsed.data.password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = generateToken(user.id, user.email, user.role);
  res.json(LoginResponse.parse({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  }));
});

export default router;
