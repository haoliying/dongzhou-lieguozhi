/* ============================================================
   《东周列国志 · 天下》 数据层
   人物、城池、邦国皆取自冯梦龙《东周列国志》
   ============================================================ */

const STATES = {
  zhou: {name:'周',   full:'周王室', color:'#c8a02c', ruler:'周襄王', capital:'luoyi',  diff:'危', desc:'王室东迁，号令不行，然天下犹尊周礼。若能挟天子以令诸侯，霸业可成。'},
  jin:  {name:'晋',   full:'晋国',   color:'#5d7fa6', ruler:'晋文公', capital:'jiang',  diff:'强', desc:'表里山河，兵甲雄厚。文公流亡十九年而归国，狐赵先魏皆一时之杰。'},
  chu:  {name:'楚',   full:'楚国',   color:'#96606f', ruler:'楚庄王', capital:'ying',   diff:'强', desc:'地广人众，问鼎中原。子玉刚勇，孙叔敖贤能，江汉之兵甲冠于南国。'},
  qi:   {name:'齐',   full:'齐国',   color:'#4f8163', ruler:'齐桓公', capital:'linzi',  diff:'强', desc:'太公之后，鱼盐之利甲天下。管仲相桓公，九合诸侯，一匡天下。'},
  qin:  {name:'秦',   full:'秦国',   color:'#a97b3c', ruler:'秦穆公', capital:'yong',   diff:'强', desc:'僻处西陲，与戎狄杂处。穆公得百里奚、蹇叔，遂霸西戎，东窥中原。'},
  wu:   {name:'吴',   full:'吴国',   color:'#3f7f7b', ruler:'吴王阖闾', capital:'gusu', diff:'中', desc:'东南水乡，自寿梦始通中国。阖闾用伍子胥、孙武，破楚入郢，威震诸侯。'},
  yue:  {name:'越',   full:'越国',   color:'#61703f', ruler:'越王勾践', capital:'kuaiji', diff:'中', desc:'断发文身之地。勾践卧薪尝胆，用范蠡、文种，终灭强吴，横行江淮。'},
  zheng:{name:'郑',   full:'郑国',   color:'#b3723f', ruler:'郑庄公', capital:'xinzheng', diff:'中', desc:'处天下之中，四战之地。庄公小霸，祭足多谋，然介于晋楚之间，左右为难。'},
  song: {name:'宋',   full:'宋国',   color:'#954e40', ruler:'宋襄公', capital:'shangqiu', diff:'中', desc:'殷商之后，公爵之尊。襄公好仁义而昧于大势，泓水之败可为殷鉴。'},
  lu:   {name:'鲁',   full:'鲁国',   color:'#80664a', ruler:'鲁庄公', capital:'qufu',  diff:'弱', desc:'周公之封，礼乐所在。曹刿长勺败齐，然国小力薄，难与大国争衡。'},
  wei:  {name:'卫',   full:'卫国',   color:'#54607f', ruler:'卫文公', capital:'chaoge', diff:'弱', desc:'康叔之后，尝为狄人所迫。文公勤俭兴国，石碏大义灭亲。'},
  yan:  {name:'燕',   full:'燕国',   color:'#70707f', ruler:'燕昭王', capital:'ji',   diff:'弱', desc:'召公之封，僻处北鄙。昭王筑黄金台招贤，乐毅下齐七十余城。'},
  guo:  {name:'虢',   full:'虢国',   color:'#8d7d58', ruler:'虢公丑', capital:'shangyang', diff:'小', desc:'王畿北屏，恃险而骄。晋献公假途灭虢，唇亡齿寒之训在焉。'},
  yu:   {name:'虞',   full:'虞国',   color:'#79895f', ruler:'虞公',   capital:'yucheng', diff:'小', desc:'太伯之后，与虢相邻。虞公贪璧马之赂，假道于晋，遂至亡国。'},
  ju:   {name:'莒',   full:'莒国',   color:'#63778a', ruler:'莒子',   capital:'jucheng', diff:'小', desc:'东夷小国，与齐鲁为邻。昔齐桓公出奔，尝寓于莒。'},
  cao:  {name:'曹',   full:'曹国',   color:'#8c6c59', ruler:'曹共公', capital:'taoqiu', diff:'小', desc:'曹叔振铎之后，国微而处冲要。共公窥重耳骈胁，几招兵祸。'},
  chen: {name:'陈',   full:'陈国',   color:'#7c6a8c', ruler:'陈灵公', capital:'wanqiu', diff:'小', desc:'舜后之封，近于楚。灵公荒淫，夏征舒弑之，楚遂县陈。'},
  cai:  {name:'蔡',   full:'蔡国',   color:'#698a79', ruler:'蔡哀侯', capital:'shangcai', diff:'小', desc:'蔡叔之后，与楚为邻。哀侯戏息妫，终启楚祸。'}
};

