// Titles and source coordinates are shared by the profile, directory search
// and prerender. Source times are the published chapters, not raw caption times.
import type { GuestProfile } from "./guest-data";

type Passage = {
  id: string;
  title: string;
  video: string;
  at: number;
  listen: string;
  paragraphs: string[];
  quote?: string;
};
export type Interview = {
  label: string;
  title: string;
  action: string;
  intro: string;
  profile: [string, string];
  note: string;
  description: string;
  passages: Passage[];
};

const tian = "dymM40bVIhQ";
const first = "GIv0I-34aaI";
const principal = "AcRLM5S-4Bw";
const marco = "KpQwWNkyEsQ";

export const interviews: Partial<Record<string, Interview>> = {
  "tian-yuandong": {
    label: "田渊栋谈AI顿悟 · Grokking",
    title: "训练题早就全做对了，为什么过了很久才会做新题？",
    intro:
      "只看训练成绩，你分不清模型在背答案，还是在找规律。田渊栋发现，在他研究的网络里，看上去还在背题的时候，模型内部已经开始变了。",
    action: "看两种解法",
    profile: ["田渊栋个人主页", "https://yuandong-tian.com/"],
    note: "2015年，田渊栋加入Facebook。他带过围棋AI项目ELF OpenGo，后来担任Meta FAIR研究总监。2025年10月这场对谈录在他离开Meta之际。此后，他参与创办了Recursive Superintelligence（RSI）。",
    description:
      "田渊栋（Yuandong Tian），前Meta FAIR研究总监、Recursive Superintelligence联合创始人。课代表立正追问AI的顿悟（Grokking）是怎么发生的。看记忆与泛化的区别，读他的论文，听他讲怎样和GPT-5一起做研究。",
    passages: [
      {
        id: "representation",
        title: "把推理写得更长，能换来理解吗？",
        video: tian,
        at: 494,
        listen: "听田渊栋讲表征",
        paragraphs: [
          "立正问，模型突然开窍，算不算推理能力变强了？田渊栋把问题往前推了一步。开始推理之前，你把这道题看成了什么？",
          "要证明一件事对所有正整数都成立，可以从1开始，一个数一个数地试。试到一百万，下一项还得接着试。换成数学归纳法，先证第一项，再证明对任意一项，只要它成立，下一项就一定成立。两步走完，无穷多个数都管到了。",
          "前一种办法把每个数看成一道新题，后一种抓住了相邻两项之间的关系。用什么方式表示问题，田渊栋称之为“表征”。同一个问题，换个表示法，推理反而可以短很多。",
        ],
      },
      {
        id: "grokking",
        title: "规律一直都在，为什么偏偏这时被发现？",
        video: tian,
        at: 1241,
        listen: "听两座山峰的比喻",
        paragraphs: [
          "模型早就能答对训练集里的题，换一批没见过的题却还在猜。继续训练了很久，新题的正确率才突然升高。这种迟来的泛化，叫Grokking。",
          "田渊栋拿两座山峰打比方。一座代表把见过的答案记下来，另一座代表学到一个能解新题的规律。例子太少，背下来就很划算。随着能互相印证的例子增多，原来不起眼的规律才可能占上风。两座山的相对高度只变了一点，训练最后走向哪一座山，却可能大不相同。",
          "立正追问，那条规律原来就藏在数据里吗？田渊栋说，“你要足够的数据让它显得与众不同。”",
          "那如果不给新例子，拿着同一批题继续练，怎么还会进步？田渊栋在论文里分析了一种两层神经网络。早期，输出层已经能靠记住训练样本把题做对。与此同时，反向传播的梯度把答案里的信息传回了隐藏层，里面的神经元才开始学出有用的特征。只盯着训练成绩，恰好看不到这段变化。",
        ],
      },
      {
        id: "loss",
        title: "模型偏爱简洁的解释，谁给它加的分？",
        video: tian,
        at: 1390,
        listen: "听立正追问损失函数",
        paragraphs: [
          "两种解释都能预测行星的位置，一种要在圆上再套许多小圆，另一种用一个椭圆就能描述轨道。人看到后者，会觉得漂亮。立正问，训练模型的时候，谁给这种漂亮加分？",
          "田渊栋的看法是，训练过程本身可能偏向更简洁的解释。损失函数（Loss Function）给出一个可优化的目标，研究者还得看它产生的梯度怎样一步步改变神经网络内部的表征。两个写法不同的目标，如果引导参数走的方向相近，最后学到的表示也可能很像。",
        ],
      },
      {
        id: "gpt-5",
        title: "GPT-5推错了，怎么还替他省了时间？",
        video: tian,
        at: 1925,
        listen: "听他复盘写论文的过程",
        paragraphs: [
          "立正注意到，谈了这么久GPT-5怎么帮忙，这篇论文却只有田渊栋一个作者。他说，投稿的会议不允许把大语言模型列为作者。他把自己怎么用它写进了论文。",
          "假设只剩一小时能做研究。以前翻文献、写公式，可能半小时才进入状态。现在把一个想法交给GPT-5，几分钟就有一大段推导摆在眼前。哪两步互相矛盾？哪一个条件漏了？开始挑错的时候，他已经在做研究了。",
        ],
      },
    ],
  },
  "reynold-xin": {
    label: "Databricks与微软Azure · 2017年",
    title: "签完合作协议，微软的销售凭什么替你卖？",
    intro:
      "立正带着硅谷徐老师的一个问题去找辛湜。卖出一单Databricks，能不能算进Azure销售自己的业绩？",
    action: "看这笔合作怎么谈",
    profile: [
      "Databricks讲者介绍",
      "https://www.databricks.com/dataaisummit/speaker/reynold-xin",
    ],
    note: "Databricks联合创始人兼首席架构师Reynold Xin（辛湜）在加州大学伯克利分校AMPLab参与开发Apache Spark。2013年，他和实验室同事一起创办Databricks。",
    description:
      "Reynold Xin（辛湜），Databricks联合创始人兼首席架构师。课代表立正追问微软Azure合作怎么谈成、早期为什么先服务Spark用户、企业数据平台为何离不开权限和审计。",
    passages: [
      {
        id: "azure",
        title: "微软想多卖云服务。那负责这笔单子的人呢？",
        video: first,
        at: 2380,
        listen: "听辛湜谈销售配额",
        paragraphs: [
          "立正问起2017年的合作。Azure自己也有跟Databricks竞争的产品，为什么还愿意帮它卖？辛湜回忆，当时Azure想把更多计算和存储需求从别处带到自己的云上。客户用Databricks跑的活儿越多，Azure也有生意可做。",
          "可明早去见客户的是销售。如果卖你的产品不算他的业绩，他为什么要把见客户的时间分给你？辛湜说，当时他们最想谈下来的，就是让销售卖Databricks也能完成自己的销售配额（quota）。",
          "后来常有人向辛湜打听，当年谈成合作的那个人能不能挖过来，负责自己公司的商务拓展。辛湜给出的名字是Ali，Databricks自己的CEO。",
        ],
      },
      {
        id: "spark",
        title: "2013年，先给哪一群人做产品？",
        video: first,
        at: 2020,
        listen: "听他谈早期用户",
        paragraphs: [
          "立正把时间拨回创业第一年。既然后来能跟Snowflake竞争，为什么当初不直接做数据仓库？",
          "辛湜说，团队认识一大批用Spark的数据科学家和数据工程师，知道他们平时卡在哪儿。至于大企业里天天用数据仓库的人，团队当时连他们具体怎么工作都不熟。做企业软件还有一层麻烦，天天用的人和掏钱买的人，往往关心两件不同的事。",
        ],
      },
      {
        id: "governance",
        title: "五个人用得很好，为什么推不到全公司？",
        video: first,
        at: 2240,
        listen: "听他谈数据治理",
        paragraphs: [
          "聊到2020年前后，辛湜说，一些大企业开始把Databricks当成全公司的数据平台。立正紧接着问，“这个是自然发生的吗？”",
          "五个人的小组，问一声就知道这张表是谁建的。全公司一起用，管理员得能查到谁有权看、谁动过、下游哪些报表用了这份数据。访问控制、审计和数据血缘，过去五个人凑合得过去的事，到了安全团队这里，任何一件都可能卡住推广。",
        ],
      },
      {
        id: "cloud",
        title: "看对了云的方向，等得起十年吗？",
        video: "cM8TlLVEVWU",
        at: 640,
        listen: "听辛湜补充的条件",
        paragraphs: [
          "早期不断有人问，何不把软件装到客户自己的机房？辛湜算的是迭代速度。假设要支持50种CPU，新功能在48种上跑得好，剩下两种出问题，整个版本都可能得退回去。",
          "立正听完总结，想透了方向就更容易坚持，增长也能让团队多一些时间。辛湜特意补了一句，十年对大多数公司太长了。投资人、员工，甚至创始人自己，未必等得住。押注十年后的市场，沿途也得有进展给今天的人看。",
        ],
      },
    ],
  },
  "ethan-evans": {
    label: "前亚马逊VP谈工程师晋升",
    title: "老板派你去说服隔壁团队，结果你被说服了。回来怎么交代？",
    intro:
      "Ethan Evans要挑一位Principal Engineer。他想听你讲清楚，究竟是没谈赢，还是对方的方案真有一处更好。",
    action: "试着向老板汇报",
    profile: ["Ethan Evans个人简介", "https://www.ethanevans.com/about"],
    note: "Ethan Evans在亚马逊工作了15年，参与创办Prime Video和Prime Gaming。2024年，这位前亚马逊VP和立正聊起他怎么给工程师升职，怎么面试带团队的经理。",
    description:
      "前亚马逊VP Ethan Evans谈工程师晋升和管理者招聘。课代表立正追问，技术好、项目大还差什么？听他讲Principal Engineer怎样跨团队沟通，试答一道关于工作做不完的行为面试题。",
    passages: [
      {
        id: "ambassador",
        title: "回来以后，谁来改变老板的主意？",
        video: principal,
        at: 106,
        listen: "听Ethan的判断",
        paragraphs: [
          "两个部门的VP商量一件技术上的事。对方说，听着可以，我得回去问问我的首席工程师。于是Ethan把自己这边的工程师也派了过去。两位真正懂技术的人一聊，发现原方案得改。于是，工程师要说服的下一个人，成了派他去谈判的Ethan自己。",
          "工程师改主意了，Ethan可以接受。可他得弄明白，对方拿出了什么证据，原先的判断哪里站不住，换个做法有什么好处。听完以后，即使他没有参加那场会，也能替新方案做决定。",
        ],
      },
      {
        id: "promotion",
        title: "技术够好、项目够大，还差什么？",
        video: "RRSMjC_BF8Y",
        at: 530,
        listen: "听他比较两种解法",
        quote:
          "A working hack and an elegant algorithm may have the same business value.",
        paragraphs: [
          "立正替资深工程师问，晋升机会本来就少，好不容易拿到一个影响范围够大的项目，把活儿做好还不够吗？",
          "Ethan举了个例子。一个临时拼出来的办法，和一个很漂亮的算法，可能给业务带来同样的价值。几个人技术都过关时，单说自己的算法更难写，老板很难据此判断该把下一个更大的决定交给谁。",
        ],
      },
      {
        id: "interview",
        title: "行为面试里，怎样讲一次没做完的工作？",
        video: "mRhsuF4wf3Q",
        at: 329,
        listen: "听立正追问答法",
        paragraphs: [
          "Ethan提到亚马逊面试经理时常问的一道题。截止日期快到了，手里的事根本做不完，你当时怎么办？立正听完反问，什么样的回答能让你录用这个人？",
          "“我会排优先级”，这句话人人都会说。把你当时划的那条线画出来，线上是哪几件事，线下又是哪件？谁原本以为那件事周五能交，什么时候知道得往后推？最后，有没有哪个做法，让团队在同样的时间里多交付了一点？",
        ],
      },
    ],
  },
  "marco-casalaina": {
    label: "微软CoreAI · 企业Agent评估",
    title: "一张价格表填满了，就算Agent干完活了吗？",
    intro:
      "一居、两居定价都挺准，三居室却偏得离谱。给Agent打分的模型说，任务完成了。它漏看了什么？",
    action: "自己验一次表",
    profile: [
      "微软Build讲者介绍",
      "https://build.microsoft.com/en-US/speakers/1768245294609build26-1758304897855001h9Qq",
    ],
    note: "Marco Casalaina曾在Salesforce带领Einstein AI团队。2026年，立正和这位微软CoreAI产品副总裁（VP）谈到，企业让Agent接手一项工作时，谁来教它判断结果好坏。",
    description:
      "微软CoreAI产品副总裁Marco Casalaina和课代表立正拆解公寓定价案例。企业怎样评估AI Agent？亲手核一次报价表，再看业务负责人如何把定价错误写进评分标准（rubric）。",
    passages: [
      {
        id: "pricing",
        title: "你来验收，会给这张表打几分？",
        video: marco,
        at: 1658,
        listen: "听公寓定价的例子",
        paragraphs: [
          "Marco让立正想象一位公寓经理，把新楼盘的房型、面积和配套设施交给Agent，让它给每套房定价。交回来的表格一行没少，每行都有价格。按任务完成度打分，确实交差了。",
          "可经理一眼就看出了三居室的问题。通用的评估模型知道你要的是一张表，却不知道附近同样大小、同样配置的房子一般租多少钱。",
        ],
      },
      {
        id: "rubric",
        title: "面积、卧室、卫生间都考虑了，就能算准吗？",
        video: marco,
        at: 1913,
        listen: "听立正追问偏差",
        paragraphs: [
          "Marco建议把业务规则写成评分标准（rubric）。每次定价要看面积、卧室数、卫生间数，还要参考相似房源。立正接着问，多一个卫生间，Agent也知道要贵一点，可万一它把价格抬高得离谱呢？",
          "这时就得请公寓经理把退回这张表的理由也写下来。比如两套房看着一样，经理却知道其中一套装了更贵的厨房设备。下一次，挑选可比房源时就要核对这项差异。只把那一格数字改对，下一栋楼还会犯同样的错。",
        ],
      },
      {
        id: "pilot",
        title: "谁决定哪些错误可以接受？",
        video: marco,
        at: 1727,
        listen: "听他谈上线门槛",
        paragraphs: [
          "Marco又举了银行的例子。错退一笔4美元的手续费，和把别人的账户余额告诉了你，两次都算犯错。如果只看平均正确率，两次扣分可能完全一样。负责上线的人却得先定好，哪一种错发生一次也不能接受。",
          "他建议在构思产品时就写出成功标准。试用时让真正做这份工作的人来挑错，问清楚每次为什么退回，再用改过的标准重跑评估。",
        ],
      },
    ],
  },
};

export function passageSource(guest: GuestProfile, passage: Passage) {
  const episode = guest.episodes.find(e => e.videoId === passage.video);
  const chapter = episode?.notes?.chapters.find(c => c.seconds === passage.at);
  if (episode && chapter) return { episode, chapter };
}
