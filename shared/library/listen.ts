// Prompts for comparing programmes or chapters. They deliberately ask a question;
// they do not represent an interviewee as having given a particular answer.
export const listen: Record<string, string> = {
  "dongye-zhan":
    "工夫茶的“工”字是什么意思？先听名字的来历，再听上班的人为什么还愿意留出时间，专门烧水、泡茶。",
  "xu-hanquan":
    "两把折刀，做工和手感的差别拿在手里就能试，制作者的名气又值多少？从每天随身带的东西，听到收藏时怎么定价。",
  "guo-haoyu":
    "自己爱玩游戏，能说明适合做游戏策划吗？把从前端实习换到策划的经过，和入行后实际要做的事对照起来听。",
  liiisaishere:
    "从理想中的海边婚礼开始，一项项划掉不值得花的钱。哪些环节可以自己来，哪些服务出了差错就再也补不回来？",
  anna: "先不看酒标上的年份，想想自己喜欢的究竟是哪种味道。再听从追泥煤到挑桶型的变化，回头看那笔钱花在了哪儿。",
  sean: "有了孩子，日常生活里能写进段子的东西变了。再听社区里的讨论和平台推荐，看看同一个笑话放到不同人面前会怎样。",
  "joe-wenbo":
    "一杯手冲流得太慢，下一杯准备改哪个变量？从粉水比、闷蒸和注水顺序听到扫边与堵塞，再想想怎样用味道验证自己的判断。",
  "chen-hao":
    "把制程名字里的纳米数和晶体管密度分开看。接着听换制程对算力、功耗和成本各有什么影响，最后再回到光刻技术。",
  "wu-jingchen":
    "找对象要决定什么时候停止寻找，仓库要决定把货放在哪里。把两个故事放在一起，试着找出各自能观察到什么、又要优化什么。",
  "chef-miles":
    "一道菜换了地方，食材、发酵条件和带徒弟的方法也会变。带着“传统究竟保留在哪一步”去听这场英文对谈。",
  oscar:
    "网上的差评和常客试菜的反馈冲突时，厨房听谁的？接着看一道午餐菜换掉速冻原料的经过，判断最后谁能尝出区别。",
  "onlyfans-creator":
    "从创作者怎么面对家人和朋友的看法，听到采访者对自己的反问。担心别人认出自己、在意别人怎么评价自己，两种顾虑有什么不同？",
  "deb-liu":
    "两段短访谈可以连着看。先听职业发展中什么能帮人走得更快，再看怎样找到愿意在机会出现时替自己说话的sponsor。",
  "shaojun-zhu":
    "把“车在常见路况下开得怎样”和“谁负责处理罕见路况”分开。回看节目里关于L4和特斯拉宣传的讨论，哪些结论需要什么测试才能支持？",
  "liu-lawyer":
    "手里有一份写着期权数量的Offer，离算出它值多少钱还差哪些信息？先听公司股权结构，再把创业失败的可能性放回去。",
  "kelly-xu":
    "一条判断来自自己动手做过，还是转述了别人的意见？先听原创写作为什么牵涉第一手经验，再听怎样判断一家公司的模型进展。",
  "chen-zixin":
    "全职工作和全职读研同时挤进一周，时间排得下，精力也够用吗？听这三种做法时，可以拿自己上周的日程逐项对照。",
  "mike-vernal":
    "两场英文对谈，一场从大公司内部看团队和组织，一场从投资者的位置看AI。面对同一家公司，这两个位置各能看见什么？",
  "feng-wine-class":
    "从一瓶1990年的Barolo开始。先看酒标上的Riserva能告诉你什么，再把产地、年份带来的预期和实际尝到的味道分开。",
  "freya-self-introduction":
    "如果不提工作单位，一个人怎样让陌生人认识自己？从Meta的工作讲到旅行、钢琴和运动，留意哪些细节让你有话可接。",
  "sunny-outdoors":
    "先选一次当天能回来的徒步，再考虑带着装备在外面过夜。听到试装时，可以核对背包里哪些东西还没在家试过。",
  "xingtong-virtual-character":
    "每周两场直播留给观众的是几个小时。把编舞、声乐训练、选题和引擎升级也算进去，一场直播到底有多少准备工作？",
  yifan:
    "先听买完课却没有学的那段经历，再听家庭故事和对失去工作的担心。一个人明明看见了机会，为什么还很难迈出第一步？",
  wusu: "把一周的工作时长和做完以后还剩下多少精力分开记。再听乌素和立正聊收入、舒适与强度，想想哪一种忙碌是自己愿意持续的。",
  "sam-zhang":
    "先听字节早期的经历，再看在中美两地工作的体验。同样一份创业或大厂的机会，换了市场和公司阶段，判断会怎样变？",
  charles:
    "下一次和经理一对一见面，要谈这周做了什么，还是下一步想接什么工作？对照新人规划职业的这一期和采访幕后，看看问题是怎么提出来的。",
  "jinjing-liang":
    "把08:00谈的注意力分配和21:17谈的任务管理连起来听。程序能同时推进很多件事，可几件事同时停下来要人做决定，谁排在前面？",
  leon: "2021年聊的是有了底气能做什么，2023年又追问，自己一直努力争取的东西是不是值得。到2024年，同样的问题落在孩子身上，父母希望他努力去争什么？",
  "richard-liu":
    "一场危机过去，创业者下次会更早看见什么？把谈学习速度的那段和后面的公关经历放在一起听。",
  "howie-xu":
    "假设明天去客户现场做 FDE，第一天会缺哪门本事？再听给刚入行的年轻人的学习建议。",
  "guo-yu":
    "离职以后，原来由工作安排好的一周怎么过？留意在日本的生活里，哪些关系还在长久地把人和一件事连在一起。",
  "yang-ying":
    "开书店先学销售，写文章却很少看同行。两件事里，作者分别从哪里知道读者要什么？",
  "reynold-xin":
    "如果只要在聊天框问一句就能查数，用户会自己查吗？再听数据科学家的工作可能会在哪一步发生变化。",
  "shang-shu":
    "从当道士到做公司，选择一门生意时先排除什么？留意他所说的市场像棋盘，棋子又是谁。",
  terry:
    "当做视频已经占去不少时间，为什么还愿意保留程序员的工作？试着把两份工作各自给他的东西写下来。",
  "fan-deng":
    "读书订阅靠什么让人续费？再听樊登怎么讲内容选择，想想一段让人焦虑的话对第一次下单和第二年续订的影响。",
  "ke-xi":
    "为什么一件通常交给 E5 的事，会轮到一个 E3？往前听那些做不完的零碎工作，看看他从哪一步开始自己排先后。",
  "devin-dong":
    "假如明天面试，最近做的项目经得住哪三句追问？把面试官会问的话提前半年，看看今天有哪些事值得主动去接。",
  "du-lei":
    "一个投资人要把哪些资料放进 Cursor？留意原来为了迁就软件，他得多做哪几步。",
  "tianqiang-liu":
    "如果能再去问一次用户，哪句话可能让团队更早决定停掉一个产品？对照关掉三个产品时算的账来听。",
  "vivian-wang":
    "技术人听到“这个我会用”，接下来该请对方做什么？看看哪种回答足以支持自己花时间动手。",
  "kevin-chen":
    "一次占卜应验了，对原来的判断该有多大影响？先听什么样的预测有可能被事实推翻。",
  "zou-xin":
    "面试答得面面俱到，为什么反而可能漏掉重点？从资深分析师拿到问题后先要弄清的事听起。",
  "tian-yuandong":
    "人能从 AI 的学习方式里借走什么？再把方向倒过来，当训练数据不够时，理解模型内部机制能帮研究者做什么？",
  "zhao-yong":
    "一家公司能在本地做起来，哪些条件换到纽约还能成立？再听疫情来了以后，团队不得不重新算的那笔账。",
  "eugene-wang":
    "从写软件、做咨询到管产品，每次换岗位，有哪些能力能带走？回头听 Facebook 入职培训里怎么讨论数据科学家的职责。",
  "mu-tong":
    "孩子碰到什么会主动再做一遍？把这个问题留到谈记录心情和规律运动时，再问问自己。",
  teri: "去会议室最远的座位看一遍幻灯片。先试能不能读清字，再只读标题，能不能讲出整场汇报的转折？",
  "liu-ruoxi":
    "给顾客一张折扣券，多了一笔订单。顾客、商家分别得到了什么，实验又该给谁留对照组？",
  jingjing:
    "两年四次晋升，拆开一次来看。从自己冒出一个想法到公司真肯投入资源，中间有哪些人得先点头？",
  "lao-mao":
    "交付一次以后，下一个用户能留下什么？带着这个问题，再听老猫为什么对用微信群经营社区有保留。",
  "li-sen":
    "游戏网站的第一批人怎么搜到它？再听从请教高手到跨部门合作，试着找出两次找到陌生人的不同办法。",
  "dai-yusen":
    "模型每进步一代，哪些能力会变得更便宜？再问一家被叫作“套壳”的公司，究竟有什么还握在自己手里。",
  "oe-ben":
    "两份收入为什么可能存下三四倍的钱？先把每月固定开支写出来，再听同时做两份工作时，时间又是怎么算的。",
  "shuchao-bi":
    "把科研周报交给 AI，谁能判断它漏掉了一条值得追的线索？回看前面谈判断力和奖励设计的部分。",
  "xiong-li":
    "加入一家准备上市的公司，面试时怎么问出入职后要争的是什么？听听争取更大的业务范围和工作时间之间有什么关系。",
  kay: "一个案例提到团队人数，另一个提到千次展示成本。要比较两次改造的效果，还得知道原来交付的是什么。",
  "vijaye-raji":
    "客户只为自己提的要求，什么时候值得做进公共产品？听到团队讨论数据可靠性时，想想这次决定能用什么数据验收。",
  "bian-lu":
    "先站在大公司的位置想一次，为什么一个做了很久的项目还会被砍？再回到个人，看看加入小公司的理由里哪些和这段经历有关。",
  "bay-area-dating-guest":
    "条件一项项都合适，见面时却没有感觉。回听双方约会前的期待，哪些事得等到两个人坐下来才知道？",
  chase:
    "预测比特币会创新高，和做市商今天决定怎么报价，各自需要什么信号？留意两边关心的时间有多长。",
  "howard-li":
    "刚做经理要放手，偏偏同事最擅长的事眼下团队又用不上。这时经理还得接住哪一部分工作？",
  "lu-yi":
    "先看一份产品规格能给模型留下多少猜测空间。再听拆小问题和补参考资料，各能减少哪一种错误。",
  indigo:
    "已经可以不工作了，为什么又要开始做早期投资？把移居的选择和投 Airwallex 的经历连起来听。",
  "ethan-evans":
    "一件做得很好的工作，谁需要知道经过，谁能在晋升讨论里说清分量？听 Ethan 怎么谈平时就得建立的关系。",
  lulu: "孩子发现别人学得比自己快，想停下来。家长先要分清，孩子不喜欢这件事，还是受不了暂时落在后面？",
  rod: "假如面试官只说“做一台咖啡机”，你会先问哪句话？听听信息拿不全的时候，哪些决定仍然可以先做。",
  "angelina-yang":
    "从 ChatGPT 带来的创业机会，转到在公司里争取支持。同一个想法，讲给用户和讲给上级，分别需要什么证据？",
  "mengying-li":
    "如果希望投资人只在关键时刻伸手，融资时怎么提前判断对方愿意管到哪一步？",
  "yang-fan":
    "离开工资表以后，第一次有人来谈内容合作，你怎么给自己的时间和读者的注意力分别定价？",
  "koji-and-monica":
    "把第一条内容发出去，和把一只能飞的 AI 宠物拿给人看，各自最怕听到哪一句反馈？",
  "ryo-lu":
    "一张 Figma 稿上看不出来的东西，做成能操作的版本后，哪一次点击最能把它暴露出来？",
  "xiao-lu":
    "从外卖网站转到做视频，小鹿为什么开始把自己的事讲出来？注意那次写下返岗经历时，写作对作者自己有什么用。",
  "yu-zhou":
    "一个演示能让客户看懂，离客户天天在用还有多远？再听 Arklex 想把哪些反复出现的麻烦留给框架处理。",
  "bailu-xu":
    "假如进电梯时只拿到一个销售增长目标，出电梯前得把下一步讲清楚，哪些数字会被你留下？",
  newton:
    "先想清一家餐馆最忙的几小时里，自己能不能到场。再听谈副业的那段，看看主业和副业最需要人的时间会不会撞在一起。",
  "mark-chen-li-ming-shen-xinyang-zhong-yuan":
    "同一个数据项目，亲手做分析的人和带团队的人怎样分别讲清自己的贡献？用这道题想一想自己更喜欢哪份工作。",
  "jiakan-wang":
    "当工程师开始跑客户，他第一次能直接听到哪些原来由别人转述的话？再听这些接触怎样进入创业者的日常。",
  "chen-lu":
    "从商科转到亚马逊，原来的训练能带过来多少？对照分析岗位要求的三项能力，挑一项自己最难举出例子的。",
  trystane:
    "众筹产品还没交到顾客手里，短片得先拍出什么才能让人相信？再听他自己为什么转去做摄影。",
  "sun-yu":
    "把七周的时间摊开，一个零基础的高中生从哪天开始有东西能拿给别人看？留意做项目的时间是怎么腾出来的。",
  "yu-yizhou":
    "没有拍板权，怎么推动同事试一次新工具？要是连为谁做产品都没谈拢，又该先验证哪一件事？",
  paul: "假如把一条短视频当产品，哪些地方可以照着用户反馈改，哪些一改就看不出是这个人做的了？",
  "chaomin-yu":
    "只统计已经升到下一级的人，要等多久才能晋升，这个数会漏掉谁？再听从 L6 到 L7，实际要做的事变了多少。",
  "wang-ran":
    "用户、融资和团队都在增长时，为什么变现仍然可能很难？听到创业带来的满足感时，留意它最早来自哪个数字。",
  "liu-jia":
    "学一件很久以后才看得出结果的事，中间怎么知道孩子在进步？从长程反馈那一段听到 AI 时代的教育。",
  richer:
    "看过很多创业者以后，哪些判断已经能讲成方法，哪些仍然只能在见到下一个人时凭经验辨认？",
  "zha-sheng":
    "如果希望大约一半的实验都会失败，团队得怎样分工，才付得起这些尝试的成本？",
  "zhou-nan":
    "硬件卖出去以后，每次调用模型还要付钱。把这笔成本算进去，一门能赚钱的生意和一笔值得投的生意差在哪儿？",
  guang: "快到面试尾声，问对方哪一句，最能帮你判断愿不愿意和这群人共事几年？",
  "luo-chaoyuan":
    "一边想在大公司从头做出一个产品，一边当面读到同事的负面反馈。还得继续合作，接下来第一句话怎么说？",
  "ethan-zhu":
    "如果只答应把自己那段做完，和一直跟到最后有人用上，经理分别会在什么时候知道两者的差别？",
  "tu-wang":
    "把升职加薪换成好玩又赚钱，原来在大公司最舍得花时间做的事，还有几件会留在日程表上？",
  mujtaba:
    "同一次晋升谈话，先听员工什么时候该开口，再听经理怎么告诉对方这次没成。两边各有什么话应该更早说？",
  "shi-yang":
    "先听开场对大公司做模型的疑问，再看嘉宾在大公司里做出创业团队成绩的经历。哪些条件值得单独拿出来比较？",
  "chen-ran":
    "如果明天就要把副业做出来的东西卖出去，工程师得自己学会问客户哪几个问题？听听转做销售的那段经历。",
  "zhang-guoqi":
    "团队业务翻了一倍，原来干得不错的人还能不能带下一程？把业务给的机会和人已经准备好的本事分开看。",
  "riley-shu":
    "组织调整和 AI 工具同时进来，数据科学家原来的工作有哪些交给了别人，哪些现在可以自己更快做完？",
  "chen-xiangyu":
    "团队坚持了很久的技术方向，什么时候值得继续等，什么时候应该换一种卖法？留心做这个决定时手里已有的证据。",
  "cadence-gao":
    "厨房出的一道菜，谁吃、谁付钱都很清楚。换成大公司的一个项目，找出这两个人有多难？",
  eula: "全职做视频，为什么要限制做视频的时间？听完再看，找行业、组团队这些事怎样又成了素材。",
  "jin-haifeng":
    "把项目代码公开以后，公司和写代码的人各得到了什么？把公司开源的动机和在谷歌亲手做开源的经历对照着听。",
  "guanran-zhao":
    "写论文时，一个声音在催，一个人偏偏不动。前面聊到的“自”和“我”，放进这个场景里各指什么？",
  "chen-chang":
    "如果用户能自己注册、自己付钱，为什么团队还要花精力做大客户？拿流失率算一算，每个月要补进来多少新用户。",
  "daliana-liu":
    "大学时能上台演英语剧，工作时做英文汇报还会卡在哪里？听听口音训练能帮上哪一部分。",
  "haolan-wang":
    "同一个州先开哪一批票，为什么会影响当晚看到的领先顺序？再看一条开票新闻时，可以先查这一项。",
  emily:
    "和同学聊完，觉得产品经理也许适合自己。真正去实习、做创新药项目以后，又有哪些判断可以亲自验证？",
  "xu-hui":
    "实操机会不够的学生选择继续读书，已经上班的人想学工业机器人，又去哪里找到一台真机器练手？",
  "lu-wei":
    "把批量转账和实时分析两个项目摆在一起，原来做机器学习的经验，在哪个项目上能更快派上用场？",
  tom: "选组时觉得风险合适，进去以后怎么拿到一个刚好比自己现在的能力多走一步的项目？",
  francer:
    "从信息学到数据科学，再到游戏运营和项目管理，喜欢的究竟是哪一段具体工作？别急着只按专业名字选。",
  "chen-zhe":
    "哪种感觉，听过解释也得练到一定程度才会有？再听用 Transformer 打的比方，看看它能解释学习中的哪一步。",
  "stacy-li":
    "把数据科学家的头衔从自我介绍里去掉。只讲哪一次业务决定因为你做的分析发生了变化，还能讲清这份工作吗？",
  "he-dongyang":
    "主动当市场的跟随者，公司里谁最早知道客户还想要什么？听听研发方向从工程师定到商务团队定的过程。",
  "timothy-chan":
    "一家创业公司的第一位数据科学家，如果把重复劳动都自动化了，下一位同事进来，最需要带来什么能力？",
  yujian:
    "一场西雅图创业活动，技术人自己为什么肯花时间来办？试着从现场能认识谁，追到散场以后还有什么合作可能。",
  clare:
    "先只听产品经理那一边，猜程序员会怎么形容同一次合作。再换到另一边，看看两个人心里省心的标准差多远。",
  svtc: "经理愿意支持晋升，团队却未必需要一个更高职级的人。分别见直属和隔级上级时，该向谁问清这个问题？",
  su: "从柜台买一颗大钻石，再想象第二天就要卖回去。回收时还值钱的那几项，和买的时候听到的卖点一样吗？",
  "wang-zhen-and-nick":
    "讨论模特的职业选择时，谁有权替当事人划线？听到直播间具体穿什么的时候，再看这条线是怎么商量出来的。",
  "ya-ge":
    "先别看回测赚了多少。鸭哥把日线数据下载下来以后，怎么用图表检查拿到的究竟是哪一组数？",
  "liu-jiake":
    "一块户外面料研发了十四个月。顾客把衣服穿上以后，能感受到的差别有多少，又有多少愿意多付钱买？",
  "song-mingyang":
    "先听裁判靠什么判输赢，再想想，为了参加比赛去练拳，训练里会多出哪些只为健身时可以跳过的事？",
  "nick-davis":
    "一杯酒能代表它的产区，和你自己喜欢这杯酒，是两个判断。跟着 Nick 听听各自怎么练。",
  "zhao-zhichen":
    "如果时间有方向，是否意味着事情早就注定？听两人从物理谈到自由意志，留意立正在哪一步还没有被说服。",
  "leo-mandy":
    "约会结束时双方都玩得很开心，就意味着两个人想要同样的结果吗？从他们区分体验和结果的那段听起。",
  "lou-yang":
    "同一家创业公司，向投资人介绍自己和反过来挑投资人时，中间人分别能帮忙问出什么？",
  "wang-yaxiong":
    "想象高利率维持的时间比预期长。听听房地产和长期债券各自依赖什么假设，再看谈软着陆时这些假设有没有变。",
  "gelsang-zeren":
    "立正为什么会在用过 ChatGPT 后又想起意识的问题？先从他自己提出疑问的地方听，再听格桑泽仁如何接过这个话题。",
  "yangqing-jia":
    "听这场多人讨论时，先记下生成式 AI 的成本指的是训练一次，还是每多服务一个用户。换一种算法，会改变对市场的判断吗？",
  "wei-manfredi":
    "从自己做项目到替组织作决定，手上的决定权和能影响的范围会一起变大吗？对照几种规模不同的公司来听。",
  "wang-lu":
    "如果不把一直在变化的事情定死，今天遇到的一件烦心事会怎么看？听王路从经文讲到普通人的日常。",
  "ethan-zheng":
    "先听 Ethan 为什么不建议轻易创业，再回到 H-1B Filter 这个例子，看看用户访谈里有什么值得为它破例。",
  carina:
    "求职的人想找什么样的公司，原来的搜索哪里不够？用这两个问题听 H-1B Filter 的用户访谈，再判断功能容易被复制到什么程度。",
  "jove-zhong":
    "创业者和去客户现场做交付的工程师，在哪几个时刻得作同一种决定？听到 Agent 参与交付时，再看哪些事还得人来定。",
  "tech-roast-show":
    "从离开微软那天往前倒推，副业已经准备到了哪一步？再把疫情期间的一次性补助和往后能持续的收入分开看。",
  "zero-liu":
    "学了几种编程助手以后，先替自己做一个内部工具。留意哪一件过去嫌太小、不值得专门开发的事，现在反而适合先试。",
  "haoyang-zhang":
    "一只 Agent 能替自己做事以后，让它去找另一只 Agent 合作，还需要双方事先约定什么？",
  "wu-kan":
    "从 YouTube 创始人办的公司转到 Uber，工作里哪一项责任变得更大了？比一比职位名字和实际接手的事情。",
  qinqin:
    "主业耗尽精力，副业还没收入，手里也没有存款。把这三件事分别写下来，再听勤勤和立正从哪一件开始谈。",
  lumitails:
    "去年净利润还在负数，为什么又想自己做一款遛狗包？先算清上一年的账，再听劝停的人担心哪一笔新投入。",
  changmaotu:
    "一个没有开发背景、只能下班后学的人，从 Readdy 换到 n8n，再用 Lovable，每次换工具是碰到了什么做不下去的事？",
  "ashley-twin-programmer":
    "入职第一周最难上手的工作里，多少能靠本科时学的计算机基础解决？对照两姐妹各自刷题的经历来听。",
  "chandler-guo":
    "没有清华学籍，怎么走进校园做生意？听到话费不赚差价时，停一下，猜猜这笔交易里还有谁愿意付钱。",
  "esther-restaurant":
    "给一盘菜标价，除了原料还得算上什么？把第一家店的账算清，再看哪些成本会在开第二家店时重新出现。",
  "jason-hu-martian":
    "听几位嘉宾讨论市场时，挑一个他们提到的问题。假如模型明天便宜一半，客户还会为什么付钱？",
  "jessie-restaurant":
    "一家店能把一道菜稳定做出来，换个地址、换一组人，最难照搬的是哪一环？带着这个问题听开店的三道难关。",
  "kathy-twin-programmer":
    "两个人都经历了本科和刷题，进入公司后，有哪些东西是直到第一次接手真正的任务才开始学的？",
  "leo-union-trading-company":
    "一家酒吧进了世界前五十，和一位客人在吧台哭了，分别考验调酒师什么本事？",
  "monica-rockhood":
    "自己买房时遇到的哪一步最想交给 AI？再看夫妻俩从大公司出来做平台，怎样把自己需要的东西变成别人也能用的服务。",
  "zhongjie-jay-wu":
    "同一场讨论里，有人讲眼下能解决的问题，也有人讲未来会出现的市场。试着找出从前者走到后者还缺的条件。",
  "leo-charisma":
    "想多了解一个人，偏偏听到不同意见就急着反驳。注意这两件事在同一场谈话里是怎么互相妨碍的。",
  mandy:
    "第一次见面，自己觉得很自然的节奏，对方也舒服吗？听到两个人如何判断彼此的期待时，留意哪些事需要直接问。",
  "lulu-shuibei":
    "拿掉历史故事和催单的话，销售说的哪些事能在证书上找到？再听国标和国际证书分别被用来说明什么。",
  "yang-tiannan":
    "半年里真正决定产出的可能只有两三周。要是删去其他时间的工作，那两三周还会一样顺利吗？",
  "chun-xia":
    "如果连 Zoom 最初的点子都得改，第一次创业的人最该练的是什么？从解一道给定的题听到自己找题目。",
  "marco-casalaina":
    "先把怎样算做对写下来，再给 Agent 一段试用期。团队里谁有能力设计这张评分表，又由谁判断可以交付？",
  "changxi-zheng":
    "从教授怎么腾出时间创业，听到具身智能里的数据、模型和硬件。实验室能带走的积累，落在哪一环？",
  "gene-tabach":
    "分析师不直接做产品，怎么知道自己的工作有没有用？留意他建议先去找哪一位也希望这项决定改变的管理者。",
  "jared-diamond":
    "如果花十万美元读商学院，领导力里哪一部分值得进教室学？听到孟子讲的天时地利人和时，再看看课堂能给你哪一样。",
  "qu-kai":
    "从同时开四百个 AI 到减为一百个，省下来的是哪一段等待？回到演示，看看人在哪些地方还得亲自接手。",
};