/* 城池：坐标为舆图坐标（1000 x 1200），label 为城名方位 */
const CITY_DEFS = [
  {id:'ji',      name:'蓟',   state:'yan',  x:640,y:100, label:'up',
   pop:36,farm:50,com:40,wall:70,troops:8000,gold:1300,food:16000,
   note:'召公封地，北鄙雄镇'},
  {id:'linzi',   name:'临淄', state:'qi',   x:760,y:300, label:'up',
   pop:58,farm:58,com:72,wall:80,troops:12000,gold:2400,food:24000,
   note:'齐之都，鱼盐辐辏' },
  {id:'jimo',    name:'即墨', state:'qi',   x:880,y:380, label:'down',
   pop:34,farm:55,com:50,wall:55,troops:5000,gold:1100,food:12000,
   note:'胶东坚城'},
  {id:'pingyin', name:'平阴', state:'qi',   x:690,y:340, label:'left',
   pop:30,farm:50,com:42,wall:65,troops:5500,gold:1000,food:11000,
   note:'齐之西境，防晋之冲'},
  {id:'jucheng', name:'莒',   state:'ju',   x:840,y:480, label:'down',
   pop:24,farm:48,com:35,wall:55,troops:4000,gold:800,food:9000,
   note:'东夷小国，齐桓寓居'},
  {id:'chaoge',  name:'朝歌', state:'wei',  x:555,y:315, label:'down',
   pop:40,farm:52,com:48,wall:65,troops:7000,gold:1200,food:15000,
   note:'卫之故都，康叔遗风'},
  {id:'jiang',   name:'绛',   state:'jin',  x:395,y:240, label:'left',
   pop:52,farm:60,com:55,wall:85,troops:12000,gold:2000,food:24000,
   note:'晋之都，表里山河'},
  {id:'quwo',    name:'曲沃', state:'jin',  x:430,y:315, label:'down',
   pop:38,farm:55,com:45,wall:65,troops:6500,gold:1300,food:15000,
   note:'晋之旧邑，武公所兴'},
  {id:'pu',      name:'蒲',   state:'jin',  x:330,y:190, label:'left',
   pop:30,farm:50,com:38,wall:55,troops:4500,gold:900,food:11000,
   note:'重耳出亡所守'},
  {id:'qu',      name:'屈',   state:'jin',  x:285,y:300, label:'left',
   pop:26,farm:46,com:34,wall:50,troops:4000,gold:800,food:10000,
   note:'晋之西鄙，近于戎狄'},
  {id:'shangyang',name:'上阳',state:'guo',  x:320,y:430, label:'left',
   pop:24,farm:45,com:35,wall:65,troops:4000,gold:800,food:9000,
   note:'虢都，王畿北屏'},
  {id:'yucheng', name:'虞',   state:'yu',   x:390,y:450, label:'up',
   pop:20,farm:46,com:30,wall:45,troops:3000,gold:600,food:8000,
   note:'唇亡齿寒之虞'},
  {id:'luoyi',   name:'洛邑', state:'zhou', x:480,y:470, label:'up',
   pop:50,farm:48,com:62,wall:75,troops:7000,gold:1800,food:16000,
   note:'王城，天下共主所居'},
  {id:'hulao',   name:'虎牢', state:'zheng',x:545,y:500, label:'up',
   pop:22,farm:42,com:32,wall:80,troops:4000,gold:700,food:8000,
   note:'天下险关，一夫当关'},
  {id:'xinzheng',name:'新郑', state:'zheng',x:590,y:565, label:'down',
   pop:42,farm:55,com:58,wall:70,troops:9000,gold:1600,food:18000,
   note:'郑之都，天下之中'},
  {id:'yong',    name:'雍',   state:'qin',  x:195,y:430, label:'left',
   pop:45,farm:58,com:45,wall:80,troops:11000,gold:1800,food:22000,
   note:'秦之都，岐丰故地'},
  {id:'qishan',  name:'岐',   state:'qin',  x:235,y:380, label:'up',
   pop:32,farm:55,com:36,wall:55,troops:5000,gold:1000,food:12000,
   note:'周室龙兴之地'},
  {id:'jingyang',name:'泾阳', state:'qin',  x:165,y:345, label:'up',
   pop:28,farm:50,com:32,wall:50,troops:4500,gold:900,food:11000,
   note:'泾水之阳，戎马之地'},
  {id:'qufu',    name:'曲阜', state:'lu',   x:725,y:470, label:'down',
   pop:38,farm:55,com:45,wall:65,troops:6500,gold:1300,food:14000,
   note:'周公之封，礼乐之邦'},
  {id:'shangqiu',name:'商丘', state:'song', x:655,y:595, label:'down',
   pop:40,farm:55,com:50,wall:68,troops:7500,gold:1400,food:16000,
   note:'宋之都，殷商故墟'},
  {id:'taoqiu',  name:'陶丘', state:'cao',  x:660,y:530, label:'right',
   pop:24,farm:50,com:38,wall:50,troops:3500,gold:800,food:9000,
   note:'曹都，居宋鲁之间'},
  {id:'wanqiu',  name:'宛丘', state:'chen', x:610,y:680, label:'down',
   pop:30,farm:52,com:38,wall:55,troops:4500,gold:900,food:11000,
   note:'陈都，舜后之封'},
  {id:'shangcai',name:'上蔡', state:'cai',  x:585,y:765, label:'right',
   pop:26,farm:48,com:34,wall:55,troops:4000,gold:800,food:10000,
   note:'蔡都，近楚而畏楚'},
  {id:'wan',     name:'宛',   state:'chu',  x:490,y:700, label:'left',
   pop:34,farm:55,com:40,wall:60,troops:5500,gold:1100,food:13000,
   note:'申吕故地，楚之北门'},
  {id:'sui',     name:'随',   state:'chu',  x:520,y:800, label:'down',
   pop:22,farm:46,com:32,wall:50,troops:3500,gold:700,food:8000,
   note:'汉东小国，为楚所并'},
  {id:'ying',    name:'郢',   state:'chu',  x:430,y:860, label:'left',
   pop:56,farm:60,com:55,wall:82,troops:12000,gold:2200,food:24000,
   note:'楚之都，江汉雄都'},
  {id:'gusu',    name:'姑苏', state:'wu',   x:790,y:745, label:'up',
   pop:44,farm:52,com:55,wall:72,troops:9000,gold:1600,food:18000,
   note:'吴之都，水乡雄城'},
  {id:'kuaiji',  name:'会稽', state:'yue',  x:810,y:860, label:'right',
   pop:36,farm:50,com:44,wall:65,troops:7500,gold:1300,food:15000,
   note:'越之都，卧薪尝胆之地'}
];

