/** Words on city.lizheng.ai. Chinese is the default; English lives at /en. */

export type Lang = "zh" | "en";

const fmt = (value: number) => value.toLocaleString("en-US");
const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export interface Copy {
  htmlLang: string;
  title: string;
  description: string;
  brand: string;
  look: string;
  wall: string;
  swap: string;
  pausePairs: string;
  resumePairs: string;
  overview: string;
  back: string;
  pair: string;
  heading: string;
  lede: string;
  /**
   * After the members and connections numbers under the timeline. Every like,
   * comment and reply is a connection, so there are more than lines.
   */
  stats: { members: string; links: string };
  ties: [string, string, string];
  /** The legend's last line: what a building is. */
  building: string;
  hint: string;
  /** Over the water, while the skyline is wider than the screen and has not been dragged. */
  dragHint: string;
  /** How many of the people someone is in touch with are past an edge of the screen. */
  beyond: (count: number) => string;
  zoom: { label: string; in: string; out: string; all: string };
  /** Names for the time slider and the legend, for screen readers. */
  timeline: string;
  legend: string;
  sheet: { collapse: string; expand: string };
  month: (year: number, month: number) => string;
  play: string;
  pause: string;
  replay: string;
  find: {
    label: string;
    placeholder: string;
    empty: (query: string) => string;
  };
  /** Inside the search box: meet someone at random (shorter in English). */
  random: string;
  randomLabel: string;
  join: string;
  /** What counts as a connection (left out on a phone). */
  noteSource: string;
  home: string;
  date: (iso: string) => string;
  close: string;
  joined: (year: number, month: number) => string;
  connected: (count: number) => string;
  alone: string;
  closest: string;
  /** Labels under a person's figures, for the number shown. */
  figures: {
    posts: (count: number) => string;
    comments: (count: number) => string;
    connections: (count: number) => string;
  };
  pairDetail: (comments: number, likes: number) => string;
  since: (year: number, month: number) => string;
  more: (count: number) => string;
  profile: string;
  share: string;
  copied: string;
  staff: string;
  noName: string;
  canvasLabel: (members: number, links: number) => string;
  loading: string;
  failed: string;
}