export const listenAt: Record<string, [string, number[]]> = {
  "richard-liu": ["_DFrwyNlu0o", [1230, 1600]],
  "howie-xu": ["Tvmmv93FZgc", [1020, 1380]],
  "guo-yu": ["mf13n8Fl7FM", [61, 220]],
  "yang-ying": ["vd_oYgwQSBM", [900, 1380]],
  "reynold-xin": ["cM8TlLVEVWU", [2341, 2461]],
  "shang-shu": ["vCzj0Fth_8A", [650, 1294]],
  terry: ["YbCmJJ2SZOE", [40, 131]],
  "fan-deng": ["pxgF4mgcxqo", [690, 960]],
  "ke-xi": ["HA57MsB30Zs", [300, 440]],
  "devin-dong": ["DW24krQCXM4", [1001, 1220]],
  "du-lei": ["KiJEjPlQlTA", [0, 132]],
  "tianqiang-liu": ["N7yFSOj3fRo", [0, 130]],
  "vivian-wang": ["2L9ReWu-sZc", [418, 617]],
  "kevin-chen": ["UlZJd6XpkAQ", [121, 336]],
  "zou-xin": ["UgbJOPtHfwg", [440, 821]],
  "tian-yuandong": ["dymM40bVIhQ", [954, 1058]],
  "zhao-yong": ["djaJm63w8BU", [290, 340]],
  "eugene-wang": ["HAQ4p74KbdY", [0, 101]],
  "mu-tong": ["4GHH4p5OEJg", [762, 831]],
  teri: ["oue4lPnsY74", [441, 701]],
  "liu-ruoxi": ["CD3V4Z5hCgM", [3094, 3542]],
  jingjing: ["IfpF2e25S4g", [0, 82]],
  "lao-mao": ["63lFWZRXwuo", [0, 196]],
  "li-sen": ["ExlzfUFIfrY", [1020, 1460]],
  "dai-yusen": ["3t2I_BMG9gU", [1530, 2100]],
  "oe-ben": ["7dYNlUai-3A", [20, 50]],
  "shuchao-bi": ["eRYBE0dXsmU", [1221, 1483]],
  "xiong-li": ["W4gA5AdB1_w", [261, 440]],
  kay: ["McTi0DdKybY", [422, 486]],
  "vijaye-raji": ["cly9g6DUKkc", [601, 830]],
  "bian-lu": ["9_JsesmzJ9U", [1032, 1171]],
  "bay-area-dating-guest": ["eY3ZugdAoVM", [160, 301]],
  chase: ["w0QB45tLDM8", [920, 1160]],
  "howard-li": ["R-wEqPs_CEs", [0, 81]],
  "lu-yi": ["_8FiYUjdsd4", [40, 141]],
  indigo: ["myincnnSj8c", [840, 915]],
  "ethan-evans": ["RRSMjC_BF8Y", [276, 451]],
  lulu: ["Tec54wr1vCc", [142, 250]],
  rod: ["AVsX_s9Sz34", [480, 602]],
  "angelina-yang": ["tJXIGeu6wXQ", [0, 138]],
  "mengying-li": ["NWe92tuQUTA", [123, 220]],
  "yang-fan": ["tGB9IbZhEO0", [74, 170]],
  "koji-and-monica": ["aKsaHFA7WOw", [313, 491]],
  "ryo-lu": ["BnL5qaBzmR0", [810, 1155]],
  "xiao-lu": ["MWt3Zo1oC70", [176, 270]],
  "yu-zhou": ["d_t-5hPhBKA", [291, 630]],
  "bailu-xu": ["tzdNnmsfpBY", [1121, 1321]],
  newton: ["VpXcXv9S5ws", [699, 832]],
  "mark-chen-li-ming-shen-xinyang-zhong-yuan": ["PucrhAhOu74", [500, 1421]],
  "jiakan-wang": ["zlHBC-sAv8g", [316, 426]],
  "chen-lu": ["IWLo9iLnnfM", [0, 61]],
  trystane: ["NnsidZ2pENU", [251, 310]],
  "sun-yu": ["9JdIkWyyOJI", [244, 430]],
  "yu-yizhou": ["vYOogCGsIog", [131, 211]],
  paul: ["kL3mt73vfWw", [120, 173]],
  "chaomin-yu": ["l5mSVSv_kgs", [31, 42]],
  "wang-ran": ["CU_jBN8gvq8", [501, 740]],
  "liu-jia": ["-Et3GJRSI_0", [5190, 5731]],
  richer: ["y5V8wrmp09I", [497, 765]],
  "zha-sheng": ["Uh0F_suae5Q", [467, 545]],
  "zhou-nan": ["my_lMhlKLVk", [2552, 2680]],
  guang: ["OR6rikid31g", [830, 920]],
  "luo-chaoyuan": ["OHnrToPoMyw", [400, 581]],
  "ethan-zhu": ["krYyRVdZ34Y", [31, 110]],
  "tu-wang": ["fPollnUVitg", [420, 510]],
  mujtaba: ["c7M6B2GR5-k", [1445, 1700]],
  "shi-yang": ["UTDLS_T2Ra4", [0, 49]],
  "chen-ran": ["l9RmiySrwXM", [0, 140]],
  "zhang-guoqi": ["A7I0h91Jy-A", [830, 900]],
  "riley-shu": ["1DsF0MItcp0", [23, 118]],
  "chen-xiangyu": ["4P8KRyw5oCk", [1190, 1240]],
  "cadence-gao": ["6FGf8kmftjc", [1261, 1560]],
  eula: ["yEjvPBCxPeE", [0, 131]],
  "jin-haifeng": ["EHP7JnKBmuA", [0, 390]],
  "guanran-zhao": ["JyC1qluOzFw", [151, 221]],
  "chen-chang": ["IVL7lqPg64I", [1350, 1550]],
  "daliana-liu": ["lQPavb89kpk", [150, 240]],
  "haolan-wang": ["Anu05u8WH-Y", [320, 430]],
  emily: ["xrBlVBhl7WI", [341, 412]],
  "xu-hui": ["XqaLlZVoNFo", [220, 460]],
  "lu-wei": ["hNkglVeOLKk", [0, 180]],
  tom: ["SCh-0MaeC_c", [72, 191]],
  francer: ["gZ_428eJutg", [361, 410]],
  "chen-zhe": ["-iLBagRDlUE", [52, 71]],
  "stacy-li": ["uQNbl6RgC3M", [681, 780]],
  "he-dongyang": ["1ZbVBnYHlKI", [842, 1024]],
  "timothy-chan": ["uw04oIWdzTo", [1308, 1448]],
  yujian: ["hCh6-lAiabI", [0, 113]],
  clare: ["tx2sB8vrUEQ", [390, 540]],
  svtc: ["DP3N1YyGmG8", [0, 261]],
  su: ["Nq5lcXdYZ5c", [140, 231]],
  "wang-zhen-and-nick": ["D61PK9BdYVA", [1028, 1221]],
  "ya-ge": ["sFefn6R6jYY", [0, 63]],
  "liu-jiake": ["lIkdu0MOfFo", [786, 1080]],
  "song-mingyang": ["pmMlMXBvHxU", [120, 331]],
  "nick-davis": ["WV6QExN58vo", [242, 480]],
  "leo-mandy": ["yQHaRpBbymw", [322, 502]],
  "lou-yang": ["4PdNNi_eYKE", [52, 153]],
  "wang-yaxiong": ["lEbofD9fmGo", [170, 371]],
  "wei-manfredi": ["99-5ptPiHJ0", [865, 1116]],
  "wang-lu": ["VSX1wxueZPU", [832, 1288]],
  "ethan-zheng": ["BR3hN7InkmY", [1970, 2603]],
  carina: ["BR3hN7InkmY", [1970, 2603]],
  "jove-zhong": ["gsK1UTt0Qiw", [140, 410]],
  "tech-roast-show": ["XoyE0eQZYh0", [331, 357]],
  "zero-liu": ["HTxtDxEo3kQ", [520, 731]],
  "haoyang-zhang": ["2xvXebaqZ_I", [341, 535]],
  "wu-kan": ["HCskdzFfl9k", [0, 41]],
  qinqin: ["ynWeoYWUT_0", [2340, 3120]],
  lumitails: ["ll-X6xP-t8Y", [125, 202]],
  changmaotu: ["V1syfxHEhKs", [61, 304]],
  "ashley-twin-programmer": ["5dq3XxmjTBc", [260, 580]],
  "chandler-guo": ["gwPfRhi4lzo", [1532, 1753]],
  "esther-restaurant": ["67HgPNSeemE", [222, 321]],
  "jessie-restaurant": ["67HgPNSeemE", [222, 321]],
  "kathy-twin-programmer": ["5dq3XxmjTBc", [260, 580]],
  "leo-union-trading-company": ["mtfNvuOPXiU", [260, 520]],
  "monica-rockhood": ["4LwKnM7GChE", [0, 41]],
  "leo-charisma": ["FBodpxppwfc", [41, 101]],
  mandy: ["yQHaRpBbymw", [322, 502]],
  "lulu-shuibei": ["y3UuCqmLJYk", [320, 480]],
  "yang-tiannan": ["ur-HjD422ig", [1598, 1640]],
  "chun-xia": ["gQzvscl6Y2I", [813, 1042]],
  "marco-casalaina": ["KpQwWNkyEsQ", [2207, 2282]],
  "changxi-zheng": ["y6kRa1vGAwA", [2899, 3125]],
  "gene-tabach": ["hckVR-Aa-vs", [639, 845]],
  "jared-diamond": ["432bDTinv3A", [2081, 2252]],
};

