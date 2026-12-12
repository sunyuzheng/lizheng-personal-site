import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Minus, Plus, X } from "lucide-react";
import { FLP_AMAZON_URL, FLP_BOOK_URL } from "@shared/book-links";
import { ext } from "@/lib/outbound";
// Verbatim, static HTML from book-site/content/prologue.html (v13).
// Keep the rest of the sample on the book site so its PDF stays current.
import prologue from "./prologue.html?raw";

export type Plate = { src: string; alt: string; caption: string };

export default function ReadingRoom({
  zh,
  plate,
  onClose,
}: {
  zh: boolean;
  plate: Plate | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={plate ? plate.caption : "Feels Like Progress · The Prize"}
      className={plate ? "folio-modal folio-photo" : "folio-modal folio-reader"}
      onClose={e => {
        if (!e.currentTarget.open) onClose();
      }}
      onClick={e => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="folio-bar">
        <span lang={plate && zh ? "zh-CN" : "en"}>
          {plate
            ? zh
              ? "书与出版"
              : "Books & publishing"
            : "Feels Like Progress"}
        </span>
        {!plate && (
          <>
            <button
              disabled={size <= -1}
              onClick={() => setSize(size - 1)}
              aria-label={zh ? "缩小字号" : "Decrease text size"}
            >
              <Minus size={16} />
            </button>
            <button
              disabled={size >= 3}
              onClick={() => setSize(size + 1)}
              aria-label={zh ? "放大字号" : "Increase text size"}
            >
              <Plus size={16} />
            </button>
          </>
        )}
        <button
          onClick={() => ref.current?.close()}
          aria-label={zh ? "关闭" : "Close"}
        >
          <X size={20} />
        </button>
      </div>
      {plate ? (
        <figure>
          <img src={plate.src} alt={plate.alt} />
          <figcaption>{plate.caption}</figcaption>
        </figure>
      ) : (
        <div className="folio-scroll" tabIndex={0} lang="en">
          <article>
            <div className="folio-kicker">Prologue</div>
            <h2>The Prize</h2>
            <div
              className="folio-text"
              style={{ fontSize: 1.25 + size * 0.125 + "rem" }}
              dangerouslySetInnerHTML={{ __html: prologue }}
            />
            <div className="folio-actions">
              <a
                className="folio-main"
                {...ext(
                  FLP_BOOK_URL + "files/Feels-Like-Progress-free-sample.pdf"
                )}
              >
                Read Chapter 1 (PDF) <ArrowUpRight size={16} />
              </a>
              <a {...ext(FLP_AMAZON_URL)}>
                Amazon <ArrowUpRight size={16} />
              </a>
            </div>
          </article>
        </div>
      )}
    </dialog>
  );
}
