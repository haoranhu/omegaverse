import Link from "next/link";
import type { ReactNode } from "react";

// 冻结文案里的行内标记只有两种：[标签](地址) 与 **加粗**。
// 每个页面都通过这一处渲染，页面里不再直接打印裸字符串。

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;

function isInternal(href: string): boolean {
  return href.startsWith("/");
}

export function renderCopy(text: string | null | undefined): ReactNode {
  if (!text) return null;
  if (!/\]\(|\*\*/.test(text)) return text;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] !== undefined && match[2] !== undefined) {
      const label = match[1];
      const href = match[2];
      const external = !isInternal(href);
      if (external) {
        nodes.push(
          <a key={`a${match.index}`} href={href} rel="noopener noreferrer" target="_blank">
            {label}
          </a>,
        );
      } else {
        nodes.push(
          <Link key={`a${match.index}`} href={href}>
            {label}
          </Link>,
        );
      }
    } else if (match[3] !== undefined) {
      nodes.push(<strong key={`b${match.index}`}>{match[3]}</strong>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

// 一段文案按空行断成段落，段内的标记照旧渲染。
export function CopyBlocks({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <>
      {blocks.map((block, index) => (
        <p key={index} className={className}>
          {renderCopy(block)}
        </p>
      ))}
    </>
  );
}