/* 舆图连边（无向） */
const EDGES = [
  ['ji','linzi'],['ji','chaoge'],['ji','jiang'],
  ['linzi','pingyin'],['linzi','jimo'],['linzi','jucheng'],['linzi','qufu'],
  ['jimo','jucheng'],
  ['pingyin','chaoge'],['pingyin','qufu'],
  ['jucheng','qufu'],
  ['chaoge','jiang'],['chaoge','shangqiu'],['chaoge','hulao'],
  ['jiang','quwo'],['jiang','pu'],['jiang','qu'],['jiang','shangyang'],
  ['quwo','pu'],['quwo','luoyi'],['quwo','shangyang'],['quwo','yucheng'],
  ['pu','qu'],['pu','jingyang'],
  ['qu','jingyang'],
  ['jingyang','yong'],['jingyang','qishan'],
  ['qishan','yong'],
  ['yong','shangyang'],
  ['shangyang','yucheng'],['shangyang','luoyi'],
  ['yucheng','luoyi'],
  ['luoyi','hulao'],['luoyi','xinzheng'],
  ['hulao','xinzheng'],
  ['xinzheng','shangqiu'],['xinzheng','wanqiu'],['xinzheng','qufu'],
  ['qufu','shangqiu'],['qufu','taoqiu'],
  ['shangqiu','taoqiu'],['shangqiu','wanqiu'],
  ['taoqiu','wanqiu'],
  ['wanqiu','shangcai'],['wanqiu','wan'],
  ['shangcai','wan'],['shangcai','gusu'],
  ['wan','sui'],['wan','ying'],
  ['sui','ying'],['sui','gusu'],
  ['ying','kuaiji'],
  ['gusu','kuaiji']
];

