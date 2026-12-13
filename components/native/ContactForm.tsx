"use client";

import { useState, type FormEvent } from "react";
import type { UiStrings } from "../../lib/ui-strings";

// 联系表单：本站唯一的留言入口。提交到本站自己的 Worker，存进 D1，
// 状态行如实写出「存下了没有」，不承诺看不见的邮箱地址。

type State = "idle" | "sending" | "ok" | "invalid" | "error";

export function ContactForm({ t }: { t: UiStrings }) {
  const [state, setState] = useState<State>("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email || !email.includes("@") || !message) {
      setState("invalid");
      return;
    }
    setState("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "").trim(),
          email,
          category: String(data.get("category") ?? "other"),
          message,
          path: window.location.pathname,
        }),
      });
      if (!response.ok) {
        setState("error");
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as { stored?: boolean };
      setState(payload.stored === false ? "error" : "ok");
      if (payload.stored !== false) form.reset();
    } catch {
      setState("error");
    }
  }

  const status =
    state === "ok" ? t.contactOk : state === "invalid" ? t.contactInvalid : state === "error" ? t.contactFailed : "";

  return (
    <form className="ss-form" data-shipsite-contact onSubmit={submit} noValidate>
      <div className="ss-form-row">
        <label className="ss-field">
          <span className="ss-field-label">{t.fieldName}</span>
          <input className="ss-input" type="text" name="name" autoComplete="name" />
        </label>
        <label className="ss-field">
          <span className="ss-field-label">
            {t.fieldEmail} <span className="ss-field-required">{t.contactRequired}</span>
          </span>
          <input className="ss-input" type="email" name="email" autoComplete="email" required />
        </label>
      </div>

      <label className="ss-field">
        <span className="ss-field-label">{t.fieldCategory}</span>
        <select className="ss-select" name="category" defaultValue="result">
          <option value="result">{t.contactCategoryResult}</option>
          <option value="content">{t.contactCategoryContent}</option>
          <option value="billing">{t.contactCategoryBilling}</option>
          <option value="other">{t.contactCategoryOther}</option>
        </select>
      </label>

      <label className="ss-field">
        <span className="ss-field-label">
          {t.fieldMessage} <span className="ss-field-required">{t.contactRequired}</span>
        </span>
        <textarea className="ss-textarea" name="message" rows={6} required />
        <span className="ss-field-hint">{t.fieldMessageHint}</span>
      </label>

      <button type="submit" className="ss-primary ss-form-submit" aria-busy={state === "sending" ? "true" : "false"}>
        {state === "sending" ? t.contactSending : t.submitContact}
      </button>
      <p className="ss-form-status" data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
