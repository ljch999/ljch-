import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const port = process.env.PORT || 10000;
const apiKey = process.env.OPENAI_API_KEY;

app.get("/health", (_req, res) => res.json({ ok: true, aiConfigured: Boolean(apiKey) }));

app.post("/api/analyze", async (req, res) => {
  const task = String(req.body?.task || "").trim();
  if (!task) return res.status(400).json({ error: "请输入任务需求" });
  const requestKey = String(req.body?.apiKey || "").trim();
  const effectiveKey = requestKey || apiKey;
  if (!effectiveKey) return res.status(503).json({ error: "请先在网站输入并保存 OpenAI API Key" });

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
      body: JSON.stringify({
        model: "gpt-5-mini",
        input: [
          { role: "system", content: [{ type: "input_text", text: "你是一个商业任务分析助手。请用简洁中文分析用户任务，返回严格JSON，字段：type（任务类型）、time（预估时间）、price（建议报价，英镑区间）、steps（4个执行步骤数组）、summary（简短判断）。不要编造无法从需求判断的具体事实。" }] },
          { role: "user", content: [{ type: "input_text", text: task }] }
        ],
        text: { format: { type: "json_object" } }
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: data?.error?.message || "AI 请求失败" });
    const text = data.output_text || data.output?.flatMap(x => x.content || []).find(x => x.type === "output_text")?.text;
    const parsed = JSON.parse(text);
    res.json(parsed);
  } catch (e) {
    res.status(500).json({ error: "AI 分析失败，请稍后重试" });
  }
});

app.listen(port, "0.0.0.0", () => console.log("AI WorkFlow API listening on " + port));