/**
 * What opens each topic page of the project wall (docs/project-wall.md, 「主题页的开头」): the
 * question people search with, a direct answer, and a few projects worth opening first, each with
 * one fact that can be checked.
 *
 * Written by hand from the members' own public posts. A fact is what the author wrote in that
 * post, on that day; `repo` shows the project's stars on GitHub instead, refreshed by the daily
 * build. A post that is no longer on the wall drops out of the page by itself.
 */
export interface WallPick {
  /** The community post it links to. */
  id: number;
  name: string;
  does: string;
  fact?: string;
  /** owner/name on GitHub. */
  repo?: string;
}

export interface WallTop {
  /** The first half of the page's heading, then the question it answers. */
  heading: string;
  ask: string;
  title: string;
  /** {n}: how many picks are shown. {total}: every record on the topic. */
  lede: string;
  picks: WallPick[];
}

/** Stars and last push as read on STARS_READ, used until the daily build has newer ones. */
export const STARS_READ = "2026-12-27";
export const STARS: Record<string, { n: number; d: string }> = {
  "yorgai/ORG2": { n: 2483, d: "2026-11-03" },
  "tddworks/baguette": { n: 2393, d: "2026-12-27" },
  "ReflexioAI/claude-smart": { n: 807, d: "2026-12-24" },
  "buluslan/gpt-image2-ecommerce": { n: 481, d: "2026-09-17" },
  "ReflexioAI/reflexio": { n: 417, d: "2026-12-23" },
  "tddworks/asc-cli": { n: 411, d: "2026-12-16" },
  "aqua5230/usage": { n: 406, d: "2026-12-27" },
  "ywEdAi/teachable-figures": { n: 360, d: "2026-11-03" },
};

