export function buildCoursePrompt({ gameKey, roomCode, notes, participants }) {
  const know = notes
    .filter((n) => n.type === "know")
    .map((n) => `- ${n.text} (بواسطة: ${n.author || "مجهول"})`)
    .join("\n") || "لا يوجد";

  const want = notes
    .filter((n) => n.type === "want")
    .map((n) => `- ${n.text} (بواسطة: ${n.author || "مجهول"})`)
    .join("\n") || "لا يوجد";

  const learned = notes
    .filter((n) => n.type === "learned")
    .map((n) => `- ${n.text} (بواسطة: ${n.author || "مجهول"})`)
    .join("\n") || "لا يوجد";

  const participantsSummary = (participants || [])
    .map((p) => `- ${p.name || "مشارك"} | عدد البطاقات: ${p.notesCount || 0}`)
    .join("\n") || "لا يوجد";

  return `
أنت خبير في تصميم البرامج التدريبية.

لديك بيانات من لعبة تعليمية اسمها ${gameKey}.
الغرفة الحالية: ${roomCode}

بيانات المشاركين:
${participantsSummary}

قسم K (ماذا يعرف المشاركون؟):
${know}

قسم W (ماذا يريد المشاركون أن يعرفوا؟):
${want}

قسم L (ماذا تعلم المشاركون؟):
${learned}

المطلوب:
1) حلل احتياجات هذه الغرفة.
2) اقترح من 3 إلى 5 دورات تدريبية مناسبة لهذه المجموعة.
3) لا تقترح دورات مكررة لما تعلموه بالفعل إلا إذا كانت المرحلة التالية.
4) اجعل الاقتراحات عملية ومباشرة.
5) أعد النتيجة بصيغة JSON فقط بدون أي نص إضافي.

أعد النتيجة بهذا الشكل فقط:
{
  "summary": "ملخص قصير لاحتياجات المجموعة",
  "courses": [
    {
      "title": "اسم الدورة",
      "description": "وصف واضح ومختصر للدورة",
      "reason": "سبب اقتراح هذه الدورة",
      "level": "مبتدئ أو متوسط أو متقدم"
    }
  ]
}
`.trim();
}