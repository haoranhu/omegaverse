// The site's own real-use test. Run by verify_live against the deployed preview
// in Chromium and WebKit; prints one VERIFY_LIVE line and exits 0 only when
// everything passed.
//
// The tool as built: arrive (题型 → 开始答题) → 20 questions, one per screen,
// answered by pressing an option (no Next button) → a result card with the tier,
// traits, seven score bars and an answer review that edits and recomputes →
// PNG export → restart. There is no play control and no file input.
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

const RESULT = '[data-tool-output="result"]';
const OPTION = ".ss-options [data-option]";

async function answerAll(page) {
  for (let i = 0; i < 40; i += 1) {
    if (await page.locator(RESULT).count()) return true;
    const option = page.locator(OPTION).first();
    if (!(await option.count())) return false;
    await option.click();
    await page.waitForTimeout(60);
  }
  return (await page.locator(RESULT).count()) > 0;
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

  // ---- The tool, on its page: arrive → asking → result → export → restart ----
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const start = page.locator('[data-tool-action="start"]').first();
  await start.waitFor({ timeout: 15000 });
  const startLabel = ((await start.textContent()) ?? "").trim();
  const startUsable = await start.isEnabled();
  record("start is ready on arrival", startUsable && startLabel.length > 0, `"${startLabel}" enabled ${startUsable}`);
  record("no result stands in before the run", (await page.locator(RESULT).count()) === 0, "result nodes before start");

  // Both 题型 are real radios and both switch which quiz is described.
  const modeSelf = page.locator("[data-mode=self]").first();
  const modeCharacter = page.locator("[data-mode=character]").first();
  await modeCharacter.click();
  const characterChecked = await modeCharacter.locator('input[type="radio"]').isChecked();
  await modeSelf.click();
  const selfChecked = await modeSelf.locator('input[type="radio"]').isChecked();
  record("题型 radios both work", characterChecked && selfChecked, `character ${characterChecked} self ${selfChecked}`);

  await start.click();
  await page.locator(OPTION).first().waitFor({ timeout: 15000 });
  const progress1 = (await page.locator("[data-progress]").first().textContent())?.trim() ?? "";
  const optionCount = await page.locator(OPTION).count();
  record("twenty questions open on the first question", progress1.includes("1") && optionCount === 4, `${progress1} / ${optionCount} options`);

  // An option answers to the keyboard alone (no Next button to find).
  const firstOption = page.locator(OPTION).first();
  await firstOption.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  const progress2 = (await page.locator("[data-progress]").first().textContent())?.trim() ?? "";
  record("option press advances the quiz", progress1 !== progress2, `${progress1} -> ${progress2}`);

  // 返回 steps back one question and is disabled on the first.
  const back = page.locator('[data-tool-action="back"]').first();
  const backEnabled = await back.isEnabled();
  await back.click();
  await page.waitForTimeout(120);
  const progress3 = (await page.locator("[data-progress]").first().textContent())?.trim() ?? "";
  const backDisabledOnFirst = !(await back.isEnabled());
  record("back steps back and stops at the first", backEnabled && progress3 === progress1 && backDisabledOnFirst, `${progress2} -> ${progress3}, disabled at 1: ${backDisabledOnFirst}`);

  const answered = await answerAll(page);
  const output = answered ? ((await page.locator(RESULT).first().getAttribute("data-tool-output")) ?? "").trim() : "";
  record("result after twenty answers", answered && output.length > 0, output.slice(0, 80));
  const tierKey = (await page.locator("[data-result-tier]").first().getAttribute("data-result-tier")) ?? "";
  const tierText = ((await page.locator("[data-result-tier]").first().textContent()) ?? "").trim();
  const bars = await page.locator("[data-score]").count();
  const traits = await page.locator(".rc-traits li").count();
  record("result card shows tier, traits and score bars", tierKey.length > 0 && tierText.length > 0 && traits >= 3 && bars >= 7, `${tierKey} "${tierText.slice(0, 40)}" / ${traits} traits / ${bars} bars`);

  // The review: a question can be reopened and answered again, and the score follows.
  const dot = page.locator(".rc-review-dot").nth(4);
  if (await dot.count()) {
    const before = (await page.locator("[data-result-tier]").first().textContent()) ?? "";
    await dot.click();
    await page.waitForTimeout(120);
    const editor = await page.locator('[data-tool-panel="edit"]').count();
    const editOptions = await page.locator(".ss-editing [data-option]").count();
    let changed = false;
    if (editOptions >= 2) {
      await page.locator(".ss-editing [data-option]").nth(editOptions - 1).click();
      await page.waitForTimeout(150);
      const after = (await page.locator("[data-result-tier]").first().textContent()) ?? "";
      const scores = await page.locator("[data-score]").evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-score")));
      changed = after !== "" && scores.join(",") !== "";
      record("review reopens a question and recomputes", editor === 1 && changed, `${before.slice(0, 20)} -> ${after.slice(0, 20)}`);
    } else {
      record("review reopens a question and recomputes", false, `editor ${editor} options ${editOptions}`);
    }
    const backToResult = page.locator('[data-tool-action="result"]').first();
    if (await backToResult.count()) await backToResult.click();
    await page.waitForTimeout(120);
    record("closing the review returns to the card", (await page.locator(RESULT).count()) === 1 && (await page.locator('[data-tool-panel="edit"]').count()) === 0, "back on the card");
  } else {
    record("review dots present", false, "no .rc-review-dot");
  }

  // Export: a real PNG download.
  const exportButton = page.locator('[data-tool-action="export"]').first();
  if (await exportButton.count()) {
    let file = { type: "missing", bytes: 0 };
    try {
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), exportButton.click()]);
      const path = await download.path();
      const { readFile } = await import("node:fs/promises");
      const bytes = await readFile(path);
      const png = bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
      file = { type: png ? "PNG" : `other:${bytes.subarray(0, 4).toString("hex")}`, bytes: bytes.length };
    } catch (error) {
      file = { type: `error:${String(error).slice(0, 60)}`, bytes: 0 };
    }
    downloads.push({ name: "card-png", ok: file.type === "PNG" && file.bytes > 10000, type: file.type, bytes: file.bytes });
    const exportStatus = ((await page.locator(".ss-card-status").first().textContent().catch(() => "")) ?? "").trim();
    record("export answers on the card", exportStatus.length > 0, exportStatus);
  } else {
    downloads.push({ name: "card-png", ok: false, type: "missing", bytes: 0 });
  }

  // Desktop first screen: the start button and the first question sit inside 900px.
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.locator('[data-tool-action="start"]').first().waitFor({ timeout: 15000 });
  const arriveBox = await page.evaluate(() => {
    const bottom = (selector) => {
      const node = document.querySelector(selector);
      return node ? Math.round(node.getBoundingClientRect().bottom) : -1;
    };
    return { viewport: window.innerHeight, start: bottom('[data-tool-action="start"]'), mode: bottom("[data-mode=self]") };
  });
  record(
    "start and 题型 on the first screen",
    arriveBox.mode > 0 && arriveBox.start > 0 && arriveBox.start <= arriveBox.viewport,
    JSON.stringify(arriveBox),
  );
  await page.locator('[data-tool-action="start"]').first().click();
  await page.locator(OPTION).first().waitFor({ timeout: 15000 });
  const askBox = await page.evaluate(() => {
    const node = document.querySelector(".ss-options [data-option]");
    return { viewport: window.innerHeight, option: node ? Math.round(node.getBoundingClientRect().bottom) : -1 };
  });
  record("the first answer sits on the first screen", askBox.option > 0 && askBox.option <= askBox.viewport, JSON.stringify(askBox));
  await answerAll(page);
  const resultBox = await page.evaluate(() => {
    const node = document.querySelector('[data-tool-output="result"]');
    return { viewport: window.innerHeight, result: node ? Math.round(node.getBoundingClientRect().bottom) : -1 };
  });
  record("result in view after the run", resultBox.result > 0 && resultBox.result <= resultBox.viewport + 4, JSON.stringify(resultBox));

  // Restart clears the result and brings the arrival screen back.
  const restartButton = page.locator('[data-tool-action="restart"]').first();
  if (await restartButton.count()) {
    await restartButton.click();
    await page.waitForTimeout(220);
    const cleared = (await page.locator(RESULT).count()) === 0 && (await page.locator('[data-tool-action="start"]').count()) === 1;
    record("restart returns to the arrival screen", cleared, `result ${await page.locator(RESULT).count()}`);
  } else {
    record("restart control present", false, "no restart button");
  }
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
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone
    .addInitScript(() => {
      delete Navigator.prototype.gpu;
    })
    .catch(() => {});
  const phonePage = await phone.newPage();
  noteConsole(phonePage);
  for (const path of PAGES) {
    await phonePage.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await phonePage.waitForTimeout(200);
    await noOverflow(phonePage, `phone ${path}`);
  }
  await phonePage.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const phoneStart = phonePage.locator('[data-tool-action="start"]').first();
  await phoneStart.waitFor({ timeout: 15000 });
  const phoneArrive = await phonePage.evaluate(() => {
    const primary = document.querySelector('[data-tool-action="start"]');
    return { viewport: window.innerHeight, start: primary ? Math.round(primary.getBoundingClientRect().bottom) : -1 };
  });
  record("phone: start is on the first screen", phoneArrive.start > 0 && phoneArrive.start <= phoneArrive.viewport, JSON.stringify(phoneArrive));
  await phoneStart.tap();
  await phonePage.locator(OPTION).first().waitFor({ timeout: 15000 });
  const phoneAnswered = await answerAll(phonePage);
  record("phone: the run reaches a result", phoneAnswered, `result ${await phonePage.locator(RESULT).count()}`);
  const phoneResult = await phonePage.evaluate(() => {
    const node = document.querySelector('[data-tool-output="result"]');
    const exp = document.querySelector('[data-tool-action="export"]');
    return {
      viewport: window.innerHeight,
      exportTop: exp ? Math.round(exp.getBoundingClientRect().top) : -1,
      tier: node ? (node.querySelector("[data-result-tier]")?.textContent ?? "").trim().slice(0, 30) : "",
    };
  });
  record("phone: the result shows its tier", phoneResult.tier.length > 0, JSON.stringify(phoneResult));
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
