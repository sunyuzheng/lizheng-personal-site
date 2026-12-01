import { scrollToSection } from "@/lib/scroll";
import { Fragment, type ReactNode } from "react";
import type { Inline } from "./content";

export const EXTERNAL = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

/** Headings are authored as explicit lines; breaks stay where the design put them. */
export function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={line}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}

/**
 * Chinese titles break anywhere by default, which can split a word across
 * lines. Phrases keeps each phrase together: it breaks after Chinese
 * punctuation or at an explicit "|" in the copy. A phrase longer than the line
 * still wraps inside itself, so this never causes overflow. Punctuation that
 * opens the text stays outside the phrases, so it keeps to whatever precedes
 * it (an emphasis or a link) and never starts a line.
 */
export function Phrases({ text }: { text: string }) {
  const lead = text.match(/^[，：；、？！。]+/)?.[0] ?? "";
  const parts = text
    .slice(lead.length)
    .split("|")
    .flatMap(
      part => part.match(/[^，：；、？！。]+[，：；、？！。]*/g) ?? [part]
    );
  if (parts.length < 2) return <>{text.split("|").join("")}</>;
  return (
    <>
      {lead}
      {parts.map((part, index) => (
        <span key={index} className="phrase">
          {part}
        </span>
      ))}
    </>
  );
}

/**
 * A line of facts joined by middle dots: each fact keeps its dot, so a line never starts with one
 * and a fact (an ISBN, a title) is not split across two lines while it fits on one.
 */
export function Dotted({ text }: { text: string }) {
  const parts = text.split(" · ");
  return (
    <>
      {parts.map((part, index) => (
        <span key={index} className="phrase">
          {part}
          {index < parts.length - 1 ? " ·\u00a0" : ""}
        </span>
      ))}
    </>
  );
}

/** Inline copy; with `phrases`, its plain text keeps phrases together as Phrases does. */
export function RichText({
  value,
  phrases = false,
}: {
  value: readonly Inline[];
  phrases?: boolean;
}) {
  return (
    <>
      {value.map((part, index) => {
        if (typeof part === "string") {
          return (
            <Fragment key={index}>
              {phrases ? <Phrases text={part} /> : part}
            </Fragment>
          );
        }
        if ("strong" in part) return <b key={index}>{part.strong}</b>;
        return (
          <a key={index} href={part.href} {...EXTERNAL}>
            {part.link}
          </a>
        );
      })}
    </>
  );
}

/** An in-page link that scrolls smoothly and still works without JavaScript. */
export function SectionLink({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={event => {
        event.preventDefault();
        scrollToSection(to);
      }}
    >
      {children}
    </a>
  );
}

export function Arrow() {
  return <i aria-hidden="true">→</i>;
}

/**
 * A sentence of the story under the hero, in its lines: each line keeps its phrases whole
 * (Phrases) and starts on a line of its own.
 */
export function StoryLines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map(line => (
        <span key={line} className="l">
          <Phrases text={line} />
        </span>
      ))}
    </>
  );
}
