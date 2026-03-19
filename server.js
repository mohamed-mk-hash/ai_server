import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import crypto from "crypto";
import { generateCourseSuggestions } from "./services/openrouterService.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function createAdminToken() {
  const payload = {
    email: process.env.ADMIN_EMAIL,
    exp: Date.now() + (1000 * 60 * 60 * 12) // 12 hours
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString("base64url");

  const signature = crypto
    .createHmac("sha256", process.env.ADMIN_AUTH_SECRET || "fallback-secret")
    .update(payloadBase64)
    .digest("base64url");

  return `${payloadBase64}.${signature}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return false;
  }

  const [payloadBase64, signature] = token.split(".");

  const expectedSignature = crypto
    .createHmac("sha256", process.env.ADMIN_AUTH_SECRET || "fallback-secret")
    .update(payloadBase64)
    .digest("base64url");

  if (signature !== expectedSignature) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf8"));

    if (!payload?.email || !payload?.exp) return false;
    if (payload.email !== process.env.ADMIN_EMAIL) return false;
    if (Date.now() > payload.exp) return false;

    return true;
  } catch {
    return false;
  }
}

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!verifyAdminToken(token)) {
    return res.status(401).json({
      ok: false,
      error: "غير مصرح. الرجاء تسجيل الدخول أولًا"
    });
  }

  next();
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "AI server is running with OpenRouter"
  });
});

app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body || {};

  const validEmail = process.env.ADMIN_EMAIL || "";
  const validPassword = process.env.ADMIN_PASSWORD || "";

  if (!email || !password) {
    return res.status(400).json({
      ok: false,
      error: "الرجاء إدخال البريد الإلكتروني وكلمة المرور"
    });
  }

  if (email !== validEmail || password !== validPassword) {
    return res.status(401).json({
      ok: false,
      error: "بيانات الدخول غير صحيحة"
    });
  }

  const token = createAdminToken();

  return res.json({
    ok: true,
    token
  });
});

app.get("/api/admin/verify", (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!verifyAdminToken(token)) {
    return res.status(401).json({
      ok: false,
      error: "جلسة غير صالحة"
    });
  }

  return res.json({
    ok: true
  });
});

app.post("/api/ai/suggestions", requireAdminAuth, async (req, res) => {
  try {
    const { gameKey, roomCode, notes, participants } = req.body;

    if (!gameKey || !roomCode || !Array.isArray(notes)) {
      return res.status(400).json({
        ok: false,
        error: "بيانات ناقصة: gameKey أو roomCode أو notes"
      });
    }

    const result = await generateCourseSuggestions({
      gameKey,
      roomCode,
      notes,
      participants: Array.isArray(participants) ? participants : []
    });

    return res.json({
      ok: true,
      roomCode,
      result
    });
  } catch (error) {
    console.error("OPENROUTER ERROR:", error);

    return res.status(500).json({
      ok: false,
      error: error?.message || "حدث خطأ أثناء توليد الاقتراحات"
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI server running on http://localhost:${PORT}`);
});