/* 技能表：econ 收入，atk/def 战斗，duel 单挑，plot 计略，dip 外交，recruit 征兵/招降，order 民心 */
const SKILLS = {
  '富国':{econGold:1.35, dev:1.2, desc:'管内政，仓廪充实。金收入+35%，内政效果+20%'},
  '商圣':{econGold:1.30, econFood:1.10, desc:'陶朱之术。金收入+30%，粮收入+10%'},
  '治水':{econFood:1.30, order:1.10, desc:'兴修水利。粮收入+30%，民心增长+10%'},
  '治粟':{econFood:1.25, desc:'积粟练兵。粮收入+25%'},
  '相秦':{econGold:1.15, econFood:1.15, dev:1.15, desc:'五羖大夫之政。金粮收入+15%'},
  '农事':{econFood:1.20, desc:'劝课农桑。粮收入+20%'},
  '兵法':{atk:1.35, def:1.30, desc:'兵者诡道。攻防+30%'},
  '诡道':{atk:1.28, desc:'兵不厌诈。攻击+28%'},
  '神射':{duel:18, def:1.15, desc:'百步穿杨。单挑+18，守城+15%'},
  '猛将':{duel:22, atk:1.10, desc:'万人之敌。单挑+22，攻击+10%'},
  '长勺':{def:1.40, desc:'一鼓作气。守城+40%'},
  '司马':{def:1.32, desc:'穰苴之法。守城+32%'},
  '连城':{atk:1.15, siege:1.25, desc:'下齐七十城。攻击+15%，攻城+25%'},
  '复仇':{atk:1.30, vs:'chu', desc:'鞭尸之恨。对楚作战+30%'},
  '尊王':{prestige:2, dip:8, desc:'尊王攘夷。每回合声望+2，外交+8'},
  '霸业':{prestige:1, order:1.15, desc:'雄才大略。声望+1，民心+15%'},
  '天子':{dip:15, prestige:1, desc:'天下共主。外交+15'},
  '说客':{plot:1.35, dip:12, desc:'三寸不烂之舌。计略+35%，外交+12'},
  '谋主':{plot:1.28, desc:'运筹帷幄。计略+28%'},
  '知人':{recruit:1.25, dip:5, desc:'伯乐之明。招降+25%'},
  '招贤':{recruit:1.30, desc:'黄金台招贤。招降+30%'},
  '谏臣':{order:1.30, desc:'犯颜直谏。民心+30%'},
  '铸刑':{order:1.35, econGold:1.10, desc:'铸刑书以治民。民心+35%，金+10%'},
  '老谋':{plot:1.20, def:1.08, desc:'老成谋国。计略+20%'},
  '忍辱':{def:1.28, order:1.10, desc:'卧薪尝胆。守城+28%，民心+10%'},
  '励兵':{recruit:1.25, atk:1.05, desc:'练兵于姑苏。征兵+25%'},
  '骄兵':{atk:1.22, order:0.85, desc:'黄池之会。攻击+22%，民心-15%'},
  '仁义':{order:1.25, atk:0.90, desc:'蠢猪式仁义。民心+25%，攻击-10%'},
  '忠义':{loyal:true, desc:'割股奉君，至死不去'},
  '大义':{loyal:true, desc:'大义灭亲，忠心不二'},
  '忠贞':{loyal:true, desc:'忠贞不贰'},
  '佞幸':{econGold:1.05, loyal:-15, desc:'善媚上意，忠诚难保'},
  '贪贿':{econGold:1.08, loyal:-20, desc:'贪财好货，易为利诱'},
  '构陷':{plot:1.25, loyal:-20, desc:'谗言构陷，包藏祸心'},
  '弑君':{atk:1.08, loyal:-25, desc:'心狠手辣，忠诚极低'},
  '乱政':{loyal:-20, desc:'庆父不死，鲁难未已'},
  '刚愎':{atk:1.18, def:0.90, desc:'刚而无礼。攻击+18%，守城-10%'},
  '勇进':{atk:1.16, def:0.95, desc:'勇则勇矣，轻敌冒进'},
  '西戎':{atk:1.12, recruit:1.10, desc:'霸西戎。攻击+12%，征兵+10%'},
  '戎策':{plot:1.12, atk:1.05, desc:'熟知戎情。计略+12%'},
  '问鼎':{atk:1.10, prestige:1, desc:'问鼎中原。攻击+10%，声望+1'},
  '好龙':{order:1.15, dip:5, desc:'叶公好龙，然善抚民'},
  '辅政':{order:1.10, dev:1.10, desc:'季友辅政，鲁国以安'},
  '弭兵':{dip:12, desc:'弭兵之会。外交+12'},
  '勤俭':{econGold:1.12, order:1.08, desc:'卫文公勤俭兴国'},
  '愚忠':{loyal:true, desc:'邦有道如矢，邦无道如矢'},
  '老成':{def:1.10, plot:1.10, desc:'老成持重'},
  '辩才':{dip:10, plot:1.10, desc:'王孙满对楚子'},
  '先知':{plot:1.15, def:1.10, desc:'宫之奇谏假道，先知先觉'},
  '骁勇':{duel:12, atk:1.08, desc:'斗越椒之勇'},
  '直谏':{order:1.10, dip:5, desc:'伍举直谏'},
  '抚民':{order:1.20, desc:'沈诸梁抚定方城'},
  '守礼':{order:1.10, desc:'鲁秉周礼'},
  '孝勇':{duel:14, desc:'颍考叔纯孝，亦勇'},
  '掘地':{dip:10, plot:1.10, desc:'掘地见母，权谋机变'},
  '中军':{atk:1.10, def:1.10, desc:'荀林父将中军'},
  '治军':{atk:1.08, def:1.15, desc:'士会治军有法'},
  '耕战':{econFood:1.12, atk:1.05, desc:'郤缺耕战并重'},
  '执政':{econGold:1.10, order:1.10, desc:'赵盾执政，专国柄'},
  '让贤':{order:1.12, dev:1.10, desc:'赵衰让贤'},
  '尊贤':{recruit:1.15, order:1.10, desc:'礼贤下士'}
};

