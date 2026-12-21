import { relatedTopics } from "./reading.js";
import { guestLatestDate, type GuestProfile } from "./guest-data.js";

// Public speaker-checked excerpt files in the 2026-12-20 Open Context snapshot.
// Never use the guest's identity to resolve a turn in a conversation.
export const context = "https://github.com/sunyuzheng/lizheng-open-context/blob/64bbfd6eb63924b1d016a2e3ade22ea055dfec4a/";
type Passage = { file: string; count: number; when: string; text: string; member?: boolean };
export const readings: Record<string, Passage[]> = {
  "gelsang-zeren": [
    { file: "20230630-G1sQ5Yei2ug", count: 32, member: true, when: "30:09",
      text: "和格桑泽仁聊到意识，立正说，让他重新想起这个问题的，是当时刚用上的ChatGPT。在同一场对谈的14:03，他也谈了自己为什么愿意去一家新公司。" },
  ],
  "zhao-zhichen": [
    { file: "20241026-rZO-Z3b1Skk", count: 21, member: true, when: "07:22",
      text: "赵智沉谈到物理理论如何与自然吻合。立正想起了讲霍金的电影《万物理论》，试着从反方向去理解Transformer。" },
    { file: "20250121-zbm1bWihx5E", count: 9, member: true, when: "1:59:24",
      text: "谈到自由会不会是一种幻觉，立正分开说了两件事。他能接受有人这么想，但自己心里还没有认同。" },
  ],
  leon: [{ file: "20210728-CTcMvIZFQcw", count: 8, when: "06:59",
    text: "立正讲了一个数据科学家很熟悉的场景。带着一堆数据去提建议，大家都点头说你讲得对，然后就没有下文了。" }],
  "wang-lu": [{ file: "20260828-VSX1wxueZPU", count: 12, when: "10:33",
    text: "后人对一本书的理解越来越丰富，就会越来越接近作者的原意吗？立正拿曹雪芹打了个比方，追问王路，研究佛学时该怎么看待后人的发展。" }],
};

// A reading note updates the page, not the programme or the directory's episode order.
export function guestPageModified(guest: Pick<GuestProfile, "slug" | "episodes">) {
  const latest = guestLatestDate(guest);
  const hasNote = readings[guest.slug] || relatedTopics("/guests/" + guest.slug).length;
  return hasNote && latest < "2026-12-21" ? "2026-12-21" : latest;
}
