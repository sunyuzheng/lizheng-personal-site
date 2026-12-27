import { chapters, type Topic } from "../shared/reading.ts";

// Guides are editorial selections. Never manufacture an author quotation, rehost a
// transcript, or turn a participant's report into a claim made by the Academy.
type Source = [href: string, label: string];
interface Guide {
  intro: string;
  sections: { title: string; text: string; exercise?: [prompt: string, response: string]; sources: Source[] }[];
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
      { title: "100个AI在干活，人还要做多少决定？",
        text: "8月，Orca联合创始人梁津晶讲了怎么让Agent每小时检查发版进度。12月，她打开自己的屏幕，光一个机器人就有134件事等她拿主意。她让设计机器人每次给三四种方案，其中一个必须是现在的样子。立正在8月访谈后投资了Orca。",
        sources: [["/guests/jinjing-liang","梁津晶的两场对谈"],["/guests/jinjing-liang#note-review","改一个按钮，为什么要留下原样？"],["https://www.youtube.com/watch?v=LZlbXApG60E&t=480s","08:00 · 人的注意力怎么分配"],["https://www.youtube.com/watch?v=LZlbXApG60E&t=1277s","21:17 · 怎样不用逐个盯"],["/about","立正的投资说明"]]},
      { title: "多加一个提醒按钮，谁会被打断？",
        text: "假设你的编程工具刚做完通知功能。设计稿上看，一个任务结束，右上角亮一个点，很清楚。现在让十个任务在一分钟里先后结束，其中只有一个在等你决定是否发布。你能马上找到它吗？先听Cursor的Ryo Lu讲静态设计稿里看不到什么，再听Trae的石扬讲怎样砍需求。",
        exercise: ["试完再看，哪些通知可以删掉？", "给同事两次机会，第一次让他看所有完成提醒，第二次只显示需要他决定的事项。看他多久能找到要发布的任务，再问他担心错过了什么。要是他担心找不回已经跑完的工作，可以保留历史记录，关掉弹窗。"],
        sources: [["/guests/ryo-lu#video-BnL5qaBzmR0-at-1155s","Ryo Lu · 从Figma到可操作的原型"],["/guests/shi-yang#video-UTDLS_T2Ra4-at-276s","石扬 · 需求取舍"],["/guests/jinjing-liang#guest-feature","梁津晶 · 400多个工作区怎么管"]]},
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
        sources: [[project("superlinear-app-lingolumi-41"),"8月 · 第一批反馈"],[project("lingolumi-1000"),"10月 · 作者回来交作业"],[post("lingolumi-1000"),"看作者修正了哪个判断"],["/guests/jinjing-liang#video-LZlbXApG60E-at-2860s","梁津晶访谈 · 47:40，用户的意见该听谁的？"],["/guests/jinjing-liang#note-founder","从Lovecast到Orca，哪些经验还能用？"],["/wall/t/retros","更多项目复盘"]]},
    ],
    try: "关掉一个你认为少不了的功能，请第一次来的人做完最重要的那件事。记下他在哪一步停住，再决定要不要把功能放回来。",
    next: "ai-side-income",
  },
  "data-science-interview": {
    intro: "DoorDash打算让商家自费做限时折扣。怎么知道商家有没有兴趣？先用英语说出你会问面试官的第一句话，再听刘若曦和立正的模拟面试。",
    sections: [
      { title: "去查商家的历史价格，能答这道题吗？",
        text: "刘若曦想看看商家过去有没有自己降过价。假如你手里有一张表，每一行写着店名、商品、日期和价格。一碗面从15美元降到12美元，能证明这家店愿意给顾客做一次今晚到期的促销吗？",
        exercise: ["说完你的判断，再听两个人怎么复盘", "价格表看得出便宜了3美元。顾客看到的是12美元，还是划掉的15美元、新价和一个倒计时？表里没写。还有一个更早该问的问题。团队还在决定要不要开发，还是功能已经做好，准备推给更多商家？刘若曦起初想的是前者，立正问的是后者。"],
        sources: [["/guests/liu-ruoxi#video-CD3V4Z5hCgM-at-272s","04:32 · DoorDash英文原题"],["/guests/liu-ruoxi#video-CD3V4Z5hCgM-at-581s","09:41 · 历史价格能看出什么"],["/guests/liu-ruoxi#video-CD3V4Z5hCgM-at-2597s","43:17 · 两个人听成了两道题"]]},
      { title: "100家店里有20家用了，采用率是多少？",
        text: "换一组练习数字。平台给100家店开了权限，其中40家打开过功能入口，20家发出了折扣，8家在下一周又发了一次。假如有人回答50%，你会追问他什么？",
        exercise: ["算完再对照三个分母", "20÷40是打开入口后发出折扣的比例。要决定给下一批商家开放权限，更想知道的是20÷100。至于第一次用过以后有多少家下周再用，分母换成了20家，8÷20是40%。这组数字没有告诉你打折有没有让商家多赚钱。"],
        sources: [["/guests/liu-ruoxi#video-CD3V4Z5hCgM-at-2384s","39:44 · 立正谈采用和复用"],["/guests/liu-ruoxi#video-CD3V4Z5hCgM-at-3542s","59:02 · 商家和顾客分别得到什么"]]},
      { title: "换你来打分，漏问这一句要扣几分？",
        text: "一位候选人立刻列出了十个指标。另一位先确认功能在哪儿出现，最后只给了两个指标。你愿意招谁？邹昕和立正讨论过一个麻烦的地方。题目来自面试官熟悉的业务，怎么分清候选人缺的是公司内部的信息，还是解决问题的能力？",
        exercise: ["给两人补充同一条信息，再打一次分", "告诉两人，这周商家在后台能看到的只有一个报名按钮，功能还不能用。谁会撤回刚才的指标？谁能说清楚点击报名和实际发出折扣的差别？把你亲眼看到的调整写下来，再和另一位面试官交换评分理由。"],
        sources: [["/guests/zou-xin#video-UgbJOPtHfwg-at-821s","13:41 · 套框架为什么会漏掉重点"],["/guests/zou-xin#video-UgbJOPtHfwg-at-1881s","31:21 · 评分标准怎样校准"]]},
      { title: "把模拟题换成简历上的真项目",
        text: "挑出你自己写过的一个增长数字。试着解释当时有谁要做决定、看了这个数字以后改变了什么。再问自己，如果当初换个分母，他还会做同样的决定吗？",
        sources: [["/guests/davin-dong#video-DW24krQCXM4-at-1220s","董有超 · 从面试官的角度复盘项目"]]},
    ],
    try: "找一个人给你出题。先用一句话复述你以为对方要做的决定，停下来，等他确认或纠正。把纠正前后的两个问题并排写下来。",
    next: "learning-with-ai",
  },
  "startup-funding": {
    intro: "董有超把准备第一轮融资，和他几年前讲过的求职面试放到了一起。两次坐到桌前，他都不希望对方刚问出口，自己才第一次想到这个问题。",
    sections: [
      { title: "第一场会，拿来练习是不是太贵了？",
        text: "产品还没上线，董有超就开始见投资人。他回忆，最初有些会约得太早，自己还没把产品的短期、中期、长期想透，讲着讲着就得停下来现想。后来他反复练习，还会看谁最早愿意相信他、把钱打过来。立正也投资了他的公司Cookiy AI。",
        sources: [["/guests/davin-dong#video-YFYKMbYpcvI-at-1205s","董有超 · 没有上线产品时怎么融资"],["/about","立正的投资说明"]]},
      { title: "技术这么强，为什么五分钟就被拒了？",
        text: "在另一场访谈里，周楠谈到，投资人未必比创始人懂技术细节，但追问几句，就能听出他有没有把关键假设想透。立正追问，凭什么相信一个投资人比初次创业的人更懂这事能不能成？",
        exercise: ["拿你融资材料的第一页试一次", "把“市场很大”换成第一位顾客的名字或岗位。这个人上次碰到同样的问题，找谁解决，花了多少？明天他就能试你的产品，哪一步还得别人点头？标出哪些答案来自客户实际做过的事，哪些还是你的推测。"],
        sources: [["/guests/zhou-nan#video-my_lMhlKLVk-at-1531s","周楠 · 投资人听完会追问什么"],["/guests/zhou-nan#video-ycof5TV2Z00-at-1846s","尽调Cerebras时要核实什么"]]},
      { title: "如果一个人就能赚钱，为什么还要融资？",
        text: "周楠举了AI Agent的例子。过去需要一个团队开发的产品，现在一个人也能做。多卖一份，可能也要多向模型厂商付一份推理费。算出自己做这门生意能挣钱之后，还有一个问题。多拿一笔钱，能不能把一件原来做不成的事做成？",
        exercise: ["假设明天就收到投资，你会先花在哪儿？", "试着写两份未来三个月的计划，一份按账户里的现金来，一份加上这轮融资。圈出第二份里独有的结果。若只是提早三个月，写下这三个月里什么机会会消失。"],
        sources: [["/guests/zhou-nan#video-my_lMhlKLVk-at-2680s","44:40 · 能赚钱的产品与VC回报"],["/guests/zhou-nan#video-my_lMhlKLVk-at-3641s","1:00:41 · 创业一定要拿VC的钱吗？"]]},
    ],
    try: "把第一页交给一个懂行的朋友，请他连问三个为什么。哪一句你只能靠猜，下次见投资人之前就先去核实哪一句。",
    next: "first-product",
  },
};