// Different conversations worth comparing. The named prompt and chapter above
// remain specific to the programme. Never assign one speaker's words to another.
const conversations = [
  ["教育与练习", "lulu", "liu-jia", "mu-tong", "leon"],
  [
    "把分析变成业务决定",
    "gene-tabach",
    "stacy-li",
    "zou-xin",
    "bailu-xu",
    "leon",
  ],
  [
    "升职之前，工作发生了什么变化",
    "devin-dong",
    "ke-xi",
    "jingjing",
    "chaomin-yu",
    "zhang-guoqi",
    "ethan-evans",
    "mujtaba",
    "svtc",
    "charles",
  ],
  [
    "换一份工作前的打算",
    "tom",
    "guo-yu",
    "bian-lu",
    "guang",
    "tu-wang",
    "xiong-li",
  ],
  ["第一次进科技公司", "chen-lu", "francer", "emily", "eugene-wang", "wu-kan"],
  [
    "跨团队的工作",
    "ethan-zhu",
    "yu-yizhou",
    "clare",
    "luo-chaoyuan",
    "howard-li",
  ],
  ["从工具到工作习惯", "du-lei", "ya-ge", "zero-liu", "changmaotu", "ryo-lu"],
  [
    "工程师到客户现场",
    "howie-xu",
    "jove-zhong",
    "jiakan-wang",
    "yu-zhou",
    "marco-casalaina",
  ],
  [
    "怎么知道用户真的需要",
    "vivian-wang",
    "tianqiang-liu",
    "lao-mao",
    "he-dongyang",
    "ethan-zheng",
    "chun-xia",
  ],
  [
    "创业公司的钱和增长",
    "wang-ran",
    "zhou-nan",
    "dai-yusen",
    "chen-xiangyu",
    "zhao-yong",
  ],
  ["创业融资", "mengying-li", "lou-yang", "richer", "indigo"],
  ["做副业的成本", "lumitails", "newton", "qinqin", "chen-ran", "yang-fan"],
  ["持续做内容的代价", "terry", "eula", "xiao-lu", "paul", "yang-ying"],
  ["自动化和数据团队", "reynold-xin", "timothy-chan", "riley-shu"],
  ["怎样设计实验", "liu-ruoxi", "vijaye-raji"],
  ["从琐事里看工作的价值", "cadence-gao", "yang-tiannan", "wusu"],
  [
    "从原料到客人",
    "esther-restaurant",
    "chef-miles",
    "leo-union-trading-company",
  ],
  ["给自己的判断定标准", "kevin-chen", "shuchao-bi", "lu-yi"],
  ["一件东西怎么定价", "su", "lulu-shuibei", "xu-hanquan", "liu-jiake"],
];
export const nextTalk: Record<string, [string, string]> = {};
for (const [subject, ...guests] of conversations)
  guests.forEach((slug, i) => {
    nextTalk[slug] = [subject, guests[(i + 1) % guests.length]];
  });

