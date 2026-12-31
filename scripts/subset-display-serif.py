"""Rebuild the landing pages and public subpages' display fonts after pnpm install.

    uv run --with 'fonttools[woff]==4.61.1' scripts/subset-display-serif.py

The WOFF2 files are checked in. Neither the build nor the browser needs Python.
The samples cover Chinese and English display text on desktop and phone,
including the public guest directory. Refresh samples when titles change.
The original Fontsource faces remain next in the CSS stack for changing
names and any other characters outside the samples.

Source: @fontsource/noto-serif-sc 5.3.0, Noto Serif SC (Adobe 2017–2024).
The generated subsets retain the original outlines and are distributed under
SIL OFL 1.1. See client/display-serif/OFL.txt for the bundled license.
"""

import json
from pathlib import Path
from string import ascii_letters, digits

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "node_modules/@fontsource/noto-serif-sc"
OUTPUT = ROOT / "client/display-serif"
TEXT = {
    ("home", 700): (
        ascii_letters
        + digits
        + " \u00a0·’→、一上下与业东个为么义书事二于五享亮人什从们件价会伦但位住何佘佛作你做公关兴"
        "几分刘创别到动十千博历原友变叙合同名后周嘉团在培士复夏多大奈如始孙学宇完定实宾"
        "小尔尚屠工差己师带幕度康开征径徐心怎性想感慧我戴所找技拉接改整文料新无是昶晓晟"
        "最有朋未末本术杜来查栋树样森楠樊次正毕济海消深淳清渊演灭煜理用田登的看真知破硅"
        "磊程突章第系线经统罗老职腾自艺萨董西要认训讯讲评识词话读谷资赚起超距路轮辨过这"
        "通郭都里重钱问队阱院陷雨需韦题魏龙越忙判断哪些，：？"
        "“”。万三也代任内办务发只地帮年建式得德思效教方更确立管继续维网蒙薪表让访课谈贾赞门雷"
    ),
    ("home", 900): (
        " AI。一不东书了事二从代们件会伦佛做兴写出变员复天始孙学小就己带开征怕性想成我文"
        "本来楚次正清点煜用的目真立章第线罗自艺萨表西要课超问院需项，："
        "么人什你到前在度情有此现看程能见让还"
    ),
    ("pages", 700): (
        ascii_letters
        + digits
        + " !$%&()+,-./:;?·×—‘’“”…、。《》「」一万三上下不与业东並个中为主么义之九"
        "也习书买了事二亚些交产享人什介从他付代以们件价任份企众优伙会伦但位住体何作你供便保信修倍候值假"
        "做儿元充先免入全公关其具内再写决准几出分刘创判利别到制刷刻前剪副力功加务动助化区十华单南卡厂厚"
        "原去友双发取变口句另只可台司各合同名后吗否听吸告员呢和咨品响哥哪售商嘉回团国在地场坐坟型培基堂"
        "增士声处备复多大天太奈女她好如始媒子字孙学它宇完宙定宜宝实客家容宾对导小少尔就尾局层展屠工巧差己"
        "市布师希带席帮常干平年应底店度康建开弄式引强当录形影往征很徐得微心快态怎思性总悄悟想意懂戏成我"
        "或战戴户所手找技把抓投折拿持挂指挥换据授掉掘接推提插撞播支放效教数整文料断斯新方无早时明易是普"
        "晶智暂更最月有朋望期本术机条来杨构析架某查标栋样核格档森楠模次款正步歧段每比气求没注津洲活流海"
        "消润涨深清渊港游源演灭炸点炼焦煜爆版玄王现球理生用田电界留略百的目直看真眼着瞬知码研硅确礼社秀私"
        "科积程稿究窺立笔第答策简算管类系累红约级线组细织终绍经结给络统继续维缺网美群老而耶聊职育背能脑"
        "腾自色艺节花荐董虑行表袭裁装西要視见观视觉角解言認識變订认让训讯讲论设访证评识诉试话询该误说请"
        "读课谁谈谓谷负财责质贬购贴费资赚走起超越跃跑跨路转软辅边迁过近还这进远连追退送适逆选這通造道邀"
        "那部都酒酱酷醒里重金钱错键长门问间闻队际限院雅集雨需非靠面音顧项顾顿频题额香验高鲁鸭龙！（），"
        "：；＝？｜"
    ),
    ("pages", 900): (
        ascii_letters
        + digits
        + " %&()-/_·“”、。《》一三上下不与专业东两个中丰为主么义之乌九也书了事二五亚些交产享亲"
        "人什仁介从他付代以们件价份企众会位住体何余作你佩佳保俞倍候值假做僧儿元先光免兔入全公内再冒军冠"
        "冬冯决准几出分刘创利别到制前副力办务动勇勤化区单南博卢去友双反发叔受变句只可台合同名后听吴告员"
        "周和品响哥哪哲唱嘉四团国土在场坐型培填士处复夏多够大天奕好如妮始媒字孙学宇宋完宏定宝实客家容宾"
        "寒对封小少尤就屠岚峰崔工差己已市帆师希带常平序应底开式张录彼征很律徐得德心忠态怎性总情想慧戏成"
        "我战戴户所手才打扣扬批找把抓投折报拉拟拦拿持指换接推提撑放效教敬整文料新方无时旻昊昌明易昕星是"
        "晟晨普晶智曦更最有朋期本朱杆李材杜束杠条来杨杰析果查柯标栋样格桑档梁梦检森楚楠樊模次歌正此步歪"
        "毛水汗汪沈沉法泽洋津测浩海淳清渊游湘湾滢潼灶炸点然煜熊熙爆爷独玄王现珠班球理琪璐生用田界留略登"
        "百的目直省看真瞳知短石码研硅确磊磨社种科积程穆究立站章第简算篇粒系素累红线终绍经结给络继续缇网"
        "罗置羊美群老考聊联胎胞能腾自臻舟色艺节芒苏若茂荐菁董蒙蔚虑虚表西要见视角解詹让训讯讲许访评诉话"
        "该误说请读课谈谷贝质贬费贾资赚走赵起超越足跃路踪转辉辰边迁过还这进远连述追透逐通造道邀那邮邹郑"
        "部郭都酒里重金钟钱链长问队阳陈院除雄雅集雨雷需露面项频颖题餐饮验骤高魏鸭麻龙（），：？"
        "凯曲"
    ),
    ("city", 700): digits + " 亮在城年月正灯的起里",
    ("city", 900): digits + " ,一们在城学座建性我次点线论评赞超院，",
}