const zh: Copy = {
  htmlLang: "zh-CN",
  title: "我们在建一座城｜超线性学院社区地图",
  description:
    "超线性学院的每一位成员是一扇窗，每个月是一栋楼；谁给谁留过言、点过赞，两扇窗之间就亮起一道光。看看这座城是怎么一个月一个月盖起来的。",
  brand: "超线性学院",
  look: "找人",
  wall: "项目墙",
  swap: "换一组",
  pausePairs: "暂停自动换组",
  resumePairs: "继续自动换组",
  overview: "全城",
  back: "返回全城　×",
  pair: "看连线",
  heading: "我们在建一座城",
  lede: "一个月一栋楼，一位成员一扇窗。\n有人留言、点赞，两扇窗之间就亮起一道光。",
  stats: { members: "人", links: "次互动" },
  ties: ["点赞之交", "聊过几句", "常来常往"],
  building: "一栋楼，是同一个月加入的人",
  hint: "点一扇窗，看TA和谁连着",
  dragHint: "左右拖动，双指放大",
  beyond: count => `还有${fmt(count)}位`,
  zoom: { label: "缩放", in: "放大", out: "缩小", all: "全城" },
  timeline: "时间",
  legend: "图例",
  sheet: { collapse: "收起", expand: "展开" },
  month: (year, month) => `${year}年${month}月`,
  play: "播放",
  pause: "暂停",
  replay: "重播建城",
  find: {
    label: "按名字找一位成员",
    placeholder: "找一个人",
    empty: query => `没有找到“${query}”`,
  },
  random: "随机遇见一位",
  randomLabel: "随机遇见一位成员",
  join: "免费加入超线性学院",
  noteSource: "连接来自帖子里的评论和点赞，不含私信。",
  home: "立正的主页",
  date: iso => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${y}年${m}月${d}日`;
  },
  close: "关闭",
  joined: (year, month) => `${year}年${month}月加入`,
  connected: count => `和${fmt(count)}人有来往`,
  alone: "这扇窗还没有亮起连线。",
  closest: "来往最多的人",
  figures: {
    posts: () => "帖子",
    comments: () => "评论",
    connections: () => "人有来往",
  },
  pairDetail: (comments, likes) =>
    [
      comments ? `评论${fmt(comments)}次` : "",
      likes ? `点赞${fmt(likes)}次` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  since: (year, month) => `${year}年${month}月起`,
  more: count => `还有${fmt(count)}人`,
  profile: "打开TA的主页",
  share: "复制链接",
  copied: "链接已复制",
  staff: "团队",
  noName: "一位成员",
  canvasLabel: (members, links) =>
    `超线性学院的天际线：${fmt(members)}位成员，每人一扇窗，按加入的月份排成一栋栋楼；天上的线是他们之间的${fmt(links)}次留言和点赞。`,
  loading: "城里的灯正在亮起",
  failed: "数据没有加载出来，刷新一下试试。",
};

const en: Copy = {
  htmlLang: "en",
  title: "We're building a city · Superlinear Academy community map",
  description:
    "Every member of Superlinear Academy is a window, and every month a building. When one comments on or likes another's post, a line of light joins their windows. Watch the city go up, month by month.",
  brand: "Superlinear Academy",
  look: "Find",
  wall: "Projects",
  swap: "Next",
  pausePairs: "Pause automatic pair rotation",
  resumePairs: "Resume automatic pair rotation",
  overview: "City",
  back: "Back to city　×",
  pair: "Pair",
  heading: "We're building a city",
  lede: "One building per month. One window per member.\nA comment or a like lights a path between two windows.",
  stats: {
    members: "members",
    links: "interactions",
  },
  ties: ["Likes", "Conversations", "Regulars"],
  building: "A building is everyone who joined in one month",
  hint: "Click a window to see who they're connected to",
  dragHint: "Drag sideways, pinch to zoom",
  beyond: count => `${fmt(count)} more`,
  zoom: { label: "Zoom", in: "Zoom in", out: "Zoom out", all: "Whole city" },
  timeline: "Time",
  legend: "Legend",
  sheet: { collapse: "Collapse", expand: "Expand" },
  month: (year, month) => `${MONTHS_EN[month - 1]} ${year}`,
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  find: {
    label: "Find a member by name",
    placeholder: "Find someone",
    empty: query => `No one called “${query}”`,
  },
  random: "At random",
  randomLabel: "Meet someone at random",
  join: "Join the Academy free",
  noteSource:
    "Lines come from comments and likes on posts, never private messages. ",
  home: "Yuzheng's homepage",
  date: iso => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${MONTHS_EN[m - 1]} ${d}, ${y}`;
  },
  close: "Close",
  joined: (year, month) => `Joined ${MONTHS_EN[month - 1]} ${year}`,
  connected: count =>
    `Connected with ${fmt(count)} ${count === 1 ? "person" : "people"}`,
  alone: "No connections yet",
  closest: "Most in touch with",
  figures: {
    posts: count => (count === 1 ? "post" : "posts"),
    comments: count => (count === 1 ? "comment" : "comments"),
    connections: count => (count === 1 ? "person in touch" : "people in touch"),
  },
  pairDetail: (comments, likes) =>
    [
      comments
        ? `${fmt(comments)} ${comments === 1 ? "comment" : "comments"}`
        : "",
      likes ? `${fmt(likes)} ${likes === 1 ? "like" : "likes"}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  since: (year, month) => `since ${MONTHS_EN[month - 1]} ${year}`,
  more: count => `${fmt(count)} more`,
  profile: "Open their profile",
  share: "Copy link",
  copied: "Link copied",
  staff: "Team",
  noName: "A member",
  canvasLabel: (members, links) =>
    `The skyline of Superlinear Academy: ${fmt(members)} members, a window each, in a building for each month they joined; the lines in the sky are the ${fmt(links)} comments and likes between them.`,
  loading: "The city's lights are coming on",
  failed: "The data didn't load. Try refreshing.",
};

export const COPY: Record<Lang, Copy> = { zh, en };

export const formatNumber = fmt;