export const caseStudy: Record<string, [string, string]> = {
  "jinjing-liang": [
    "matt-pocock-skill-orca",
    "RoyceLee 同时跑十几个 Orca 任务，卡在了哪一步？",
  ],
  "qu-kai": [
    "matt-pocock-skill-orca",
    "回到实际使用，谁来安排多个任务的先后？",
  ],
  wusu: ["podcast-audio-rescue", "对谈录完以后，立正怎么修复音频？"],
  "liu-jia": [
    "lingolumi-1000",
    "换成英语学习软件，看看开发者怎样处理学习者的反馈。",
  ],
  "du-lei": [
    "ask-lizheng-not-just-a-wrapper",
    "另一个人的资料库怎么变成公开问答？",
  ],
  "devin-dong": [
    "5-voice-to-ai-workflow-ios-app-testflight",
    "试着用一个人亲手做的语音工具，演练一次项目复盘。",
  ],
  "yang-fan": [
    "relay-voice-3",
    "换成独立开发者，看看第一批自然购买是怎么来的。",
  ],
  lumitails: [
    "relay-voice-3",
    "看另一位作者怎样区分产品发布和之后的自然购买。",
  ],
  eula: ["ai-5", "一次视频制作，能留下多少下次还能用的东西？"],
  paul: ["ai-5", "同一套剪辑方法，换到超市门口的广告屏上还管用吗？"],
  terry: ["ai-5", "立正把五次剪辑连起来，记录了哪些手艺越做越快。"],
  "gene-tabach": ["lingolumi-1000", "有了注册量，怎样判断一次改版值不值得？"],
  changmaotu: [
    "5-voice-to-ai-workflow-ios-app-testflight",
    "从自己每天用的语音工作流开始做应用。",
  ],
};
