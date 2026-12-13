// The selling funnel's one delegate. The platform describes it as lib/shipsite-funnel.js generated
// from shared/selling-funnel.ts FUNNEL_RUNTIME_SOURCE; this build tree has no such generator, and
// the site rendered and built fine without it, so the site keeps its own copy here: same export
// names, same contract (lib/shipsite-events.ts and components/SiteEvents.tsx import it).
//
// It reports what the page marks:
//   paywall_shown  — once per paywall card ([data-shipsite-paywall]) that becomes visible, with the
//                    moment/offer/variant the card carries;
//   cta_click      — on the press of any purchase control ([data-shipsite-cta]) before it navigates.
// The first install on a page wins.

type Props = Record<string, string | number | boolean>;
type Track = (name: string, props: Props) => void;

/** Older spellings of the kit's events, folded onto the canonical name. */
export const eventAliases: Readonly<Record<string, string>> = Object.freeze({
  paywall_view: "paywall_shown",
  paywall_impression: "paywall_shown",
  checkout_click: "cta_click",
  cta_press: "cta_click",
  tool_start: "task_start",
  tool_complete: "task_complete",
  tool_error: "task_error",
  download: "export",
});

const MARK_PAYWALL = "data-shipsite-paywall";
const MARK_CTA = "data-shipsite-cta";
/** One report per card per moment per session: a card that scrolls out and back is one sighting. */
const seen = new Set<string>();

function text(node: Element | null, name: string): string {
  const value = node?.getAttribute?.(name);
  return typeof value === "string" ? value.slice(0, 60) : "";
}

function cardProps(node: Element): Props {
  return {
    moment: text(node, "data-shipsite-moment") || "unknown",
    offer_id: text(node, "data-shipsite-offer") || "unknown",
    ...(text(node, "data-shipsite-variant") ? { variant: text(node, "data-shipsite-variant") } : {}),
    ...(text(node, "data-shipsite-where") ? { where: text(node, "data-shipsite-where") } : {}),
    ...(text(node, "data-shipsite-reason") ? { reason: text(node, "data-shipsite-reason") } : {}),
  };
}

function visible(node: Element): boolean {
  const el = node as HTMLElement;
  if (!el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) < 0.05) return false;
  return rect.top < window.innerHeight && rect.bottom > 0;
}

export function installShipsiteFunnel(track: Track, mayReport: () => boolean = () => true): unknown {
  const win = window as any;
  if (win.__shipsiteFunnel) return win.__shipsiteFunnel;

  const report = (name: string, props: Props) => {
    try {
      if (mayReport()) track(name, props);
    } catch { /* a report never breaks the page */ }
  };

  const scan = () => {
    let cards: Element[] = [];
    try { cards = Array.from(document.querySelectorAll(`[${MARK_PAYWALL}]`)); } catch { return; }
    for (const card of cards) {
      const props = cardProps(card);
      const key = `${props.moment}|${props.offer_id}|${props.variant ?? ""}|${props.where ?? ""}`;
      if (seen.has(key) || !visible(card)) continue;
      seen.add(key);
      report("paywall_shown", props);
    }
  };

  const onClick = (event: Event) => {
    const target = event.target as Element | null;
    const cta = target?.closest?.(`[${MARK_CTA}]`) as Element | null;
    if (!cta) return;
    const props: Props = { ...cardProps(cta) };
    if (props.moment === "unknown") props.moment = "page";
    const product = text(cta, "data-product");
    if (product) props.product = product;
    if (cta.closest(`[${MARK_PAYWALL}]`)) props.in_paywall = true;
    report("cta_click", props);
  };

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    const run = () => { queued = false; scan(); };
    if (typeof win.requestAnimationFrame === "function") win.requestAnimationFrame(run);
    else setTimeout(run, 32);
  };

  try {
    document.addEventListener("click", onClick, true);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body ?? document.documentElement, { childList: true, subtree: true, attributes: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule, { once: true });
    else schedule();
  } catch { /* the page keeps working */ }

  const delegate = {
    refresh: schedule,
    seen: (node: Element) => seen.has(`${cardProps(node).moment}|${cardProps(node).offer_id}`),
    ref: "",
  };
  win.__shipsiteFunnel = delegate;
  return delegate;
}
