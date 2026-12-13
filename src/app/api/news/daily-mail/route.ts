import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
};

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function extractXmlTag(item: string, tag: string) {
  const match = item.match(new RegExp(`<${tag}(?:[^>]*)>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? decodeXml(match[1].trim()) : "";
}

async function fetchTopNews(): Promise<NewsItem[]> {
  const response = await fetch(
    "https://news.google.com/rss/search?q=(technology%20OR%20business)%20when%3A1d&hl=en-US&gl=US&ceid=US:en",
    { cache: "no-store" },
  );
  if (!response.ok) throw new Error("Could not retrieve today's news.");

  const xml = await response.text();
  const items = xml.match(/<item[\s\S]*?<\/item>/gi)?.slice(0, 30) ?? [];
  return items.map((item) => {
    const title = extractXmlTag(item, "title").replace(/\s+-\s+[^-]+$/, "").trim();
    return {
      title,
      link: extractXmlTag(item, "link"),
      source: extractXmlTag(item, "source"),
      publishedAt: extractXmlTag(item, "pubDate"),
    };
  }).filter((item) => item.title && item.link).slice(0, 20);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function summarizeWithGemini(news: NewsItem[]) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const prompt = `Select the 10 most important and useful technology or business stories from this feed.Which would be helpfull for a aiming to become software engineer at Big Tech. Now he is in PwC as a software engineer with 2yoe.
Avoid duplicates. Write concise, practical summaries.
Return only valid JSON in this shape:
{"items":[{"headline":"...","summary":"...","category":"Technology or Business","link":"..."}]}

News feed:
${JSON.stringify(news)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini could not generate the digest: ${detail.slice(0, 300)}`);
  }

  const result = await response.json();
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned an empty digest.");

  const parsed = JSON.parse(text.replace(/^```json\s*/i, "").replace(/\s*```$/, ""));
  if (!Array.isArray(parsed.items)) throw new Error("Gemini returned an invalid digest.");
  return parsed.items.slice(0, 10);
}

function buildEmailHtml(items: Array<{ headline: string; summary: string; category: string; link: string }>) {
  const newsHtml = items.map((item, index) => `
    <tr>
      <td style="padding:18px 0;border-bottom:1px solid #e5eee9;">
        <div style="font-size:12px;color:#16825a;font-weight:700;text-transform:uppercase;letter-spacing:.08em;">${index + 1}. ${escapeHtml(item.category)}</div>
        <h2 style="margin:7px 0;font-size:18px;line-height:1.35;color:#172033;">${escapeHtml(item.headline)}</h2>
        <p style="margin:0 0 10px;color:#64748b;font-size:14px;line-height:1.65;">${escapeHtml(item.summary)}</p>
        <a href="${escapeHtml(item.link)}" style="color:#16825a;font-size:13px;font-weight:700;text-decoration:none;">Read the story →</a>
      </td>
    </tr>`).join("");

  return `
    <div style="background:#f4f7f5;padding:32px 16px;font-family:Arial,sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;border:1px solid #e2e8f0;">
        <tr><td style="padding:28px;">
          <div style="font-size:15px;font-weight:800;color:#16825a;">DAYMARK</div>
          <h1 style="margin:18px 0 8px;font-size:28px;color:#172033;">Today's top 10 tech & business news</h1>
          <p style="margin:0 0 12px;color:#94a3b8;font-size:13px;">A concise digest prepared with Gemini.</p>
          ${newsHtml}
        </td></tr>
      </table>
    </div>`;
}

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return NextResponse.json({ error: "RESEND_API_KEY is not configured." }, { status: 500 });
  }

  const recipient = process.env.NEWS_EMAIL_TO || session.user.email;
  if (!recipient) {
    return NextResponse.json({ error: "No recipient email is configured." }, { status: 400 });
  }

  try {
    const news = await fetchTopNews();
    if (!news.length) throw new Error("No recent news stories were found.");

    const items = await summarizeWithGemini(news);
    const from = process.env.NEWS_EMAIL_FROM || "Daymark <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject: `Today's Top 10 Tech & Business News — ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
        html: buildEmailHtml(items),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Email service rejected the message: ${detail.slice(0, 300)}`);
    }

    return NextResponse.json({ success: true, count: items.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send today's digest.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
