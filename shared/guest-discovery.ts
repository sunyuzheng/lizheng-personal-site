import { interviews } from "./guest-interviews";
import type { GuestProfile } from "./guest-data";

// Display decisions only. The names themselves must also be present on the
// corresponding public entity. Never infer a name from a URL or unmask a guest.
const professional: Record<string, string> = {
  "davin-dong": "Davin YC Dong",
  "tian-yuandong": "Yuandong Tian",
  "reynold-xin": "辛湜",
  "liu-jiake": "Jiake Liu",
  "yu-zhou": "Zhou Yu",
  "changxi-zheng": "Changxi Zheng",
  "chun-xia": "Chun Xia",
  "yangqing-jia": "Yangqing Jia",
  "jared-diamond": "Jared Diamond",
  "mengying-li": "Mengying Li",
};

// Checked against the published Chinese names. These are spellings, not
// assertions about the name a person uses professionally.
const romanized = new Set([
  "guo-yu",
  "yang-ying",
  "fan-deng",
  "ke-xi",
  "zou-xin",
  "zhao-yong",
  "mu-tong",
  "liu-ruoxi",
  "jingjing",
  "li-sen",
  "xiong-li",
  "bian-lu",
  "yang-fan",
  "xiao-lu",
  "dongye-zhan",
  "sun-yu",
  "yu-yizhou",
  "chaomin-yu",
  "wang-ran",
  "zha-sheng",
  "luo-chaoyuan",
  "tu-wang",
  "zhang-guoqi",
  "jin-haifeng",
  "guanran-zhao",
  "chen-chang",
  "haolan-wang",
  "xu-hui",
  "guo-haoyu",
  "lu-wei",
  "chen-zhe",
  "he-dongyang",
  "chen-hao",
  "wu-jingchen",
  "ya-ge",
  "song-mingyang",
  "zhao-zhichen",
  "wang-yaxiong",
  "chen-zixin",
  "wang-lu",
  "haoyang-zhang",
  "qinqin",
]);

export function guestSpelling(guest: GuestProfile) {
  if (guest.entity_type !== "person") return;
  const name = professional[guest.slug];
  if (name && guest.aliases.includes(name)) return { name, pinyin: false };
  if (romanized.has(guest.slug) && guest.guest_en_name) {
    return { name: guest.guest_en_name, pinyin: true };
  }
}

export function alternateNames(guest: GuestProfile) {
  const names = [
    ...new Set(
      [guest.guest_en_name, guestSpelling(guest)?.name].filter(Boolean)
    ),
  ];
  return names.length
    ? { alternateName: names.length === 1 ? names[0] : names }
    : {};
}

// The question and matching source are rendered together. Do not add keywords
// to a profile on the strength of an employer or someone's job title alone.
export const highlights: Record<
  string,
  { question: string; video: string; seconds: number }
> = {
  "tian-yuandong": {
    question:
      "神经网络为什么会突然学会泛化？听田渊栋谈模型的顿悟（Grokking）。",
    video: "dymM40bVIhQ",
    seconds: 494,
  },
  "zhou-nan": {
    question:
      "周楠曾在高通创投（Qualcomm Ventures）工作。她在尽调Cerebras时，怎么判断芯片的工程风险？",
    video: "ycof5TV2Z00",
    seconds: 1846,
  },
  "jared-diamond": {
    question:
      "地理能解释一万年的历史，那地理决定论能解释一个人过的这几十年吗？",
    video: "432bDTinv3A",
    seconds: 4169,
  },
  "jove-zhong": {
    question:
      "前线部署工程师（FDE）要去客户现场交付AI产品。Cresta面试时怎么判断你能不能胜任？",
    video: "gsK1UTt0Qiw",
    seconds: 1920,
  },
  "ryo-lu": {
    question:
      "Cursor的设计师为什么要写代码？从Figma设计稿到能点的原型，哪些问题才会暴露出来？",
    video: "BnL5qaBzmR0",
    seconds: 1155,
  },
  "shi-yang": {
    question: "做AI编程工具，用户提了几百个需求，Trae的产品团队怎么取舍？",
    video: "UTDLS_T2Ra4",
    seconds: 276,
  },
  "zou-xin": {
    question:
      "资深数据科学家面试，出一道只有公司内部人才熟悉的业务题，公平吗？",
    video: "UgbJOPtHfwg",
    seconds: 1881,
  },
};

export const features: Record<
  string,
  { title: string; label: string; action: string }
> = {
  ...interviews,
  "davin-dong": {
    title: "AI先筛简历，项目经历怎么写？",
    label: "从写简历到筛简历 · 2022—2026",
    action: "看他怎么筛",
  },
  "jinjing-liang": {
    title: "一个人能同时管400个AI吗？",
    label: "Orca · 多Agent协作",
    action: "看工作区怎么运转",
  },
  "liu-ruoxi": {
    title: "DoorDash想让商家自费打折，怎么判断他们愿不愿意用？",
    label: "数据科学面试 · Product Sense",
    action: "试答这道题",
  },
};
