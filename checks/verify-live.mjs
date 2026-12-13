// The site's own real-use test. Run by verify_live against the deployed preview
// in Chromium and WebKit; prints one VERIFY_LIVE line and exits 0 only when
// everything passed.
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
const BROWSER = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();
const PAGES = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

const controls = [];
const downloads = [];
const record = (name, ok, detail) => controls.push({ name, ok: !!ok, detail: String(detail ?? "").slice(0, 160) });
const consoleErrors = [];
const failedRequests = [];
const overflow = [];

const IGNORE = [/report-only/i, /\[Report Only\]/i, /content-security-policy/i];

function noteConsole(page) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (IGNORE.some((re) => re.test(text))) return;
    consoleErrors.push(`${page.url()} ${text}`.slice(0, 240));
  });
  page.on("pageerror", (error) => consoleErrors.push(`${page.url()} ${error.message}`.slice(0, 240)));
  page.on("requestfailed", (request) => {
    if (new URL(request.url()).origin !== new URL(BASE).origin) return;
    const failure = request.failure()?.errorText ?? "";
    // A navigation cancels the requests it interrupts (prefetches, probes in flight);
    // that is the browser giving up, not the site refusing. Real failures still count.
    if (/ERR_ABORTED|Load request cancelled/i.test(failure)) return;
    failedRequests.push(`${request.method()} ${request.url()} ${failure}`.slice(0, 240));
  });
  page.on("response", (response) => {
    if (new URL(response.url()).origin !== new URL(BASE).origin) return;
    if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`.slice(0, 240));
  });
}

async function noOverflow(page, label) {
  const width = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  if (width.scroll > width.client + 1) overflow.push(`${label}: ${width.scroll} > ${width.client}`);
  return width.scroll <= width.client + 1;
}

async function answerAll(page) {
  for (let i = 0; i < 25; i += 1) {
    if (await page.locator("[data-result]").count()) return true;
    const option = page.locator("[data-option]").first();
    if (!(await option.count())) return false;
    await option.click();
    const primary = page.locator('[data-tool-action="primary"]').first();
    if (!(await primary.count())) return false;
    await primary.click();
    await page.waitForTimeout(80);
  }
  return (await page.locator("[data-result]").count()) > 0;
}

async function run(browserType) {
  const browser = await browserType.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  noteConsole(page);

  // Every page renders, without a console error or a horizontal scrollbar.
  for (const path of PAGES) {
    const response = await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(200);
    const h1 = await page.locator("h1").count();
    record(`page ${path}`, response && response.status() === 200 && h1 >= 1, `status ${response?.status()} h1 ${h1}`);
  }

  // The tool, on its page: not ready → ready → twenty answers → result.
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator("[data-option]").first().waitFor({ timeout: 15000 });
  const hintBefore = await page.locator("[data-tool-hint]").count();
  record("not-ready hint before an answer", hintBefore === 1, `hint nodes ${hintBefore}`);

  const firstOption = page.locator("[data-option]").first();
  await firstOption.focus();
  await page.keyboard.press("Enter");
  const selected = await page.locator('[data-option][aria-pressed="true"]').count();
  record("option answers to the keyboard", selected === 1, `pressed ${selected}`);

  const progressBefore = (await page.locator("[data-progress]").first().textContent())?.trim() ?? "";
  const primary = page.locator('[data-tool-action="primary"]').first();
  await primary.press("Enter");
  await page.waitForTimeout(150);
  const progressAfter = (await page.locator("[data-progress]").first().textContent())?.trim() ?? "";
  record("primary advances the quiz", progressBefore && progressAfter && progressBefore !== progressAfter, `${progressBefore} -> ${progressAfter}`);

  const answered = await answerAll(page);
  const output = answered ? ((await page.locator("[data-result]").first().getAttribute("data-tool-output")) ?? "").trim() : "";
  record("result after 20 answers", answered && output.length > 0, output.slice(0, 80));
  const tierName = (await page.locator(".ss-card-name").first().textContent())?.trim() ?? "";
  const bars = await page.locator("[data-trait-bar]").count();
  record("result card shows tier and traits", tierName.length > 0 && bars >= 3, `${tierName} / ${bars} bars`);

  // Export: a real PNG download.
  const exportButton = page.locator('[data-tool-action="export"]').first();
  if (await exportButton.count()) {
    let file = null;
    try {
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), exportButton.click()]);
      const path = await download.path();
      const { readFile } = await import("node:fs/promises");
      const bytes = await readFile(path);
      file = { type: bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "PNG" : "other", bytes: bytes.length };
    } catch (error) {
      file = { type: `error:${String(error).slice(0, 60)}`, bytes: 0 };
    }
    downloads.push({ name: "card-png", ok: file.type === "PNG" && file.bytes > 10000, type: file.type, bytes: file.bytes });
  } else {
    downloads.push({ name: "card-png", ok: false, type: "missing", bytes: 0 });
  }

  // Share writes a status line (clipboard or the native sheet), then restart clears the result.
  const shareButton = page.locator('[data-tool-action="share"]').first();
  if (await shareButton.count()) {
    await shareButton.click();
    await page.waitForTimeout(400);
    const status = (await page.locator(".ss-status").first().textContent().catch(() => ""))?.trim() ?? "";
    record("share answers", status.length > 0, status);
  }
  const restartButton = page.locator('[data-tool-action="restart"]').first();
  if (await restartButton.count()) {
    await restartButton.click();
    await page.waitForTimeout(200);
    const cleared = (await page.locator("[data-result]").count()) === 0 && (await page.locator("[data-option]").count()) > 0;
    record("restart returns to the first question", cleared, `result ${await page.locator("[data-result]").count()}`);
  }

  // The example mode: picking it and pressing the primary gives a scored card at once.
  const modeSelect = page.locator('[data-tool-input="answers"]').first();
  if (await modeSelect.count()) {
    await modeSelect.waitFor({ state: "visible", timeout: 15000 });
    await modeSelect.selectOption("demo", { timeout: 15000 });
    const demoPrimary = page.locator('[data-tool-action="primary"]').first();
    await demoPrimary.click();
    await page.locator("[data-result]").first().waitFor({ timeout: 15000 });
    const demoOutput = ((await page.locator("[data-result]").first().getAttribute("data-tool-output").catch(() => "")) ?? "").trim();
    record("example mode produces a result", demoOutput.length > 0, demoOutput.slice(0, 60));
    // The worked example ends on its card; restarting brings the questions back,
    // then the mode control is driven the other way again.
    const demoRestart = page.locator('[data-tool-action="restart"]').first();
    if (await demoRestart.count()) await demoRestart.click();
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.locator("[data-option]").first().waitFor({ timeout: 15000 });
    const modeBack = page.locator('[data-tool-input="answers"]').first();
    await modeBack.waitFor({ state: "visible", timeout: 15000 });
    await modeBack.selectOption("one-by-one", { timeout: 15000 });
    await page.waitForTimeout(150);
    record("mode switch returns to the questions", (await page.locator("[data-option]").count()) > 0 && (await page.locator("[data-result]").count()) === 0, `result ${await page.locator("[data-result]").count()}`);
  } else {
    record("mode select present", false, "no [data-tool-input=answers]");
  }

  // Desktop first screen: the tool's controls and its result sit inside 900px.
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator("[data-option]").first().waitFor({ timeout: 15000 });
  const firstScreenBefore = await page.evaluate(() => {
    const bottom = (selector) => {
      const node = document.querySelector(selector);
      return node ? Math.round(node.getBoundingClientRect().bottom) : -1;
    };
    return { viewport: window.innerHeight, option: bottom("[data-option]"), primary: bottom('[data-tool-action="primary"]') };
  });
  record("input and primary on the first screen", firstScreenBefore.option > 0 && firstScreenBefore.primary > 0 && firstScreenBefore.primary <= firstScreenBefore.viewport, JSON.stringify(firstScreenBefore));
  await answerAll(page);
  const firstScreenAfter = await page.evaluate(() => {
    const node = document.querySelector("[data-result]");
    return { viewport: window.innerHeight, result: node ? Math.round(node.getBoundingClientRect().bottom) : -1 };
  });
  record("result in view after the run", firstScreenAfter.result > 0 && firstScreenAfter.result <= firstScreenAfter.viewport + 4, JSON.stringify(firstScreenAfter));
  await noOverflow(page, "home 1440");

  // Contact: a real message posts and the status line answers.
  await page.goto(BASE + "/contact/", { waitUntil: "domcontentloaded" });
  const form = page.locator("form[data-shipsite-contact]").first();
  if (await form.count()) {
    await page.fill('input[name="email"]', "verify-live@example.com");
    await page.fill('textarea[name="message"]', "自动化测试留言：验证联系表单能存进站点自己的数据库。");
    await form.locator('button[type="submit"]').first().click();
    await page.waitForTimeout(2500);
    const status = (await page.locator("[data-shipsite-status]").first().textContent())?.trim() ?? "";
    record("contact form answers", status.length > 0, status);
  } else {
    record("contact form present", false, "no form[data-shipsite-contact]");
  }

  await context.close();

  // Phone: the same core flow with touch, and no overflow anywhere.
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: browserType === chromium ? undefined : undefined,
  });
  await phone.addInitScript(() => {
    delete Navigator.prototype.gpu;
  }).catch(() => {});
  const phonePage = await phone.newPage();
  noteConsole(phonePage);
  for (const path of PAGES) {
    await phonePage.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await phonePage.waitForTimeout(200);
    await noOverflow(phonePage, `phone ${path}`);
  }
  await phonePage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await phonePage.locator("[data-option]").first().waitFor({ timeout: 15000 });
  const phoneTool = await phonePage.evaluate(() => {
    const option = document.querySelector("[data-option]");
    const primary = document.querySelector('[data-tool-action="primary"]');
    return {
      viewport: window.innerHeight,
      option: option ? Math.round(option.getBoundingClientRect().top) : -1,
      primary: primary ? Math.round(primary.getBoundingClientRect().bottom) : -1,
    };
  });
  record("phone: the tool is on the first screen", phoneTool.option > 0 && phoneTool.option < phoneTool.viewport && phoneTool.primary > 0 && phoneTool.primary <= phoneTool.viewport, JSON.stringify(phoneTool));
  const phoneAnswered = await answerAll(phonePage);
  record("phone: the run reaches a result", phoneAnswered, `result ${await phonePage.locator("[data-result]").count()}`);
  await phone.close();
  await browser.close();
}

const launcher = BROWSER === "webkit" ? webkit : chromium;
try {
  await run(launcher);
} catch (error) {
  record("script ran to the end", false, String(error).slice(0, 200));
}

const payload = {
  controls,
  downloads,
  share: { ok: controls.filter((item) => /share/.test(item.name)).every((item) => item.ok) },
  overflow,
  consoleErrors,
  failedRequests,
};
console.log("VERIFY_LIVE " + JSON.stringify(payload));
const ok = controls.every((item) => item.ok)
  && downloads.every((item) => item.ok)
  && overflow.length === 0
  && consoleErrors.length === 0
  && failedRequests.length === 0;
process.exit(ok ? 0 : 1);