export const WALL_TOPS: Record<string, WallTop> = {
  "open-source": {
    heading: "AI开源项目",
    ask: "哪些真的有人用？",
    title: "AI开源项目推荐：成员自己做的，按GitHub星数看哪些真有人用",
    lede: "下面{n}个都是超线性学院成员自己做的，在GitHub上都过了300颗星。点进去能看到作者为什么做、怎么做的。再往下是全部{total}篇开源记录。",
    picks: [
      {
        id: 33854295,
        name: "ORG2",
        does: "在一个窗口里管多个写代码的agent。用你自己的订阅或API，不用登录",
        repo: "yorgai/ORG2",
      },
      {
        id: 38866467,
        name: "Baguette",
        does: "不开Xcode界面，就能操控iOS模拟器、真iPhone和Android模拟器",
        repo: "tddworks/baguette",
      },
      {
        id: 32290360,
        name: "claude-smart",
        does: "你纠正过Claude Code的地方，它记成偏好和技能，下次照做",
        repo: "ReflexioAI/claude-smart",
      },
      {
        id: 32125846,
        name: "GPT-Image-2电商素材Skill",
        does: "做商品图和广告图，带39种场景模板",
        repo: "buluslan/gpt-image2-ecommerce",
      },
      {
        id: 31636867,
        name: "Reflexio",
        does: "让你的agent从真实使用里学习，自己改进",
        repo: "ReflexioAI/reflexio",
      },
      {
        id: 30088445,
        name: "asc CLI",
        does: "让agent在终端里更新、提交App，不用点App Store Connect",
        repo: "tddworks/asc-cli",
      },
      {
        id: 37132454,
        name: "usage",
        does: "Claude Code、Codex的额度还剩多少，常驻在菜单栏",
        repo: "aqua5230/usage",
      },
      {
        id: 37961795,
        name: "Teachable Figures",
        does: "让agent做能旋转、能拆开、能改参数的2D、3D互动课件",
        repo: "ywEdAi/teachable-figures",
      },
    ],
  },
  side: {
    heading: "AI副业项目",
    ask: "做到什么程度了？",
    title: "AI副业项目：成员真做出来的，有用户数，也有收入",
    lede: "有人10天来了12.7万用户，有人三个月收入53美元。下面{n}个都是超线性学院成员当副业做的，做起来的和还没做起来的都在。再往下是全部{total}篇副业记录。",
    picks: [
      {
        id: 36090603,
        name: "Happy Toy Scout",
        does: "一位爸爸为女儿找玩具，做成了大家一起报点的玩具地图",
        fact: "10天12.7万用户",
      },
      {
        id: 39331641,
        name: "《外婆的花店》",
        does: "一个人带着AI做的小游戏，发在小红书上",
        fact: "一周超1.5万玩家",
      },
      {
        id: 39304125,
        name: "英文Substack",
        does: "上班、带两个娃，写用AI做东西的英文博客，靠付费订阅赚到几万美元",
        fact: "两年近1万订阅",
      },
      {
        id: 38090134,
        name: "Supastack",
        does: "折腾两年、做了十几个项目，收到第一笔软件收入",
        fact: "第一笔254美元",
      },
      {
        id: 38029521,
        name: "Relay Voice",
        does: "买断制的录音转文字App，差点放弃时来了三个陌生买家",
        fact: "三个月收入53美元",
      },
      {
        id: 37705378,
        name: "LingoWonders",
        does: "给女儿做的语言学习App，作者自己也拿它学日语",
        fact: "200个用户，还没人付费",
      },
      {
        id: 38015598,
        name: "佳明表盘Matterhorn 24",
        does: "把一天画成登顶马特洪峰，从开发、上架到收款、发码都跑通了",
        fact: "已上架Connect IQ",
      },
    ],
  },
  paid: {
    heading: "有人付费的AI产品",
    ask: "钱是怎么收到的？",
    title: "AI产品怎么收到第一笔钱：成员的付费项目和真实数字",
    lede: "小到每月0.99美元的App，大到一单30,000美元的企业项目，下面{n}个都有人付了钱，作者在帖子里写了怎么定价、客户从哪来。再往下是全部{total}篇，付费情况由作者自己标记。",
    picks: [
      {
        id: 32197184,
        name: "诊所后台AI",
        does: "一个人全职创业一个多月，替诊所做账单等后台工作，签了5家客户",
        fact: "年签约额约9.7万美元",
      },
      {
        id: 37540730,
        name: "企业流程自动化",
        does: "第一个付费项目：用Power Automate和Excel帮一家中小企业改流程，做了约10周",
        fact: "一单30,000美元",
      },
      {
        id: 37702821,
        name: "PutFinder",
        does: "给期权卖方筛合约的工具，9月中旬开始收费",
        fact: "一个多月累计超5,000美元",
      },
      {
        id: 32394710,
        name: "Combine Voice Memos +",
        does: "把多段语音备忘录合成一段，1.99美元买断",
        fact: "80天付费下载过100",
      },
      {
        id: 31125194,
        name: "实时转写App",
        does: "每月0.99美元，先求有人用，不求赚钱",
        fact: "一周十多个付费用户",
      },
      {
        id: 38166346,
        name: "《光标教》",
        does: "用Claude Code从零做的游戏，日常移动鼠标就能玩",
        fact: "3周做到Steam开卖",
      },
      {
        id: 35769520,
        name: "《试试江湖》",
        does: "写了十年代码的人做的付费iOS游戏，开始学怎么找用户",
        fact: "每天都有人付费下载",
      },
    ],
  },
  learning: {
    heading: "AI学习工具",
    ask: "成员拿它学什么？",
    title: "AI学习和教育工具：成员为自己和孩子做的，学雅思、外语、下棋",
    lede: "雅思、荷兰语、国际象棋、AI认证考试。下面{n}个工具，大多是作者自己要学，或者孩子要学，才动手做的。再往下是全部{total}篇学习与教育记录。",
    picks: [
      {
        id: 37693168,
        name: "研究生课程学习系统",
        does: "把课程资料全放进去，随时能问，还能抽出关键概念",
        fact: "两个月整理998份资料",
      },
      {
        id: 36732603,
        name: "Inline",
        does: "看英文网页时双击生词，用简单英文解释。前一版阅读器59人试用，只留下1人",
        fact: "7人试用，6人天天用",
      },
      {
        id: 27864442,
        name: "儿童识字助手",
        does: "孩子对着它说话，AI翻识字卡片，推倒重做了三次",
        fact: "回应从40秒到接近实时",
      },
      {
        id: 38218679,
        name: "ExplainMyBlunder",
        does: "用大白话讲清楚一步棋为什么走错了，免费",
        fact: "开源，迭代3天过了孩子这关",
      },
      {
        id: 33855750,
        name: "雅思备考Skill",
        does: "把两个半月的备考经验做成Skill，听说读写都有",
        fact: "开源",
      },
      {
        id: 29233335,
        name: "HearLoop",
        does: "在荷兰政府部门上班，开会听不懂，给自己做的荷兰语听力工具",
        fact: "开源",
      },
      {
        id: 34433639,
        name: "Claude架构师认证刷题课",
        does: "备考Claude Certified Architect – Foundations",
        fact: "考试120分钟、60道题",
      },
    ],
  },
  english: {
    heading: "用AI学英语",
    ask: "成员自己做了哪些工具？",
    title: "用AI学英语、学外语：成员自己做的背词、读原著、备考工具",
    lede: "背词、读原著、备考雅思都有人做。下面{n}个，都是超线性学院成员自己做的。再往下是全部{total}篇语言学习记录。",
    picks: [
      {
        id: 36732603,
        name: "Inline",
        does: "看英文网页时双击生词，用简单英文解释。前一版阅读器59人试用，只留下1人",
        fact: "7人试用，6人天天用",
      },
      {
        id: 38031376,
        name: "WordHooks",
        does: "看网页时存下生词和原句，之后拿来复习",
        fact: "作者自己学了2,593个词",
      },
      {
        id: 37523048,
        name: "Senseward｜渐悟",
        does: "读英文书、听有声书，查过的词编成新故事再复习",
        fact: "Mac和iPad版已上架",
      },
      {
        id: 38462667,
        name: "OpenLangKit",
        does: "做语言学习App用的资源库，有英、日、中三种语言的知识图谱",
        fact: "56种练习方式，开源",
      },
      {
        id: 34497041,
        name: "LingoLumi",
        does: "给成年人学英语的App",
        fact: "上线第一天60多人注册",
      },
      {
        id: 33855750,
        name: "雅思备考Skill",
        does: "把两个半月的备考经验做成Skill，听说读写都有",
        fact: "开源",
      },
    ],
  },
  jobs: {
    heading: "用AI找工作",
    ask: "成员做了哪些工具？",
    title: "用AI找工作：自动投简历、改简历、模拟面试，成员自己做的工具",
    lede: "有人写了自动投递，投113份收到11个面试；有人四周面了60多场，拿到创业公司offer。下面{n}个工具和经历，都是超线性学院成员自己写的。再往下是全部{total}篇求职记录。",
    picks: [
      {
        id: 37065121,
        name: "Ashore Jobs",
        does: "自动投简历的流程，作者说命中率比自己投还高",
        fact: "投113份，11个面试",
      },
      {
        id: 38167664,
        name: "一个月面试60多场",
        does: "fastaijobs的作者自己下场找工作，写下北美科技求职怎么走",
        fact: "投约1,000家，拿到offer",
      },
      {
        id: 32883568,
        name: "fastaijobs",
        does: "只收刚融资、正在招人的AI创业公司，每天更新",
        fact: "1,500多家公司",
      },
      {
        id: 39146843,
        name: "求职工作台",
        does: "产品经理给自己做的面试准备工具，不注册也能看示例",
        fact: "一个月6家AI公司面试，开源",
      },
      {
        id: 35702917,
        name: "CandidCV",
        does: "把自己找工作的过程做成改简历的工具",
        fact: "6天，90次提交",
      },
      {
        id: 33432045,
        name: "JobFitPack",
        does: "给它一份职位描述，出简历修改方案和语音模拟面试",
        fact: "可以在线用",
      },
      {
        id: 37244744,
        name: "面试准备Skill",
        does: "去找这个岗位的人写过的真实经历，再安排练习和问答",
        fact: "开源",
      },
    ],
  },
  kids: {
    heading: "用AI给孩子和家人做东西",
    ask: "都做了什么？",
    title: "用AI给孩子和家人做的东西：电子纸手机、讲故事App、88关的游戏",
    lede: "给三岁孩子的电子纸“手机”，给外婆的助听App，还有九岁孩子自己做的88关游戏。下面{n}个，都是超线性学院成员为家里人做的，有两个是和孩子一起做的。再往下是全部{total}篇孩子与家庭的记录。",
    picks: [
      {
        id: 38841717,
        name: "Ninja's Quest",
        does: "九岁孩子用Claude做的游戏，发在itch.io上",
        fact: "88关、20个Boss",
      },
      {
        id: 36469519,
        name: "电子纸“手机”",
        does: "给三岁多的孩子看日期、认单词、定倒计时，不用联网",
        fact: "已有能独立用的实机",
      },
      {
        id: 29220490,
        name: "给外婆的助听App",
        does: "外婆听不清高的声音，App把说话的声调降低再放给外婆听",
        fact: "改到第26版，提交42次",
      },
      {
        id: 38015269,
        name: "亲声讲 Mama Tale",
        does: "传一段自己的声音，就能用自己的音色给孩子讲故事",
        fact: "已上架App Store",
      },
      {
        id: 32632167,
        name: "一一中文",
        does: "给五岁女儿学中文：存四个词，就编一个小故事",
        fact: "用了三个AI模型",
      },
      {
        id: 32883357,
        name: "Ethan Tales",
        does: "传一张孩子最喜欢的玩具照片，它就当上绘本主角",
        fact: "在找第一批用户",
      },
      {
        id: 33895839,
        name: "国际象棋AI",
        does: "九岁孩子和爸爸一起写的，按一下给出最好的两个走法",
        fact: "算一步从30秒降到1秒内",
      },
    ],
  },
  productivity: {
    heading: "AI效率工具",
    ask: "成员做了哪些？",
    title: "AI效率工具：成员自己做的语音输入法、待办、自习室和计算器",
    lede: "手腕疼就做语音输入，被自动续费扣了688元就做订阅日历。下面{n}个，都是超线性学院成员从自己的麻烦里做出来的。再往下是全部{total}篇效率工具记录。",
    picks: [
      {
        id: 35020295,
        name: "soink",
        does: "macOS语音输入法，文字实时进光标，还能用说话来修改和发送",
        fact: "做了一年",
      },
      {
        id: 32991994,
        name: "TextDrop",
        does: "跟AI说话用的语音输入工具，解压就能用",
        fact: "免费开源",
      },
      {
        id: 29087566,
        name: "SubCal",
        does: "哪天会扣哪笔订阅费，在日历上一眼看到",
        fact: "已上架App Store",
      },
      {
        id: 31878018,
        name: "Synco自习室",
        does: "像素风的线上自习室，组队一起放下手机",
        fact: "微信小程序，免费",
      },
      {
        id: 38161474,
        name: "XuSeak To-Do",
        does: "先存想法，再把「改天」排成具体哪天",
        fact: "已上架App Store，免费",
      },
      {
        id: 29941204,
        name: "HKFRS 16租赁计算器",
        does: "会计自己做的，按准则算租约，不用每张从头录",
        fact: "Excel一次导入20份",
      },
      {
        id: 33658128,
        name: "n8n工作流Skill",
        does: "先帮你把目标说清楚，再让agent自动搭n8n工作流",
        fact: "开源",
      },
    ],
  },
  content: {
    heading: "用AI做视频和自媒体",
    ask: "一条要花多少时间和钱？",
    title: "用AI做视频、做自媒体：一条花多少时间、多少钱，有多少播放",
    lede: "一分钟的讲解视频，生成约2分钟，API费用约0.47美元；三期访谈用Claude剪下来，大概30个小时。下面{n}个，都是超线性学院成员自己跑过的。再往下是全部{total}篇内容创作记录。",
    picks: [
      {
        id: 37134423,
        name: "papergit2video",
        does: "把论文和GitHub项目变成讲解视频，按观众水平调内容，开源",
        fact: "一分钟视频约0.47美元",
      },
      {
        id: 39036488,
        name: "AI视频全自动流程",
        does: "给一个对标视频，脚本、画面、剪辑自动跑完，作者也说精品没法自动做",
        fact: "一条算力约10元",
      },
      {
        id: 39569256,
        name: "用Claude剪访谈",
        does: "三期视频播客，全程没打开剪映，写了哪里卡住、哪里改过主意",
        fact: "三期约30小时",
      },
      {
        id: 39296641,
        name: "《Ethan在湾区看生意》",
        does: "两周发5条露脸口播，第一条只有14个播放",
        fact: "第5条一天过2万播放",
      },
      {
        id: 38789086,
        name: "海外众筹短视频",
        does: "新手用AI连着做，发在视频号和小红书",
        fact: "5条共1.6万多播放",
      },
      {
        id: 32127745,
        name: "刷书",
        does: "把读不完的书做成一条条短内容，像刷视频一样刷",
        fact: "已上架App Store",
      },
      {
        id: 35810019,
        name: "哔哩喵 Bili-Mux",
        does: "把B站视频和封面存到本地的Chrome插件",
        fact: "免费开源",
      },
    ],
  },
  money: {
    heading: "AI投资理财工具",
    ask: "成员做了哪些？",
    title: "AI投资理财工具：成员自己做的期权、看房、复盘和选卡工具",
    lede: "筛期权合约、看美国房产、复盘自己的交易、付款前选信用卡。下面{n}个都是超线性学院成员自己做的，这里只介绍工具，不是投资建议。再往下是全部{total}篇投资与理财记录。",
    picks: [
      {
        id: 37724886,
        name: "包租公",
        does: "给期权卖方用的账本和合约打分，每只股票从第一笔记到今天",
        fact: "600多位用户",
      },
      {
        id: 34676066,
        name: "PutFinder",
        does: "每天公开十个筛选结果，并存下快照，方便以后核对",
        fact: "上线三周约160人注册",
      },
      {
        id: 31722858,
        name: "美国房产分析",
        does: "丢进一个地址，两分钟内出一份分析报告",
        fact: "内测送2份报告",
      },
      {
        id: 34237841,
        name: "Fomo-kernel",
        does: "给它券商导出的交易记录，照出你反复犯的毛病",
        fact: "开源",
      },
      {
        id: 38790225,
        name: "DecisionDue",
        does: "把一条股票帖子拆开：押的是什么，到期回来看说中没有",
        fact: "内测免费",
      },
      {
        id: 33396608,
        name: "PayCue",
        does: "付款前告诉你钱包里哪张信用卡最划算，不要银行账号",
        fact: "手机浏览器就能用",
      },
      {
        id: 29203993,
        name: "治疗次数记账本",
        does: "给当护士的家人做的，病人还剩几次一点就清楚",
        fact: "作者第一个跑起来的应用",
      },
    ],
  },
  health: {
    heading: "AI健康和生活小工具",
    ask: "成员做了哪些？",
    title: "AI健身、冥想、饮食小工具：成员自己做的健康和生活App",
    lede: "两个朋友互相监督健身，不练就不让刷手机，咖啡喝多了会提醒。下面{n}个都是超线性学院成员自己做的。再往下是全部{total}篇健康与生活记录。",
    picks: [
      {
        id: 38887699,
        name: "SweatDuo",
        does: "练完给朋友发张照片，两个人互相盯着练",
        fact: "已上架",
      },
      {
        id: 32410076,
        name: "Prana",
        does: "把瑜伽课上老师带的呼吸练习搬到手机里",
        fact: "已上架App Store",
      },
      {
        id: 34602259,
        name: "Shakewin",
        does: "记得你每节课老毛病的网球教练，看得出哪个在好转、哪个又犯了",
        fact: "测试版已上线",
      },
      {
        id: 37821350,
        name: "FitAnyway",
        does: "不做完训练，就打不开你锁上的那几个App",
        fact: "上架前征集试用",
      },
      {
        id: 27312740,
        name: "CoffeeWatch",
        does: "随手记喝了什么，在手机和Apple Watch上看体内咖啡因曲线",
        fact: "内测招募",
      },
      {
        id: 37989161,
        name: "Gentle Ripple",
        does: "作者长期打坐，拿着手机跟Claude讲需求做出来的冥想App",
        fact: "网页打开就能用",
      },
      {
        id: 34230500,
        name: "给妈妈的健身小网站",
        does: "按家里已有的器材排当天计划，附用法和跟练视频",
        fact: "开源",
      },
      {
        id: 23739985,
        name: "FoodieLens",
        does: "拍一张菜单，翻成自己熟悉的语言，标出过敏信息",
        fact: "网页打开就能用",
      },
    ],
  },
  games: {
    heading: "AI做的游戏",
    ask: "要做多久？",
    title: "AI做的游戏：做一款要多久，上线以后有多少人玩",
    lede: "快的一个多小时，慢的四周改了64个版本。下面{n}个都是超线性学院成员用AI做的，好几位是第一次做游戏。再往下是全部{total}篇游戏记录。",
    picks: [
      {
        id: 39331641,
        name: "《外婆的花店》",
        does: "一个人带着AI做的小游戏，发在小红书上",
        fact: "一周超1.5万玩家",
      },
      {
        id: 38166346,
        name: "《光标教》",
        does: "日常移动鼠标就能玩的游戏，约1.4万行代码",
        fact: "3周做到Steam开卖",
      },
      {
        id: 39302131,
        name: "末日避难所iOS游戏",
        does: "睡前写想法，agent夜里在Mac mini上接着做",
        fact: "4周64个版本",
      },
      {
        id: 38841717,
        name: "Ninja's Quest",
        does: "九岁孩子用Claude做的，发在itch.io上",
        fact: "88关、20个Boss",
      },
      {
        id: 35061714,
        name: "《合成空涡龙》",
        does: "第一次做游戏，10张地图，手机、网页、电脑都能玩",
        fact: "一周，87次提交",
      },
      {
        id: 37623273,
        name: "《Borrow A Move 借步偷生》",
        does: "玩法也是AI想的，作者挑了第一个点子",
        fact: "一天，上架App Store",
      },
      {
        id: 28212198,
        name: "GradQuest",
        does: "博士生存模拟：发3篇论文、毕业，士气不能归零",
        fact: "约3天，网页可玩",
      },
      {
        id: 36256532,
        name: "《湾畔·深圳欢乐港湾》",
        does: "不懂3D的程序员做的，能走能逛的海边",
        fact: "一个多小时",
      },
    ],
  },
  agents: {
    heading: "AI Agent和Skill",
    ask: "成员做的哪些有人用？",
    title: "AI Agent、Skill和开发工具推荐：成员自己做的，星数可查",
    lede: "管多个agent、替它们记事、看额度、省token。下面{n}个都是超线性学院成员自己做的，能查到GitHub星数的都标了。再往下是全部{total}篇Agent和开发工具记录。",
    picks: [
      {
        id: 33854295,
        name: "ORG2",
        does: "在一个窗口里管多个写代码的agent。用你自己的订阅或API，不用登录",
        repo: "yorgai/ORG2",
      },
      {
        id: 32290360,
        name: "claude-smart",
        does: "你纠正过Claude Code的地方，它记成偏好和技能，下次照做",
        repo: "ReflexioAI/claude-smart",
      },
      {
        id: 30088445,
        name: "asc CLI",
        does: "让agent在终端里更新、提交App，不用点App Store Connect",
        repo: "tddworks/asc-cli",
      },
      {
        id: 37132454,
        name: "usage",
        does: "Claude Code、Codex的额度还剩多少，常驻在菜单栏",
        repo: "aqua5230/usage",
      },
      {
        id: 32049246,
        name: "AgentKey",
        does: "一个key，让agent查到X、Reddit、B站、小红书等平台",
        fact: "接了28个以上服务",
      },
      {
        id: 37009431,
        name: "Co-memo",
        does: "Claude Code、Codex和OpenCode共用一份项目记忆",
        fact: "开源",
      },
      {
        id: 36205987,
        name: "gdrive-cart",
        does: "你在Google Drive里挑文件，agent直接拿到转好的文本",
        fact: "开源，MIT协议",
      },
      {
        id: 34032735,
        name: "headroom-zh",
        does: "先压缩长上下文再交给模型，专门照顾中文项目",
        fact: "开源",
      },
    ],
  },
  data: {
    heading: "用AI做数据和调研",
    ask: "成员做出了什么？",
    title: "用AI做数据分析和调研：成员做的看板、数据库和研究工具",
    lede: "4天、约25美元，把X上10万条帖子做成一个看板：谁支持、谁反对、凭什么。下面{n}个都是超线性学院成员自己做的。再往下是全部{total}篇数据与研究记录。",
    picks: [
      {
        id: 38505767,
        name: "Jensen Sentiment",
        does: "黄仁勋辞职，X上谁支持、谁反对，各自凭什么",
        fact: "4天、约25美元",
      },
      {
        id: 36764194,
        name: "PSID数据库整理",
        does: "准备博士课题，把美国追踪了几十年的家庭调查理成能查的网页",
        fact: "跨57年、三代人",
      },
      {
        id: 31147089,
        name: "IdeaGo",
        does: "输入一个产品点子，去六个地方查有没有人做过，出一份带出处的报告",
        fact: "开源",
      },
      {
        id: 27772338,
        name: "fastaijobs",
        does: "高速增长的AI创业公司数据库，聊收钱之后的变化",
        fact: "做了5个月",
      },
      {
        id: 37961795,
        name: "Teachable Figures",
        does: "让agent做能旋转、能拆开、能改参数的2D、3D互动课件",
        repo: "ywEdAi/teachable-figures",
      },
      {
        id: 35401493,
        name: "coSlash",
        does: "在本地看每个写代码的agent在做什么、花了多少钱",
        fact: "开源",
      },
    ],
  },
  hardware: {
    heading: "AI硬件项目",
    ask: "一个人能做出什么？",
    title: "AI硬件项目：一个人用AI做的电子纸、桌面机器人和眼镜应用",
    lede: "厨房里的菜谱屏，25分钟就做出来了。下面{n}个都是超线性学院成员用AI做的，点进去能看到用了什么硬件、怎么做的。再往下是全部{total}篇硬件记录。",
    picks: [
      {
        id: 37608156,
        name: "厨房菜谱屏",
        does: "把一块墨水屏改成菜谱阅读器，做饭不用再摸手机",
        fact: "25分钟",
      },
      {
        id: 36469519,
        name: "电子纸“手机”",
        does: "给三岁多的孩子看日期、认单词、定倒计时，不用联网",
        fact: "已有能独立用的实机",
      },
      {
        id: 37586794,
        name: "桌面机器人",
        does: "能用3D打印做出来的小机器人，会歪头、转头，后来加了摄像头",
        fact: "头部六个自由度",
      },
      {
        id: 31388261,
        name: "AI眼镜人生记录",
        does: "Meta眼镜隔几分钟拍一张，AI整理成一天的时间轴",
        fact: "一上午57张照片",
      },
      {
        id: 38445784,
        name: "古筝琴谱提词器",
        does: "把琴谱投到Rokid眼镜上，抬头低头就能翻页",
        fact: "真机上跑通，开源",
      },
      {
        id: 38015598,
        name: "佳明表盘Matterhorn 24",
        does: "把一天画成登顶马特洪峰，从开发、上架到收款、发码都跑通了",
        fact: "已上架Connect IQ",
      },
    ],
  },
  apps: {
    heading: "用AI做手机App",
    ask: "上架以后怎么样了？",
    title: "用AI做手机App：上架以后有多少人下载、多少人付钱",
    lede: "有人80天卖出100多份，有人做了大半年决定停掉。下面{n}个都是超线性学院成员自己做的，数字是作者发帖时写的。再往下是全部{total}篇手机App记录。",
    picks: [
      {
        id: 32394710,
        name: "Combine Voice Memos +",
        does: "把多段语音备忘录合成一段，用户来自17个国家和地区",
        fact: "80天付费下载过100",
      },
      {
        id: 32786269,
        name: "NoQueue Charge",
        does: "电动车充电要排多久的队，一个Reddit帖子带来最早的用户",
        fact: "200多人注册",
      },
      {
        id: 31125194,
        name: "实时转写App",
        does: "每月0.99美元，先求有人用，不求赚钱",
        fact: "一周十多个付费用户",
      },
      {
        id: 39302131,
        name: "末日避难所iOS游戏",
        does: "睡前写想法，agent夜里在Mac mini上接着做",
        fact: "4周100个测试版",
      },
      {
        id: 38598329,
        name: "Digital Sunset",
        does: "到点锁App，把心里挂着的事先记下来，好放下手机睡觉",
        fact: "已上架，第一次提交被拒",
      },
      {
        id: 37523048,
        name: "Senseward｜渐悟",
        does: "读英文书、听有声书，查过的词编成新故事再复习",
        fact: "Mac和iPad版已上架",
      },
      {
        id: 38042091,
        name: "Unleash",
        does: "想让狗一出门就自动记录，最后停掉了，写下为什么",
        fact: "9月14日暂停",
      },
    ],
  },
  extensions: {
    heading: "AI做的浏览器插件",
    ask: "哪些现在能装？",
    title: "AI做的浏览器插件：成员自己做的，Chrome商店里能装",
    lede: "下面{n}个都是超线性学院成员用AI做的，作者在帖子里都给了Chrome商店的地址。再往下是全部{total}篇浏览器插件记录。",
    picks: [
      {
        id: 38031376,
        name: "WordHooks",
        does: "看网页时存下生词和原句，之后拿来复习",
        fact: "作者自己学了2,593个词",
      },
      {
        id: 35810019,
        name: "哔哩喵 Bili-Mux",
        does: "把B站视频和封面存到本地",
        fact: "免费开源",
      },
      {
        id: 29699073,
        name: "AI Chat Timeline",
        does: "给ChatGPT、Gemini的长对话加目录，点一下跳回那一段",
        fact: "可以搜索、归档文件",
      },
      {
        id: 31597183,
        name: "MindMarks",
        does: "在ChatGPT页面里标记、整理聊过的结论",
        fact: "和朋友一起做的",
      },
      {
        id: 30718336,
        name: "OpusPad",
        does: "在Chrome里直接改本地的Markdown，给看agent写的文档用",
        fact: "只读本地，不上传",
      },
      {
        id: 26562006,
        name: "LLM Prompt Pro",
        does: "一键优化提示词，用的是Anthropic公开的方法",
        fact: "一个周末做完",
      },
      {
        id: 19062879,
        name: "Standup & Break Reminder",
        does: "坐久了提醒你起来，因为工作时根本不看手机",
        fact: "从想法到提交2天",
      },
      {
        id: 36914010,
        name: "回到目标",
        does: "在娱乐网站停太久就提醒你，把你的目标或手头的代码放到眼前",
        fact: "三种提醒，自己设",
      },
    ],
  },
  retros: {
    heading: "AI项目复盘",
    ask: "做出来之后发生了什么？",
    title: "AI项目复盘：做出来之后发生了什么，成员自己写的",
    lede: "有人两周做完，才发现不会找用户；有人三周上了Steam，一天就被盗版。下面{n}篇都是超线性学院成员写自己的项目，数字也是自己给的。再往下是全部{total}篇复盘。",
    picks: [
      {
        id: 33396410,
        name: "GlowDiary",
        does: "没有开发经验，两周做出美业预约系统，才发现不会触达用户",
        fact: "两周，加返工4–5天",
      },
      {
        id: 38166346,
        name: "《光标教》",
        does: "用Claude Code做的Steam游戏，上线一天就被打包盗版",
        fact: "3周上线",
      },
      {
        id: 39302131,
        name: "末日避难所iOS游戏",
        does: "一组agent夜里接着做，写的是怎么守住产品方向",
        fact: "1,739次提交",
      },
      {
        id: 35020295,
        name: "soink",
        does: "别人三天做一个语音输入法，为什么这个要一年",
        fact: "做了一年",
      },
      {
        id: 35830912,
        name: "给老外讲《牛来》的网站",
        does: "追热点做的英文站，来的人并没有照作者想的那样用",
        fact: "299个用户，0次关键操作",
      },
      {
        id: 32084385,
        name: "OPSOC",
        does: "一个人做的安全运营平台，跑在公司真实环境里，商业化还没想清",
        fact: "30天查了200多条告警",
      },
      {
        id: 39189841,
        name: "Attune",
        does: "非技术创始人写，AI写的产品离真正上线还差什么",
        fact: "每次改动过200多个测试",
      },
    ],
  },
};
