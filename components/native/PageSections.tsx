import type { ReactNode } from "react";
import { renderCopy } from "./CopyText";

// 内容小节的统一画法：每个页面按 content.<key>.sections 的数组顺序渲染，
// 不按 id 重排；每节只说一件事，items 做成并列清单，table 做成可横向滑动的表。

export type SectionItem = { title?: string; body?: string };
export type SectionTable = {
  caption?: string;
  columns?: string[];
  rows?: Array<{ cells?: string[]; lastCheckedAt?: string; observedAt?: string }>;
  lastCheckedAt?: string;
};
export type LooseSection = {
  id?: string;
  title?: string;
  body?: string;
  items?: SectionItem[];
  steps?: SectionItem[];
  table?: SectionTable;
  image?: { src?: string; alt?: string; width?: number; height?: number };
};

function prose(body?: string): ReactNode {
  if (!body) return null;
  return body
    .split(/\n{2,}|\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => <p key={`p-${index}`}>{renderCopy(paragraph)}</p>);
}

export function ContentSections({ sections, showImages = true }: { sections?: LooseSection[]; showImages?: boolean }) {
  return (
    <>
      {(sections ?? []).map((section, index) => {
        const id = section.id || `section-${index + 1}`;
        const headingId = `${id}-heading`;
        return (
          <section key={id} id={id} className="ss-section" aria-labelledby={headingId}>
            <div
              className={
                section.steps?.length && section.image?.src && showImages ? "ss-section-inner ss-section-split" : "ss-section-inner"
              }
            >
              {section.title ? (
                <h2 id={headingId} className="ss-section-title">
                  {renderCopy(section.title)}
                </h2>
              ) : null}
              <div className="ss-prose">{prose(section.body)}</div>
              {section.items?.length ? (
                <ul className="ss-items">
                  {section.items.map((item, itemIndex) => (
                    <li key={`${id}-item-${itemIndex}`} className="ss-item">
                      {item.title ? <h3 className="ss-item-title">{renderCopy(item.title)}</h3> : null}
                      {item.body ? <p>{renderCopy(item.body)}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {section.steps?.length ? (
                <ol className="ss-steps">
                  {section.steps.map((step, stepIndex) => (
                    <li key={`${id}-step-${stepIndex}`}>
                      {step.title ? <h3 className="ss-item-title">{renderCopy(step.title)}</h3> : null}
                      {step.body ? <p>{renderCopy(step.body)}</p> : null}
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.table?.columns?.length ? (
                <div className="ss-scroll ss-table-wrap">
                  <table className="ss-table">
                    {section.table.caption ? <caption>{renderCopy(section.table.caption)}</caption> : null}
                    <thead>
                      <tr>
                        {section.table.columns.map((column) => (
                          <th key={column} scope="col">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(section.table.rows ?? []).map((row, rowIndex) => (
                        <tr key={`${id}-row-${rowIndex}`}>
                          {(row.cells ?? []).map((cell, cellIndex) => (
                            <td key={`${id}-cell-${rowIndex}-${cellIndex}`} data-label={section.table?.columns?.[cellIndex] ?? ""}>
                              {renderCopy(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {showImages && section.image?.src ? (
                <figure className="ss-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={section.image.src} alt={section.image.alt ?? ""} width={section.image.width} height={section.image.height} loading="lazy" decoding="async" />
                  {section.image.alt ? <figcaption>{section.image.alt}</figcaption> : null}
                </figure>
              ) : null}
            </div>
          </section>
        );
      })}
    </>
  );
}

export function FaqList({ items }: { items?: Array<{ question?: string; answer?: string }> }) {
  if (!items?.length) return null;
  return (
    <div className="ss-faq">
      {items.map((entry, index) => (
        <details className="ss-faq-item" key={`${renderCopy(entry.question)}-${index}`}>
          <summary>
            <span>{renderCopy(entry.question)}</span>
            <span className="ss-faq-mark" aria-hidden="true" />
          </summary>
          <p>{renderCopy(entry.answer)}</p>
        </details>
      ))}
    </div>
  );
}
