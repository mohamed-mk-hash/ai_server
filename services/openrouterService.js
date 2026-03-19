import dotenv from "dotenv";
import OpenAI from "openai";
import { buildCoursePrompt } from "../prompts/coursePrompt.js";

dotenv.config();

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1"
});

function extractJson(text) {
  if (!text) {
    throw new Error("لم يتم إرجاع أي محتوى من النموذج");
  }

  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

export async function generateCourseSuggestions({ gameKey, roomCode, notes, participants }) {
  const prompt = buildCoursePrompt({ gameKey, roomCode, notes, participants });

  const response = await client.chat.completions.create({
    model: "openrouter/free",
    messages: [
      {
        role: "system",
        content: [
          "أنت خبير تصميم برامج تدريبية.",
          "أعد دائمًا JSON فقط.",
          "ممنوع كتابة أي شرح خارج JSON.",
          "إذا لم تتوفر بيانات كافية، أعد JSON صحيحًا مع courses فارغة."
        ].join(" ")
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.4,
    extra_headers: {
      "HTTP-Referer": process.env.SITE_URL || "http://localhost:5500",
      "X-OpenRouter-Title": process.env.SITE_NAME || "Training Games Admin"
    }
  });

  const raw = response.choices?.[0]?.message?.content || "";
  return extractJson(raw);
}