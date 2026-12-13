"use client";

import { useEffect, useState } from "react";

export function DailyNewsButton() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const today = new Date().toLocaleDateString("en-CA");
  const storageKey = `daymark-news-sent-${today}`;

  useEffect(() => {
    if (localStorage.getItem(storageKey) === "true") {
      setStatus("success");
      setMessage("Today's briefing was sent.");
    }
  }, [storageKey]);

  async function sendDigest() {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/news/daily-mail", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send the news digest.");
      localStorage.setItem(storageKey, "true");
      setStatus("success");
      setMessage(`Sent ${data.count} stories to your email.`);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not send the news digest.");
    }
  }

  return (
    <div className="daily-news-control">
      <button type="button" onClick={sendDigest} disabled={status === "loading" || status === "success"} className="daily-news-button">
        <span aria-hidden="true">✦</span>
        {status === "loading" ? "Sending…" : status === "success" ? "Sent today" : "Email top 10"}
      </button>
      {message && (
        <p role={status === "error" ? "alert" : "status"} className={`daily-news-message ${status === "error" ? "daily-news-error" : ""}`}>
          {message}
        </p>
      )}
    </div>
  );
}
