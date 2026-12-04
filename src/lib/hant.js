/**
 * Is this text free of Simplified Chinese? (v7)
 *
 * Everything the model writes is asked for in Traditional Chinese and nearly
 * always is. "Nearly" is not good enough for text that goes in front of a
 * learner in Taiwan as teaching material, so generated text is checked: these
 * are common characters whose simplified form is a different codepoint from
 * the traditional one. One of them in a line means the line is discarded and
 * asked for again (build) or simply not shown (the tutor's note).
 *
 * Deliberately conservative: only characters that do not occur in Traditional
 * text as written in Taiwan. (划, 干, 几, 据, 骨, 晒, 范 were on the list once and are not:
 * 划算, 干擾, 茶几, 拮据, 骨頭, 防晒, 范先生.)
 */
const SIMPLIFIED = '们这说为么来时会学习个对没过还让记词语应该问题听认识选择写读错误简单发现样经动点间关无从当与国实话请谢变边远进运开头东车长门见贝页马鱼鸟龙书买卖带师节张弹强归录总战栏标极树桥机权条术构汉汇决况净减凉击则刚创别办务劳势区医华协卫历厉压县参双叙号叹吗启员呜响哑唤啰喷团园围图圆场坏块坚垫声处备复够夹夺奋奖妇妈娱婴孙宁宝宠审宪宫宽宾寻导寿将尔尘尝层属岁岛岭岗峡币帅帐帮幂并广庄庆库庙废异弃彻径忆态怀怜恋恶悦悬惊惧惨惯愤愿戏户扑执扩扫扬抚抢护报担拟拢拣挂挥损捡换掷摄摆摇撑敌数斋断旧显晓晕暂杀杂档梦检楼横欢欧歼毁毕气沟沪泪洁浅济浓涛润涨渐渔湾湿溃滚满滞潜灭灯灵灾灿炉炼烂烦烧热爱爷牵牺状犹独猎猪猫献环琐电画畅疗疯痒盐监盖盘着矿码砖础硕确礼祸离种称积稳穷窃窍窝竞笔笼筑签类粮红级纪纯纲纳纵纷纸纹纺线组细织终绍结绕绘给络统绝继绩绪续维绵综缓编缘缩网罗罚罢职联聪肃肠肤胁胜胶脏脑脚脱脸腾舰艺芦苏苹茎荐荣药莲获营萧萨蓝虑虫虽蚀补装观规视览觉誉计订讨训议讯讲讳讶许论访设证评诉诊译试诗诚诞详诸诺课谁调谈谊谋谓谨谱负贡财责贤败货质贩贪贫购贯贱贴贵贷贸费贺赏赔赖赚赛赞赠赵趋跃践轨转轮软轰轻载较辅辆辈辉输辞达迁违连迟适逊递逻遗邮邻郑酱释钟钢钥钱铁银键锦锻镇镜闪闭闯闲闷闹闻阅队阳阴阵阶际陆陈险随隐隶难雾静顶顷项顺须顾顿预领频颜额风飞饥饭饮饰饱饼馆驱驶验骂骗鲜鸡麦黄齐齿'
const SET = new Set(SIMPLIFIED)

/** The first simplified character found, or ''. */
export function simplifiedIn (text) {
  for (const ch of String(text || '')) if (SET.has(ch)) return ch
  return ''
}
export const isHant = text => !simplifiedIn(text)