/* 武将：stat 均为 1-100 */
const GENERAL_DEFS = [
  /* 晋 */
  {name:'晋文公', state:'jin', city:'jiang', lead:80,war:64,int:86,pol:90, skill:'霸业', bio:'名重耳，流亡十九年，六十二岁归国。城濮一战，退避三舍而霸诸侯。'},
  {name:'狐偃',   state:'jin', city:'jiang', lead:74,war:58,int:93,pol:91, skill:'谋主', bio:'字子犯，文公舅氏。从亡十九年，教文公以信义取霸。'},
  {name:'先轸',   state:'jin', city:'jiang', lead:96,war:82,int:91,pol:72, skill:'诡道', bio:'晋之中军元帅。城濮设奇，崤山全歼秦师，免胄入狄而死。'},
  {name:'介子推', state:'jin', city:'jiang', lead:46,war:42,int:82,pol:86, skill:'忠义', bio:'割股啖君，不言禄，隐于绵山。文公焚山求之，终不出。'},
  {name:'赵衰',   state:'jin', city:'quwo',  lead:71,war:52,int:89,pol:94, skill:'让贤', bio:'字子余，从亡之臣。谦让不争，佐文公成霸业。'},
  {name:'魏犨',   state:'jin', city:'quwo',  lead:82,war:96,int:42,pol:32, skill:'猛将', bio:'毕万之后，力举千钧。城濮之战，距跃曲踊以报君。'},
  {name:'士会',   state:'jin', city:'pu',    lead:81,war:66,int:86,pol:89, skill:'治军', bio:'字季，随武子。奔秦而复归，晋国之盗逃奔于秦。'},
  {name:'荀林父', state:'jin', city:'qu',    lead:83,war:72,int:79,pol:81, skill:'中军', bio:'字伯，中行氏之祖。邲之战败于楚，然能自省。'},
  {name:'赵盾',   state:'jin', city:'quwo',  lead:81,war:67,int:87,pol:91, skill:'执政', bio:'赵宣子，专晋国政二十载。董狐直笔“赵盾弑其君”。'},
  {name:'屠岸贾', state:'jin', city:'jiang', lead:56,war:61,int:81,pol:52, skill:'构陷', bio:'晋灵公宠臣。构陷赵氏，几灭其族，卒为赵武所诛。'},

  /* 齐 */
  {name:'齐桓公', state:'qi', city:'linzi', lead:76,war:62,int:83,pol:86, skill:'尊王', bio:'名小白，中箭装死夺国。用管仲，九合诸侯，一匡天下。'},
  {name:'管仲',   state:'qi', city:'linzi', lead:79,war:52,int:99,pol:99, skill:'富国', bio:'名夷吾，射钩之仇而相桓公。通货积财，作内政而寄军令。'},
  {name:'鲍叔牙', state:'qi', city:'linzi', lead:71,war:56,int:86,pol:91, skill:'知人', bio:'荐管仲于桓公，甘居其下。天下不多管仲之贤而多鲍叔能知人。'},
  {name:'隰朋',   state:'qi', city:'linzi', lead:66,war:46,int:86,pol:89, skill:'知人', bio:'齐之贤大夫，与管仲并称。使于四方，不辱君命。'},
  {name:'易牙',   state:'qi', city:'linzi', lead:22,war:52,int:62,pol:58, skill:'佞幸', bio:'烹子以媚桓公。桓公尸虫出户，易牙竖刁乱齐。'},
  {name:'晏婴',   state:'qi', city:'jimo',  lead:56,war:32,int:96,pol:97, skill:'谏臣', bio:'晏平仲，身不满五尺而贤名满天下。使楚，不辱使命。'},
  {name:'宁戚',   state:'qi', city:'jimo',  lead:61,war:51,int:81,pol:86, skill:'农事', bio:'饭牛而歌，桓公举为大夫。齐国农事之兴，多得其力。'},
  {name:'田穰苴', state:'qi', city:'pingyin',lead:93,war:79,int:86,pol:71, skill:'司马', bio:'斩庄贾以立威，燕晋之师不战而退。著《司马法》。'},

  /* 秦 */
  {name:'秦穆公', state:'qin', city:'yong',   lead:78,war:64,int:86,pol:89, skill:'西戎', bio:'名任好，五羖羊皮赎百里奚。崤之败而作《秦誓》，终霸西戎。'},
  {name:'百里奚', state:'qin', city:'yong',   lead:71,war:42,int:96,pol:98, skill:'相秦', bio:'五羖大夫，年七十而相秦。谋无不当，举必有功。'},
  {name:'蹇叔',   state:'qin', city:'yong',   lead:66,war:41,int:93,pol:91, skill:'老成', bio:'百里奚之友。哭师崤山，预言秦师之败。'},
  {name:'由余',   state:'qin', city:'qishan', lead:76,war:66,int:89,pol:81, skill:'戎策', bio:'本晋人，亡入戎。穆公以女乐夺其志，遂霸西戎。'},
  {name:'西乞术', state:'qin', city:'qishan', lead:77,war:79,int:69,pol:53, skill:'勇进', bio:'秦之三帅之一，崤山败绩，孟明视同辱。'},
  {name:'孟明视', state:'qin', city:'jingyang',lead:86,war:83,int:71,pol:56,skill:'勇进', bio:'百里奚之子。三败于晋，焚舟济河，终雪崤山之耻。'},
  {name:'白乙丙', state:'qin', city:'jingyang',lead:79,war:81,int:66,pol:51,skill:'勇进', bio:'秦之三帅之一，随孟明视伐郑，袭滑而还。'},

  /* 楚 */
  {name:'楚庄王', state:'chu', city:'ying', lead:82,war:66,int:89,pol:88, skill:'问鼎', bio:'名旅，三年不鸣，一鸣惊人。问鼎中原，邲之战大败晋师。'},
  {name:'孙叔敖', state:'chu', city:'ying', lead:71,war:42,int:93,pol:99, skill:'治水', bio:'蒍氏之裔，相楚三月而国大治。芍陂灌田，民赖其利。'},
  {name:'养由基', state:'chu', city:'ying', lead:79,war:91,int:61,pol:41, skill:'神射', bio:'百步穿杨，箭无虚发。鄢陵之战死于乱箭。'},
  {name:'成得臣', state:'chu', city:'wan',  lead:89,war:86,int:71,pol:56, skill:'刚愎', bio:'字子玉，楚之令尹。城濮战败，自刎于连谷。'},
  {name:'斗越椒', state:'chu', city:'wan',  lead:83,war:89,int:66,pol:51, skill:'骁勇', bio:'斗氏之族，狼子野心。清河桥之役，为养由基一箭射杀。'},
  {name:'伍举',   state:'chu', city:'sui',  lead:71,war:56,int:86,pol:86, skill:'直谏', bio:'伍子胥之祖。以“三年不鸣”之隐谏庄王。'},
  {name:'沈诸梁', state:'chu', city:'sui',  lead:76,war:66,int:83,pol:86, skill:'好龙', bio:'叶公，字子高。平定白公胜之乱，楚赖以安。'},

  /* 吴 */
  {name:'吴王阖闾',state:'wu', city:'gusu', lead:83,war:76,int:83,pol:81, skill:'励兵', bio:'名光，刺杀王僚而自立。用孙武伍员，五战入郢。'},
  {name:'孙武',   state:'wu', city:'gusu',  lead:98,war:81,int:99,pol:76, skill:'兵法', bio:'齐人，以《兵法》十三篇见吴王。勒兵斩美姬，西破强楚。'},
  {name:'伍子胥', state:'wu', city:'gusu',  lead:89,war:83,int:93,pol:81, skill:'复仇', bio:'名员，父兄死于楚。鞭平王之尸，掘墓三百。后为夫差所赐死。'},
  {name:'专诸',   state:'wu', city:'gusu',  lead:41,war:89,int:56,pol:31, skill:'猛将', bio:'鱼肠剑藏于炙鱼，刺王僚于席上，身死而公子光立。'},
  {name:'夫差',   state:'wu', city:'gusu',  lead:81,war:79,int:71,pol:61, skill:'骄兵', bio:'阖闾之子。黄池争霸，终为勾践所灭，求为甬东君而不得。'},
  {name:'伯嚭',   state:'wu', city:'gusu',  lead:56,war:51,int:71,pol:66, skill:'贪贿', bio:'楚之亡臣，贪财好色。受越赂，谗杀伍子胥。'},

  /* 越 */
  {name:'越王勾践',state:'yue',city:'kuaiji',lead:76,war:61,int:86,pol:83, skill:'忍辱', bio:'会稽之败，卑辞厚礼以事吴。卧薪尝胆，十年生聚，终灭吴。'},
  {name:'范蠡',   state:'yue', city:'kuaiji',lead:71,war:46,int:97,pol:97, skill:'商圣', bio:'字少伯，事勾践二十余年。灭吴后泛舟五湖，三致千金。'},
  {name:'文种',   state:'yue', city:'kuaiji',lead:69,war:41,int:91,pol:93, skill:'治粟', bio:'字子禽，献伐吴七术。功成不退，为勾践赐剑而死。'},
  {name:'诸稽郢', state:'yue', city:'kuaiji',lead:66,war:61,int:76,pol:71, skill:'直谏', bio:'越大夫，使吴乞和，卑辞以骄夫差。'},

  /* 郑 */
  {name:'郑庄公', state:'zheng', city:'xinzheng', lead:86,war:71,int:91,pol:86, skill:'掘地', bio:'名寤生，克段于鄢。繻葛之战，射王中肩，郑国小霸。'},
  {name:'祭足',   state:'zheng', city:'xinzheng', lead:73,war:56,int:89,pol:86, skill:'老谋', bio:'字仲，郑之老臣。历事五君，权倾朝野。'},
  {name:'子产',   state:'zheng', city:'xinzheng', lead:61,war:31,int:91,pol:98, skill:'铸刑', bio:'公孙侨，铸刑书于鼎。为政宽猛相济，孔子称其“惠人”。'},
  {name:'烛之武', state:'zheng', city:'xinzheng', lead:46,war:26,int:93,pol:89, skill:'说客', bio:'夜缒而出，说秦伯退师。一言而存郑国。'},
  {name:'颍考叔', state:'zheng', city:'hulao', lead:71,war:79,int:71,pol:66, skill:'孝勇', bio:'掘地及泉，隧而见母。登许城，为子都暗箭所伤。'},
  {name:'高渠弥', state:'zheng', city:'hulao', lead:66,war:71,int:61,pol:46, skill:'弑君', bio:'郑之权臣，射杀颍考叔，又弑昭公。'},

  /* 宋 */
  {name:'宋襄公', state:'song', city:'shangqiu', lead:61,war:51,int:61,pol:66, skill:'仁义', bio:'名兹甫，泓水之战不鼓不成列，大败于楚，伤股而卒。'},
  {name:'目夷',   state:'song', city:'shangqiu', lead:66,war:56,int:89,pol:81, skill:'直谏', bio:'字子鱼，襄公庶兄。谏勿与楚争盟，不听。'},
  {name:'华元',   state:'song', city:'shangqiu', lead:76,war:66,int:79,pol:81, skill:'弭兵', bio:'宋之执政，夜入楚营劫子反，遂成弭兵之会。'},

  /* 鲁 */
  {name:'鲁庄公', state:'lu', city:'qufu', lead:66,war:56,int:71,pol:73, skill:'守礼', bio:'名同，鲁桓公之子。长勺之战用曹刿，败齐师。'},
  {name:'曹刿',   state:'lu', city:'qufu', lead:81,war:66,int:86,pol:61, skill:'长勺', bio:'布衣论战，“一鼓作气，再而衰，三而竭”。'},
  {name:'季友',   state:'lu', city:'qufu', lead:69,war:56,int:81,pol:86, skill:'辅政', bio:'鲁之贤公子，酖叔牙，诛庆父，鲁难乃已。'},
  {name:'庆父',   state:'lu', city:'qufu', lead:61,war:66,int:66,pol:46, skill:'乱政', bio:'“庆父不死，鲁难未已”。连弑二君，终自缢。'},

  /* 卫 */
  {name:'卫文公', state:'wei', city:'chaoge', lead:66,war:56,int:76,pol:81, skill:'勤俭', bio:'名毁，卫为狄灭而寄居楚丘。大布之衣，大帛之冠，卫以复兴。'},
  {name:'石碏',   state:'wei', city:'chaoge', lead:61,war:51,int:86,pol:86, skill:'大义', bio:'卫之老臣。子石厚助州吁弑君，碏设计诛之，大义灭亲。'},
  {name:'宁俞',   state:'wei', city:'chaoge', lead:56,war:41,int:89,pol:86, skill:'愚忠', bio:'宁武子，邦有道则知，邦无道则愚。'},

  /* 燕 */
  {name:'燕昭王', state:'yan', city:'ji', lead:69,war:56,int:81,pol:86, skill:'招贤', bio:'名职，筑黄金台，卑身厚币以招贤者。乐毅自魏往，燕遂强。'},
  {name:'乐毅',   state:'yan', city:'ji', lead:96,war:76,int:93,pol:81, skill:'连城', bio:'自魏使燕，合五国之兵伐齐，下七十余城，唯莒、即墨不下。'},
  {name:'剧辛',   state:'yan', city:'ji', lead:71,war:61,int:79,pol:71, skill:'治军', bio:'燕之宿将，与乐毅共伐齐。'},

  /* 周 */
  {name:'周襄王', state:'zhou', city:'luoyi', lead:51,war:31,int:66,pol:71, skill:'天子', bio:'名郑，东周天子。齐桓公尊王攘夷，襄王赐胙命为伯。'},
  {name:'王孙满', state:'zhou', city:'luoyi', lead:56,war:36,int:89,pol:81, skill:'辩才', bio:'楚子问鼎轻重，对曰“在德不在鼎”。'},
  {name:'周公黑肩',state:'zhou',city:'luoyi', lead:61,war:56,int:76,pol:79, skill:'辅政', bio:'周之卿士，执政于王畿。'},

  /* 小国 */
  {name:'虢公丑', state:'guo', city:'shangyang', lead:56,war:51,int:56,pol:51, skill:'骁勇', bio:'虢国之君，恃险而骄，为晋所灭。'},
  {name:'舟之侨', state:'guo', city:'shangyang', lead:61,war:66,int:61,pol:56, skill:'治军', bio:'虢之大夫，知虢将亡，奔晋。'},
  {name:'虞公',   state:'yu',  city:'yucheng', lead:41,war:36,int:41,pol:46, skill:'贪贿', bio:'贪晋之屈产之乘、垂棘之璧，假道灭虢，旋为晋所灭。'},
  {name:'宫之奇', state:'yu',  city:'yucheng', lead:56,war:36,int:89,pol:81, skill:'先知', bio:'谏虞公“唇亡齿寒”，不听，遂率族去虞。'},
  {name:'莒子',   state:'ju',  city:'jucheng', lead:56,war:56,int:56,pol:61, skill:'守礼', bio:'莒国之君，东夷小国，尝纳齐桓公。'},
  {name:'曹共公', state:'cao', city:'taoqiu',  lead:46,war:41,int:51,pol:51, skill:'骄兵', bio:'窥重耳骈胁，无礼于晋，几致灭亡。'},
  {name:'陈灵公', state:'chen',city:'wanqiu',  lead:41,war:36,int:46,pol:51, skill:'乱政', bio:'与夏姬淫乱，为夏征舒射杀。'},
  {name:'夏征舒', state:'chen',city:'wanqiu',  lead:61,war:66,int:56,pol:41, skill:'骁勇', bio:'夏姬之子，弑陈灵公，楚庄王遂县陈。'},
  {name:'蔡哀侯', state:'cai', city:'shangcai',lead:46,war:41,int:56,pol:51, skill:'乱政', bio:'戏息妫于息，息侯怒而导楚伐蔡。'}
];

