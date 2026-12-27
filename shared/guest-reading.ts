import { guestIndex } from "./library/guests.generated.js";
import { listen } from "./library/listen.js";
import { features, highlights } from "./guest-discovery.js";
import { relatedTopics } from "./reading.js";
import { transcriptLinks } from "./transcript-links.generated.js";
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
    text: "立正讲了一个数据科学家很熟悉的场景。带着一堆数据去提建议，大家都点头说你讲得对，然后就没有下文了。" },
    { file:"20210806-9LKJ8JdLtfI", count:7, when:"24:35", text:"有底气离开以后，人能接下风险更大却更值得的事，也更敢做自己看重、别人未必要求的事情。" },
    { file:"20230523-dlv97OHFnGY", count:8, when:"13:46", text:"立正反过来问，如果升职加薪这个目标本身就选错了，错过一次升职，还算不算原来担心的那种风险？" },
    { file:"20230610-AqQ6HQXFueE", count:4, when:"01:27", text:"从小拿成绩衡量自己，后来换成职级、收入和绩效。他已经觉得不对，但在这次谈话里，他也说自己还不知道什么是对的。" },
    { file:"20230615-u4DpfGx-9i0", count:3, when:"03:31", text:"被人问起为什么看上去能学那么多，立正谈的是时间从哪里来。把学习排在后面，能留给它的时间自然就少了。" },
    { file:"20231104-U_9bW1sEjKM", count:16, member:true, when:"24:53", text:"被问到第一桶金时，立正说，结论会随时间变。他也知道，只讲怎么找答案，急着听答案的人会很失望。" },
    { file:"20240421-tjOWeYOBePU", count:7, member:true, when:"53:27", text:"和Lulu、Leon聊教育时，他把考级、奖牌和孩子亲自经历的那段练习分开。练了很久，终于感到自己在进步，那段经验得由孩子自己得到。" },
    { file:"20240502-9qqHH975Eds", count:5, member:true, when:"04:23", text:"听到一个道理，觉得自己早就懂了，可能还有另一层心思。立正反省，连想通一件事都可能是为了觉得自己比别人强。" },
  ],
  "wang-lu": [{ file: "20260828-VSX1wxueZPU", count: 12, when: "10:33",
    text: "后人对一本书的理解越来越丰富，就会越来越接近作者的原意吗？立正拿曹雪芹打了个比方，追问王路，研究佛学时该怎么看待后人的发展。" }],
};

// A reading note updates the page, not the programme or the directory's episode order.
export function guestPageModified(guest: Pick<GuestProfile, "slug" | "episodes">) {
  const latest = guestLatestDate(guest);
  // 2026-12-27: these pages began to link to the whole conversation in words.
  const hasText = guest.episodes.some(episode => episode.videoId && transcriptLinks[episode.videoId]);
  if ((hasText || features[guest.slug] || highlights[guest.slug]) && latest < "2026-12-27") return "2026-12-27";
  const hasNote = listen[guest.slug] || guestIndex[guest.slug] || readings[guest.slug] || relatedTopics("/guests/" + guest.slug).length;
  return hasNote && latest < "2026-12-21" ? "2026-12-21" : latest;
}
