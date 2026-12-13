"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteEvents } from "../SiteEvents";

type NavEntry = { label?: string; navLabel?: string; title?: string; href?: string; path?: string; external?: boolean };
type FooterGroup = { title?: string; label?: string; links?: NavEntry[] };

function labelOf(entry: NavEntry): string {
  return entry.label || entry.navLabel || entry.title || "";
}

function hrefOf(entry: NavEntry): string {
  const href = entry.href || entry.path || "/";
  return href.startsWith("/") || /^[a-z]+:/i.test(href) ? href : `/${href}`;
}

function currentPath(route: Route): string {
  const path = route.path || "/";
  return path.endsWith("/") || path === "/" ? path : `${path}/`;
}

export function SiteHeader({ route, config }: { route: Route; config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const nav = ((config.nav ?? []) as NavEntry[]).filter((entry) => labelOf(entry) && hrefOf(entry));
  const pathname = usePathname();
  const now = currentPath({ ...route, path: pathname || route.path || "/" });

  return (
    <header className="ss-header">
      <div className="ss-header-inner">
        <Link href="/" className="ss-brand" aria-label={t.brandHomeLabel}>
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} alt="" width={28} height={28} />
          ) : (
          <span className="ss-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26" role="presentation" focusable="false">
              <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 4.5 C22 10, 22 22, 16 27.5 C10 22, 10 10, 16 4.5 Z" fill="currentColor" opacity="0.9" />
              <path d="M4.5 16 H27.5" stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
            </svg>
          </span>
          )}
          <span className="ss-brand-name">Omegaverse测试</span>
        </Link>

        <nav className="ss-nav" aria-label={t.navLabel}>
          {nav.map((entry) => {
            const href = hrefOf(entry);
            const active = href === now;
            return (
              <Link key={href} href={href} className="ss-nav-link" aria-current={active ? "page" : undefined}>
                {labelOf(entry)}
              </Link>
            );
          })}
        </nav>

        <Link href="/#abo-quiz" className="ss-header-cta">
          {t.quizLabel}
        </Link>

        <details className="ss-menu">
          <summary className="ss-menu-toggle" aria-label={t.menuOpen}>
            <span className="ss-menu-words">
              <span>{t.menuLabel}</span>
            </span>
            <span className="ss-menu-icon" aria-hidden="true">
              <span />
              <span />
            </span>
          </summary>
          <nav className="ss-menu-panel" aria-label={t.navLabel}>
            {nav.map((entry) => {
              const href = hrefOf(entry);
              return (
                <Link key={href} href={href} className="ss-menu-link" aria-current={href === now ? "page" : undefined}>
                  {labelOf(entry)}
                </Link>
              );
            })}
            <Link href="/#abo-quiz" className="ss-menu-link ss-menu-link-accent">
              {t.quizLabel}
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const groups = ((config.footerGroups ?? []) as FooterGroup[]).filter((group) => (group.links ?? []).length);
  const note = config.footerNote ?? "";

  return (
    <footer className="ss-footer">
      <SiteEvents />
      <div className="ss-footer-inner">
        <div className="ss-footer-brand">
          <span className="ss-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="24" height="24" role="presentation" focusable="false">
              <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M16 4.5 C22 10, 22 22, 16 27.5 C10 22, 10 10, 16 4.5 Z" fill="currentColor" opacity="0.9" />
            </svg>
          </span>
          <p className="ss-footer-note">{note}</p>
        </div>
        <div className="ss-footer-groups" role="navigation" aria-label={t.footerNavLabel}>
          {groups.map((group, index) => (
            <div className="ss-footer-group" key={`${group.title ?? group.label ?? "group"}-${index}`}>
              <p className="ss-footer-title">{group.title ?? group.label}</p>
              <ul>
                {(group.links ?? []).map((entry) => (
                  <li key={hrefOf(entry)}>
                    <Link href={hrefOf(entry)}>{labelOf(entry)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