/* 随机事件（每次开场有几率发生） */
const EVENTS = [
  {id:'wangji', title:'周王告饥', text:'王畿歉收，襄王遣使告饥于诸侯。使者立于阶下，言辞卑微。',
   opts:[
     {label:'输粟于王', effect:g=>{ const c=ownCities(g); if(c.length){ const city=c[0]; city.food=Math.max(0,city.food-2000);} g.prestige+=10; addRel(g,'zhou',20); return '输粟千乘，王赐彤弓。声望+10，周室亲善+20';}},
     {label:'婉言推辞', effect:g=>{ g.prestige=Math.max(0,g.prestige-5); return '王室愈衰，诸侯侧目。声望-5';}}
   ]},
  {id:'huixing', title:'彗星见于东方', text:'有彗星出于东方，其长竟天。太史奏曰：“此除旧布新之象也。”',
   opts:[
     {label:'修德以应', effect:g=>{ ownCities(g).forEach(c=>c.order=Math.min(100,c.order+5)); return '修德省刑，民心稍安。各城民心+5';}},
     {label:'置之不理', effect:g=>{ ownCities(g).forEach(c=>c.order=Math.max(0,c.order-3)); return '流言四起，民心浮动。各城民心-3';}}
   ]},
  {id:'liumin', title:'流民来奔', text:'邻国战乱，流民扶老携幼，求入我境，日以千计。',
   opts:[
     {label:'开仓赈济', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[0]; city.pop+=3; city.food=Math.max(0,city.food-1500); city.order=Math.min(100,city.order+4);} return '户口增益，民心归附。'+city.name+'人口+3万，民心+4';}},
     {label:'闭关拒之', effect:g=>{ ownCities(g).forEach(c=>c.order=Math.min(100,c.order+2)); return '境内安定。各城民心+2';}}
   ]},
  {id:'rongdi', title:'戎狄侵边', text:'戎狄数万骑犯我北鄙，焚掠村邑。边吏告急，请发兵御之。',
   opts:[
     {label:'发兵击之', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[c.length-1]; city.troops=Math.max(500,city.troops-800);} g.prestige+=5; return '斩获甚众，边患稍息。损兵800，声望+5';}},
     {label:'赂以金帛', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[0]; city.gold=Math.max(0,city.gold-800);} return '戎骑饱掠而去。金-800';}}
   ]},
  {id:'dahan', title:'大旱', text:'三月不雨，河井皆竭，禾苗尽枯。百姓祷于社稷，哭声遍野。',
   opts:[
     {label:'开仓平粜', effect:g=>{ ownCities(g).forEach(c=>{c.food=Math.max(0,c.food-1200);}); return '发廪赈饥。各城粮-1200';}},
     {label:'祷于山川', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[0]; city.gold=Math.max(0,city.gold-500); city.order=Math.min(100,city.order+3);} return '斋戒祷雨，人心稍慰。金-500，民心+3';}}
   ]},
  {id:'huangzai', title:'蝗灾', text:'飞蝗蔽天，所过之处禾稼一空。老农泣曰：“天绝我民乎！”',
   opts:[
     {label:'捕蝗除害', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[c.length-1]; city.farm=Math.max(10,city.farm-4); city.gold=Math.max(0,city.gold-300);} return '掘沟焚蝗，损田四成。农田-4，金-300';}},
     {label:'祭天祈禳', effect:g=>{ ownCities(g).forEach(c=>{c.order=Math.max(0,c.order-2);}); return '蝗势不止，民怨渐生。各城民心-2';}}
   ]},
  {id:'sizhu', title:'民间私铸', text:'市中私铸之钱盛行，物价腾贵，府库之钱日轻。',
   opts:[
     {label:'严禁私铸', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[0]; city.gold=Math.max(0,city.gold-300);city.order=Math.min(100,city.order+5);} return '枭首示众，钱法复明。金-300，民心+5';}},
     {label:'听民自便', effect:g=>{ ownCities(g).forEach(c=>{c.order=Math.max(0,c.order-4);c.gold=Math.round(c.gold*1.05);}); return '府库暂丰而民心不附。各城金+5%，民心-4';}}
   ]},
  {id:'xiancai', title:'布衣献策', text:'有布衣叩关求见，献《治军》《富民》二策，言词慷慨，不同凡响。',
   opts:[
     {label:'厚礼聘之', effect:g=>{ const c=ownCities(g); if(c.length){const city=c[0]; city.gold=Math.max(0,city.gold-600); city.order=Math.min(100,city.order+6); city.gold+=400;} g.prestige+=3; return '贤士入幕，国政为之一新。民心+6，声望+3';}},
     {label:'以金遣之', effect:g=>{ return '贤士叹息而去，未有所得。';}}
   ]}
];
