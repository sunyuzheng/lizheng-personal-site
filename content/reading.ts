import { chapters, type Topic } from "../shared/reading.ts";

// Guides are editorial selections. Never manufacture an author quotation, rehost a
// transcript, or turn a participant's report into a claim made by the Academy.
type Source = [href: string, label: string];
interface Guide {
  intro: string;
  sections: { title: string; text: string; sources: Source[] }[];
  try: string;
  next: Topic;
}
const project = (slug: string) => "/wall/p/" + slug;
const post = (slug: string) => "https://www.superlinear.academy/c/share-your-projects/" + slug;
const lecture = (key: keyof typeof chapters, n: number) => chapters[key] + "#slide-" + n;
export const guides: Record<Topic, Guide> = {
  "ai-side-income": {
    intro: "第5天那笔1.99美元，证明有陌生人愿意掏钱。到第80天，付费下载过百，作者才看清大多数买家从哪里来。至于靠它能不能养活自己，光看这两个数字还算不出来。",
    sections: [
      { title: "第5天，谁会花钱合并录音？",
        text: "Robin Niu习惯用手机录语音日记，一天分几次录，想把几段合起来。他花了约20小时做出Combine Voice Memos +。上架以前，他知道自己用得上。上架第5天，有个陌生人付了1.99美元。立正在讲AI副业时，看重的是这笔钱带来的新信息。原来真有人会特地去商店买一个只解决这件事的工具。",
        sources: [[project("20-ios-app-5-1-99"), "Robin Niu · 第一次上架"], [lecture("sale",18), "立正的讲稿 · 第一笔钱的价值"]]},
      { title: "第80天，接下来的买家从哪来？",
        text: "Robin第二次来写时，付费下载已经过百，用户来自17个国家和地区。立正在讲稿里还列了获客渠道，七成以上来自App Store搜索。知道用户会主动搜这类工具，下一步才有理由花时间研究他们会搜哪些词。",
        sources: [[project("1-100-ios-app-80-100"),"Robin Niu · 80天后"], [post("1-100-ios-app-80-100"),"看作者的渠道复盘"]]},
      { title: "另一个项目，为什么要看收费日期？",
        text: "Jeffery在7月分享自用的PutFinder，9月中旬才开始收费。到10月23日，他报告Stripe累计交易额超过5,000美元，特意说明这笔钱跨了一个多月。要判断每月有多少收入能延续，还得看下一期有多少人续费。",
        sources: [[project("putfinder"),"Jeffery · 自用工具"],[project("putfinder-5k-marketing"),"三个月后"],[post("putfinder-5k-marketing"),"核对作者的收款口径"]]},
      { title: "有些副业，每多接一单就要多忙一回",
        text: "同一款软件可以卖很多份，餐馆每晚都得有人在场。把这两种生意放在一起看，收入之外还要算一笔自己的时间。Newton谈了开餐馆要投多少钱、忙到什么程度。小露则从主业与副业之间的取舍谈起。",
        sources: [["/guests/newton","立正对谈Newton"],["/guests/xiao-lu","立正对谈小露"],["/wall/t/side","更多副业记录"],["/wall/t/paid","成员标记为已有付费的项目"]]},
    ],
    try: "把最近一笔订单写下来。买家怎么找到你，你做了多少额外的事？如果再来十单，哪一步会先忙不过来？",
    next: "first-product",
  },
  "coding-agents": {
    intro: "一个Agent写完方案，另一个等着拆任务。两个窗口都没报错，工作却停了几个小时。开到十几个窗口以后，光是记住该轮到谁，就成了一份工作。",
    sections: [
      { title: "谁来把下一棒交出去？",
        text: "RoyceLee把Matt Pocock的开发流程搬到了Orca里。过去，需求问完、规格写完、任务拆完，每一步都得他记得去开下一步。后来他给每次运行留了一份记录。下午回来，能查出上一步有没有通过验收、哪一步还在等。",
        sources: [[project("matt-pocock-skill-orca"),"RoyceLee · 十几个窗口之后"],[post("matt-pocock-skill-orca"),"看原帖中的流程和限制"]]},
      { title: "验收条件写齐了，方向就对了吗？",
        text: "他能让程序检查每张任务单有没有验收条件。至于做出来该交给谁、范围有没有划错，程序光靠查缺项判断不了。遇到方案分叉、花钱或者不可逆的操作，他让流程停下来问人。这套做法还在试验，作者也列出了他没有测过的情况。",
        sources: [["https://github.com/whutlichao/orchestra-auto","RoyceLee的开源实现"],["/wall/t/agents","成员做的Agent与开发工具"]]},
      { title: "回到访谈，听听工具设计者怎么分工",
        text: "立正和Orca联合创始人梁津晶的对谈里，有两个问题值得连着听。先听一个工具如何接手多个编程任务，再听这些任务同时需要人时，注意力该怎么分配。立正也投资了Orca。",
        sources: [["/guests/jinjing-liang","梁津晶的访谈和章节"],["https://www.youtube.com/watch?v=LZlbXApG60E&t=480s","08:00 · 人的注意力怎么分配"],["https://www.youtube.com/watch?v=LZlbXApG60E&t=1277s","21:17 · 怎样不用逐个盯"],["/about","立正的投资说明"]]},
    ],
    try: "下次一个任务停住，先看它在等什么。等你复制上一份结果，可以交给程序。等你决定哪一种结果值得做，就把两个选项和代价一起送到你面前。",
    next: "learning-with-ai",
  },
  "personal-website": {
    intro: "立正的主页写过一句“20,000+名免费社区成员”。后来他把这句话做成了一座城。一个不认识他的人，终于能自己点开几扇窗，看看这些人正在做什么。",
    sections: [
      { title: "2025年，先把散在各处的东西放在一起",
        text: "事情起于一份讲副业的课件。做到第12页，立正发现自己需要一个地方，让别人看全他能提供什么。几个月后，他已经试过Lovable、Carrd和Manus，又用Codex CLI解决了卡在部署上的小问题。",
        sources: [[project("https-lizheng-ai"),"2025年5月 · 主页的起因"],[project("coding-ai"),"2025年10月 · 三次迭代"]]},
      { title: "2026年10月，把一次自我介绍改成一次体验",
        text: "潜在学员、企业负责人和采访者第一次打开同一张主页，想核实的事各不相同。想看社区，就去城里逛。想知道立正怎么想，可以带一道自己的问题来问，再沿着回答去看他当时写了什么。页面本身就让访客试到了两件作品。",
        sources: [[project("personal-homepage-with-opus-5-5"),"立正 · 重做个人主页的取舍"],[post("personal-homepage-with-opus-5-5"),"读当时的完整复盘"],["/","看现在的主页"]]},
      { title: "12月，地图上第一眼应该看见谁？",
        text: "全城亮起来，能看出这里有没有来往。把视线收回到两个人身上，才看得见他们从什么时候开始讨论同一个问题。两张图用的是同一份数据，回答的却是访客先后会问的两个问题。",
        sources: [[project("community-city"),"10月 · 每人一盏灯"],[project("city-data-visualization"),"12月 · 从全城到两个人"],["https://city.lizheng.ai/","打开社区地图"]]},
    ],
    try: "找一个从没见过你的人，请他打开主页，挑一句最想核实的话。别帮他解释，看看他能不能在页面上找到证据。",
    next: "fake-work",
  },
  "fake-work": {
    intro: "同一份周报，可能让老板取消一个注定赔钱的项目，也可能只是让老板知道你这周没闲着。判断它值不值得写，要往后再看一步。",
    sections: [
      { title: "为什么做市场的人特别容易碰上这件事？",
        text: "立正讲过自己在小公司做市场的经历。一场活动这周就能办完，增长要几个月才看得出来，甚至很难分清是哪场活动带来的。到了周五，先能写进周报的东西，也最容易被当成绩效。",
        sources: [[lecture("work",9),"立正 · 动作为什么会代替结果"],["https://www.superlinear.academy/c/ai-resources/fake-work","原文 · 如何识别与消灭fake work"]]},
      { title: "把周报里的动词往后追",
        text: "拿上周最忙的一件事，问三次“然后呢”。报告交了，老板看了，然后呢？如果他据此调了预算，就继续看这笔钱后来用在了哪里。如果每次都停在“让大家知道我做过”，就值得重想这份报告该交什么。",
        sources: [[lecture("work",12),"讲稿第12页 · 周报的例子"],[lecture("work",14),"练了八年，练熟的是什么？"]]},
      { title: "当AI把做报告的时间压到几分钟",
        text: "报告写得更快，组织也可以要求更多报告。杜磊和立正讨论了AI重做工作流程会消灭哪些假工作。杨天楠那期往前追了一步，问的是为什么大家都知道在表演，还得继续演。",
        sources: [["/guests/du-lei","2025年 · 杜磊"],["/guests/yang-tiannan","2026年 · 杨天楠"],["/wall/t/retros","去看成员做完项目后怎么复盘"]]},
    ],
    try: "打开上一份周报，把“完成了什么”那一栏盖住。剩下的内容里，能看出谁据此改变了哪个决定吗？",
    next: "learning-with-ai",
  },
  "learning-with-ai": {
    intro: "把最抓人的一句话剪到视频开头，观众就愿意往下看吗？立正用Codex连剪五条口播，到了第四条，偏偏是这句话出了问题。",
    sections: [
      { title: "先分清谁做对了",
        text: "立正在哥伦比亚大学的演讲里，给了三个检验学习的条件。把帮助撤掉，过一段时间，换一道题。刚跟着教程做完的时候，很难分清是哪一步自己已经会了，哪一步还得靠人提醒。",
        sources: [[lecture("learning",3),"立正 · 怎样算学会"],[lecture("learning",8),"练习时做得好，后来怎样？"]]},
      { title: "第四条视频，开头少了什么？",
        text: "第四条里，那句话原本是接着前文说的。把它挪到最前面，观众听到了结论，却不知道立正在回答什么。第五条的观众又换了，成了经过华人超市门口的人。他得让路人明白超线性学院是做什么的，为什么值得停一下。",
        sources: [[project("ai-5"),"立正 · 五条口播的复盘"],["https://www.youtube.com/shorts/DVZFkhCTSX8","第四条 · 改开头"],["https://www.youtube.com/shorts/VUv0j3QadnM","第五条 · 超市广告"]]},
      { title: "换成声音，你能听出差别吗？",
        text: "立正去乌素的播客做客，录完才发现选错了麦克风。修复记录里留了半分钟对照。先听录音，再看工具名。人声清楚了多少、哪里听着别扭，这两个判断决定了你愿不愿意把它发出去。",
        sources: [[project("podcast-audio-rescue"),"录音修复记录"],[post("podcast-audio-rescue"),"听修复前后对照"],["/guests/wusu","立正与乌素的对谈"],["/wall/t/learning","学习与教育项目"]]},
    ],
    try: "隔一周找一段新素材，先自己决定开头放哪句话，把理由写下来，再让AI剪。两版不一样的地方，最值得回头看。",
    next: "coding-agents",
  },
  "first-product": {
    intro: "问问立正上线第四天，网站停了20分钟。数据库每天的请求从三千次涨到了近十八万次。最费资源的那个功能，和读者来这儿提问、查出处有多大关系？",
    sections: [
      { title: "同样是超了额度，第一次要改的是读法",
        text: "服务能用256MB内存，问答程序一度要用约260MB。资料本来就在文件里，每次都要全部装进去吗？换了读法以后，内存降到103MB。把改动前后的1,556次检索结果逐一对照，一字不差。",
        sources: [[lecture("tradeoff",13),"讲稿第13页 · 这次怎么验收"],["https://github.com/sunyuzheng/lizheng-open-context","Open Context公开资料库"]]},
      { title: "第二次，干脆删掉“没看过”",
        text: "首页曾经给每个人列出他没看过的问答。为了让这张列表因人而异，数据库请求迅速涨到一天17.8万次。删掉它，读者仍然能提问、看回答、查出处。这一次，立正拿掉了整项需求。",
        sources: [[lecture("tradeoff",14),"讲稿第14页 · 上线第四天"],[project("ask-lizheng-not-just-a-wrapper"),"立正 · 做问问立正的复盘"],[lecture("learning",11),"从演示一次到每天可用"],["/ask","现在的公开问答"]]},
      { title: "另一个产品，用户想少做一次选择",
        text: "社区成员goodXie做了英语学习工具LingoLumi。有用户注册后把首页从头看到尾，还是不知道从哪儿开始。作者后来做了一个对照实验。新用户注册时已经选过最想练什么，一部分人进来就被带着做完那件事，另一部分人仍看原来的入口。作者也在后续记录里重新核对了不同渠道的留存。",
        sources: [[project("superlinear-app-lingolumi-41"),"8月 · 第一批反馈"],[project("lingolumi-1000"),"10月 · 作者回来交作业"],[post("lingolumi-1000"),"看作者修正了哪个判断"],["/guests/jinjing-liang","梁津晶访谈 · 47:40，用户的意见该听谁的？"],["/wall/t/retros","更多项目复盘"]]},
    ],
    try: "关掉一个你认为少不了的功能，请第一次来的人做完最重要的那件事。记下他在哪一步停住，再决定要不要把功能放回来。",
    next: "ai-side-income",
  },
};