def sources(text, weight):
    # Later unicode ranges in Fontsource CSS take precedence where they overlap.
    pending = set(map(ord, text))
    ranges = json.loads((SOURCE / "unicode.json").read_text())
    for part, spec in reversed(ranges.items()):
        points = set()
        for entry in spec.split(","):
            ends = entry[2:].split("-")
            points.update(range(int(ends[0], 16), int(ends[-1], 16) + 1))
        if pending.intersection(points):
            pending -= points
            yield str(SOURCE / "files" / f"noto-serif-sc-{part.strip('[]')}-{weight}-normal.woff2")
    if pending:
        raise ValueError(f"Missing Unicode ranges for {pending}")


for (page, weight), text in TEXT.items():
    parts = list(sources(text, weight))
    font = Merger().merge(parts)
    # Preserve source dates so repeated generation produces identical assets.
    font.recalcTimestamp = False
    with TTFont(parts[0]) as original:
        font["head"].created = original["head"].created
        font["head"].modified = original["head"].modified
    options = subset.Options()
    options.name_IDs = ["*"]
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    missing = set(map(ord, text)).difference(font.getBestCmap())
    if missing:
        raise ValueError(f"Missing glyphs for {missing}")
    family = f"LZ {page.title()} Serif"
    style = "Bold" if weight == 700 else "Black"
    for index, value in {
        1: family,
        2: style,
        3: f"{family} {style}",
        4: f"{family} {style}",
        6: f"{family.replace(' ', '')}-{style}",
        13: (SOURCE / "LICENSE").read_text(),
        16: family,
        17: style,
    }.items():
        font["name"].setName(value, index, 3, 1, 0x409)
    font.flavor = "woff2"
    path = OUTPUT / f"{page}-{weight}.woff2"
    font.save(path)
    print(path.name, len(font.getBestCmap()), "glyphs,", path.stat().st_size, "bytes")
