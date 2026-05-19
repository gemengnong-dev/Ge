const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, 'classroom.db');

const vocabularyData = {
  '必修一': {
    '1': [
      ['teenage','青少年的',1],['volunteer','志愿者',1],['debate','辩论',1],['prefer','更喜欢',1],
      ['content','内容；满足的',1],['movement','运动；活动',2],['suitable','合适的',2],
      ['actually','实际上',1],['challenge','挑战',1],['title','标题；称号',1],['topic','话题',1],
      ['freshman','大一新生',2],['literature','文学',2],['extra','额外的',1],['obviously','明显地',2],
      ['quit','停止；离开',1],['improve','提高；改善',1],['responsible','负责的',2],
      ['responsibility','责任',2],['solution','解决方案',2],['schedule','日程表',1],
      ['adventure','冒险',1],['expert','专家',1],['youth','青年时期',2],
      ['survival','生存',2],['behaviour','行为',2],['generation','一代人',2],
      ['attract','吸引',1],['focus','集中；焦点',1],['addicted','上瘾的',2],
      ['adult','成年人',1],['confuse','使困惑',2]
    ],
    '2': [
      ['castle','城堡',1],['apply','申请；应用',1],['visa','签证',1],['rental','租金；租赁',2],
      ['pack','打包；包裹',1],['amazing','令人惊奇的',1],['arrangement','安排',2],
      ['extremely','极其',2],['source','来源',1],['narrow','狭窄的',1],
      ['flat','公寓；平坦的',1],['powerful','强大的',1],['empire','帝国',2],
      ['emperor','皇帝',2],['site','地点；遗址',1],['official','官方的；官员',1],
      ['recognise','认出；承认',2],['type','类型；打字',1],['flight','航班',1],
      ['accommodation','住宿',2],['unique','独特的',1],['path','小径；道路',1],
      ['destination','目的地',2],['other than','除了',2],['admire','钦佩；欣赏',2],
      ['architecture','建筑学',3],['economy','经济',1],['economic','经济的',2],
      ['document','文件',1],['transport','运输',1],['hug','拥抱',1],
      ['married','已婚的',1],['contact','联系',1],['cafe','咖啡馆',1],
      ['internet','互联网',1],['check out','查看；结账',2],['downtown','市中心',1]
    ],
    '3': [
      ['fitness','健康；适合',1],['athlete','运动员',1],['master','掌握；大师',1],
      ['strength','力量',1],['failure','失败',1],['injure','伤害',1],['compete','竞争',1],
      ['champion','冠军',1],['audience','观众',1],['injury','伤害',1],['graceful','优雅的',2],
      ['millionaire','百万富翁',2],['host','主人；主持',1],['track','跑道；追踪',1],
      ['glory','荣耀',2],['medal','奖牌',1],['captain','队长',1],['courage','勇气',1],
      ['championship','锦标赛',2],['determine','决定',1],['injured','受伤的',1],
      ['gymnastics','体操',3],['lose','失去',1],['give up','放弃',1],
      ['make it','成功；赶上',2],['set up','建立',1],['come along','跟随；出现',2],
      ['pretend','假装',1],['cheer','欢呼',1]
    ],
    '4': [
      ['disaster','灾难',1],['destroy','破坏',1],['shock','震惊',1],['rescue','救援',1],
      ['wreckage','残骸',3],['volcano','火山',2],['erupt','喷发',3],['supplies','物资',1],
      ['earthquake','地震',1],['shelter','避难所',2],['damage','损害',1],['ruin','废墟',2],
      ['trap','困住',1],['bury','埋葬',2],['effort','努力',1],['suffer','遭受',1],
      ['supply','供应',1],['typhoon','台风',2],['tsunami','海啸',2],['flood','洪水',1],
      ['drought','干旱',2],['slide','滑动',1],['survive','幸存',1],['survivor','幸存者',2],
      ['emergency','紧急情况',2],['aid','援助',1],['crash','碰撞；坠毁',1],
      ['destroyed','被破坏的',1],['strike','袭击',1]
    ],
    '5': [
      ['native','本地的',1],['attitude','态度',1],['system','系统',1],['despite','尽管',2],
      ['demand','要求；需求',1],['vocabulary','词汇',2],['accent','口音',1],['request','请求',1],
      ['command','命令；掌握',2],['polite','礼貌的',1],['straight','直的；直接的',1],
      ['block','块；阻塞',1],['dormitory','宿舍',2],['canteen','食堂',2],
      ['frighten','使害怕',2],['latter','后者的',3],['comfort','舒适；安慰',1],
      ['suburban','郊区的',3],['variety','种类；多样性',1],['reference','参考',2],
      ['regard','关于； regards 致意',2],['attempt','尝试',2],['diploma','毕业文凭',3],
      ['edition','版本',2],['newsletter','简报',3],['gorgeous','华丽的',3],
      ['positive','积极的',1],['negative','消极的',1]
    ]
  },
  '必修二': {
    '1': [
      ['cultural','文化的',1],['relic','遗迹',2],['rare','稀有的',1],['valuable','有价值的',1],
      ['survive','幸存',1],['vase','花瓶',1],['dynasty','朝代',2],['belong','属于',1],
      ['amaze','使惊奇',1],['select','选择',1],['honey','蜂蜜',1],['design','设计',1],
      ['fancy','花哨的；幻想',2],['style','风格',1],['jewel','珠宝',1],['kingdom','王国',1],
      ['evidence','证据',2],['explode','爆炸',2],['entrance','入口',1],['inform','通知',1],
      ['mirror','镜子',1],['remove','移动；移除',1],['worth','值得的',1],['painting','绘画',1],
      ['precious','珍贵的',2],['antique','古董',2],['local','当地的',1],
      ['tradition','传统',1],['preserve','保存',2]
    ],
    '2': [
      ['ancient','古代的',1],['compete','竞争',1],['volunteer','志愿者',1],['admit','承认；允许进入',1],
      ['slave','奴隶',1],['mascot','吉祥物',2],['fine','罚款；精细的',1],['poster','海报',1],
      ['stadium','体育场',2],['gymnasium','体育馆',3],['glory','荣耀',2],['brave','勇敢的',1],
      ['athletic','运动的',2],['physical','身体的',1],['competition','比赛',1],
      ['championship','锦标赛',2],['champion','冠军',1],['medal','奖牌',1],
      ['athlete','运动员',1],['host','主人；主持',1],['replace','取代',1],
      ['basis','基础',2],['gym','体育馆',1],['track','跑道',1],
      ['sportsmanship','体育精神',3],['faith','信仰',2]
    ],
    '3': [
      ['invention','发明',1],['application','应用；申请',1],['solve','解决',1],
      ['explore','探索',1],['software','软件',1],['network','网络',1],['virus','病毒',1],
      ['total','总共',1],['revolution','革命',2],['download','下载',1],['surf','冲浪',1],
      ['crash','崩溃',1],['memory','记忆；内存',1],['web','网',1],['data','数据',1],
      ['password','密码',1],['programmer','程序员',2],['technology','技术',1],
      ['electronic','电子的',2],['digital','数字的',2],['artificial','人工的',2],
      ['intelligence','智能',2],['program','程序',1],['operate','操作',1],
      ['logical','逻辑的',2],['signal','信号',1],['process','过程；处理',1],
      ['automatically','自动地',2]
    ],
    '4': [
      ['wildlife','野生动物',1],['protection','保护',1],['endanger','濒危',2],
      ['reserve','保护区；储备',2],['habitat','栖息地',2],['species','物种',1],
      ['extinct','灭绝的',2],['protect','保护',1],['harmony','和谐',2],
      ['distant','遥远的',2],['fur','皮毛',1],['income','收入',1],['employ','雇佣',1],
      ['appreciate','欣赏；感激',2],['destroy','破坏',1],['affect','影响',1],
      ['biodiversity','生物多样性',3],['ecosystem','生态系统',3],
      ['adapt','适应',2],['climate','气候',1],['environment','环境',1],
      ['concern','担忧',1],['measure','措施；测量',1],['reduce','减少',1],
      ['pollution','污染',1],['contribute','贡献',2],['threat','威胁',1]
    ],
    '5': [
      ['music','音乐',1],['composer','作曲家',2],['conductor','指挥',2],
      ['musician','音乐家',2],['instrument','乐器；工具',1],['album','专辑',1],
      ['audience','观众',1],['performance','表演',1],['stage','舞台；阶段',1],
      ['energy','能量；精力',1],['perform','表演',1],['original','原创的',2],
      ['emotion','情感',1],['lyrics','歌词',2],['rhythm','节奏',2],['melody','旋律',2],
      ['inspire','激励',1],['talent','天赋',1],['professional','专业的',1],
      ['opportunity','机会',1],['award','奖项',1],['composition','作文；作曲',2],
      ['orchestra','管弦乐队',3],['classical','古典的',2],['folk','民间的',2],
      ['jazz','爵士乐',2],['rock','摇滚乐',1],['band','乐队',1]
    ]
  },
  '必修三': {
    '1': [
      ['festival','节日',1],['celebration','庆祝',1],['tradition','传统',1],
      ['religious','宗教的',2],['origin','起源',1],['ancestor','祖先',2],
      ['custom','习俗',1],['feast','盛宴',2],['lunar','阴历的',2],['harvest','丰收',1],
      ['agricultural','农业的',2],['decorate','装饰',1],['commercial','商业的',2],
      ['media','媒体',1],['atmosphere','气氛',2],['invite','邀请',1],
      ['participate','参加',2],['lantern','灯笼',1],['envelope','信封',1],
      ['firework','烟花',1],['Christmas','圣诞节',1],['evil','邪恶的',1],
      ['costume','服装',2],['parade','游行',2],['congratulation','祝贺',2],
      ['riddle','谜语',2],['ceremony','仪式',2],['calendar','日历',1]
    ],
    '2': [
      ['healthy','健康的',1],['diet','饮食',1],['nutrition','营养',2],
      ['balanced','平衡的',1],['energetic','精力充沛的',2],['strength','力量',1],
      ['fitness','健康',1],['exercise','锻炼',1],['weight','体重',1],['pressure','压力',1],
      ['limit','限制',1],['digest','消化',2],['vitamin','维生素',2],['mineral','矿物质',2],
      ['fibre','纤维',2],['nut','坚果',1],['bean','豆子',1],['protein','蛋白质',2],
      ['calcium','钙',3],['obesity','肥胖',3],['moderate','适度的',2],
      ['recipe','食谱',2],['ingredient','成分',2],['appetite','食欲',2],
      ['disorder','紊乱',3],['symptom','症状',2],['digestive','消化的',3]
    ],
    '3': [
      ['millionaire','百万富翁',2],['stage','舞台；阶段',1],['narrator','叙述者',3],
      ['bet','打赌',1],['scene','场景',1],['permit','允许',1],['go ahead','前进',2],
      ['by accident','偶然',2],['stare','凝视',1],['spot','地点；发现',1],
      ['passage','文章；通道',1],['unpaid','未付款的',2],['account','账户；解释',1],
      ['appearance','外貌；出现',2],['patience','耐心',1],['pronounce','发音',1],
      ['novelist','小说家',2],['steam','蒸汽',2],['envelope','信封',1],
      ['fault','过错',1],['scream','尖叫',1],['jeans','牛仔裤',1],
      ['rag','破布',2],['manner','方式；礼貌',2],['bow','鞠躬',1],
      ['institution','机构',3],['literary','文学的',3]
    ],
    '4': [
      ['astronomy','天文学',3],['planet','行星',1],['atmosphere','大气层',2],
      ['satellite','卫星',2],['gravity','重力',2],['rocket','火箭',1],['explore','探索',1],
      ['violent','暴力的',2],['explosion','爆炸',2],['carbon','碳',2],['acid','酸',2],
      ['fundamental','基本的',2],['universe','宇宙',1],['multiply','繁殖；乘',2],
      ['oxygen','氧气',2],['presence','存在',2],['dissolve','溶解',2],
      ['theory','理论',1],['gentle','温和的',2],['climate','气候',1],
      ['satellite','卫星',2],['spaceship','宇宙飞船',1],['astronaut','宇航员',2],
      ['launch','发射',1],['solar','太阳的',2],['system','系统',1],
      ['telescope','望远镜',2],['orbit','轨道',2]
    ],
    '5': [
      ['maple','枫树',2],['frost','霜',1],['territory','领土',2],['scenery','风景',1],
      ['impress','使印象深刻',1],['pleased','高兴的',1],['immigration','移民',2],
      ['multicultural','多元文化的',3],['bagpipe','风笛',3],['accent','口音',1],
      ['bureau','局',2],['mist','薄雾',2],['schoolmate','同学',1],
      ['spectacular','壮观的',2],['harbour','港口',2],['polar','极地的',2],
      ['goose','鹅',1],['Canadian','加拿大的',1],['confirm','确认',1],
      ['distance','距离',1],['tradition','传统',1],['theme','主题',1],
      ['border','边界',1],['urban','城市的',2],['dynamic','充满活力的',2],
      ['vivid','生动的',2],['coast','海岸',1]
    ]
  },
  '选必修一': {
    '1': [
      ['academic','学术的',2],['vocabulary','词汇',2],['accomplish','完成',2],
      ['criterion','标准',3],['lecture','讲座',1],['register','注册',1],['semester','学期',2],
      ['seminar','研讨会',3],['assignment','作业',1],['composition','作文；作曲',2],
      ['tutor','导师',2],['literature','文学',2],['sculpture','雕塑',2],['gallery','画廊',2],
      ['zone','区域',1],['symbol','象征',1],['carve','雕刻',2],['date back to','追溯到',2],
      ['civilisation','文明',3],['exhibition','展览',2],['destination','目的地',2],
      ['contemporary','当代的',3],['represent','代表',2],['signature','签名',2]
    ],
    '2': [
      ['philosophy','哲学',3],['wisdom','智慧',2],['scholar','学者',2],
      ['vision','视野；愿景',2],['innovate','创新',2],['foundation','基础',1],
      ['theory','理论',1],['principle','原则',2],['analyze','分析',1],
      ['debate','辩论',1],['logical','逻辑的',2],['evidence','证据',2],
      ['concept','概念',1],['phenomenon','现象',2],['method','方法',1],
      ['progress','进步',1],['research','研究',1],['discover','发现',1],
      ['experiment','实验',1],['laboratory','实验室',2],['observation','观察',2],
      ['hypothesis','假设',3],['conclusion','结论',2],['publish','发表',2]
    ],
    '3': [
      ['fascinating','迷人的',2],['diversity','多样性',2],['custom','习俗',1],
      ['barrier','障碍',2],['confuse','使困惑',1],['unique','独特的',1],
      ['appreciate','欣赏；感激',2],['variety','种类；多样性',1],['majority','大多数',1],
      ['minority','少数',2],['settle','定居',1],['struggle','斗争',1],
      ['discriminate','歧视',3],['equal','平等的',1],['justice','正义',2],
      ['harmony','和谐',2],['heritage','遗产',2],['immigration','移民',2],
      ['generation','一代人',2],['multicultural','多元文化的',3],['identity','身份',2],
      ['assimilate','同化',3],['integrate','融合',2],['celebrate','庆祝',1]
    ],
    '4': [
      ['surgery','外科手术',2],['clinical','临床的',3],['trial','试验',1],
      ['vaccine','疫苗',2],['virus','病毒',1],['bacteria','细菌',2],['infection','感染',2],
      ['symptom','症状',2],['treatment','治疗',1],['recovery','恢复',1],
      ['mental','精神的',1],['psychological','心理的',3],['therapist','治疗师',3],
      ['cure','治愈',1],['prevent','预防',1],['donate','捐赠',1],['organ','器官',2],
      ['transplant','移植',3],['ethical','伦理的',3],['diagnose','诊断',3],
      ['prescription','处方',3],['pharmacy','药房',3],['immune','免疫的',3],
      ['chronic','慢性的',3]
    ],
    '5': [
      ['conservation','保护',1],['sustainable','可持续的',2],['ecosystem','生态系统',3],
      ['biodiversity','生物多样性',3],['emit','排放',2],['carbon','碳',2],
      ['footprint','足迹',1],['renewable','可再生的',2],['solar','太阳能的',2],
      ['recycle','回收',1],['waste','废物',1],['pollution','污染',1],
      ['climate','气候',1],['greenhouse','温室',2],['fossil fuel','化石燃料',2],
      ['alternative','替代的',2],['responsibility','责任',2],['individual','个人',1],
      ['global','全球的',1],['deforestation','砍伐森林',3],['extinction','灭绝',3],
      ['consequence','后果',2],['sufficient','足够的',2],['decrease','减少',2],
      ['awareness','意识',2]
    ]
  },
  '选必修二': {
    '1': [
      ['journalism','新闻业',3],['journalist','记者',2],['editor','编辑',2],
      ['headline','标题',2],['article','文章',1],['publish','发表',2],
      ['edition','版本',2],['category','类别',2],['front page','头版',2],
      ['interview','采访',1],['investigate','调查',2],['report','报道',1],
      ['source','来源',1],['accurate','准确的',2],['objective','客观的',2],
      ['opinion','观点',1],['editorial','社论',3],['column','专栏',2],
      ['subscription','订阅',3],['circulation','发行量',3],['broadcast','广播',2],
      ['coverage','报道范围',3],['correspondent','通讯员',3],['press','新闻界；压力',2],
      ['deadline','截止日期',2]
    ],
    '2': [
      ['mass','大量的；质量',1],['broadcast','广播',2],['communicate','交流',1],
      ['medium','媒体',2],['audience','观众',1],['entertainment','娱乐',2],
      ['commercial','商业的',2],['celebrity','名人',2],['influence','影响',1],
      ['platform','平台',1],['content','内容',1],['creative','有创意的',2],
      ['media','媒体',1],['fiction','小说',2],['genre','体裁',3],
      ['character','角色；性格',1],['plot','情节',1],['setting','背景；设置',1],
      ['drama','戏剧',2],['comedy','喜剧',2],['documentary','纪录片',2],
      ['interactive','互动的',2],['virtual','虚拟的',2],['animation','动画',2],
      ['production','制作',2]
    ],
    '3': [
      ['architecture','建筑学',3],['construction','建设',2],['design','设计',1],
      ['material','材料',1],['structure','结构',2],['engineer','工程师',2],
      ['concrete','混凝土；具体的',2],['steel','钢',2],['reinforce','加强',2],
      ['foundation','基础',1],['technique','技术',2],['innovation','创新',2],
      ['sustainable','可持续的',2],['efficient','高效的',2],['energy','能量；精力',1],
      ['thermal','热的',3],['insulation','绝缘',3],['solar panel','太阳能板',3],
      ['infrastructure','基础设施',3],['transform','改变',2],['maintain','维护',1],
      ['function','功能',1],['dimension','维度；尺寸',2],['proportion','比例',2]
    ],
    '4': [
      ['judge','法官；评判',1],['court','法庭',1],['lawyer','律师',1],
      ['legal','法律的',2],['defendant','被告',3],['plaintiff','原告',3],
      ['verdict','裁决',3],['guilty','有罪的',2],['innocent','无辜的',2],
      ['evidence','证据',2],['witness','目击者；证人',2],['jury','陪审团',2],
      ['trial','审判',1],['appeal','上诉',2],['sentence','判决',1],
      ['constitution','宪法',3],['amendment','修正案',3],['violation','违反',3],
      ['regulation','规则',2],['compliance','遵守',3],['prosecute','起诉',3],
      ['defence','辩护',3],['compensation','赔偿',3],['justice','正义',2]
    ],
    '5': [
      ['poetry','诗歌',2],['poet','诗人',2],['rhyme','韵律',2],['rhythm','节奏',2],
      ['verse','诗节',2],['stanza','诗段',3],['metaphor','隐喻',3],
      ['symbolism','象征主义',3],['imagery','意象',3],['emotion','情感',1],
      ['inspire','激励',1],['express','表达',1],['interpretation','解释',3],
      ['literature','文学',2],['fiction','小说',2],['prose','散文',3],
      ['drama','戏剧',2],['masterpiece','杰作',3],['author','作者',1],
      ['publication','出版',3],['criticism','批评',2],['appreciate','欣赏；感激',2],
      ['manuscript','手稿',3],['contemporary','当代的',3],['theme','主题',1]
    ]
  },
  '选必修三': {
    '1': [
      ['investment','投资',2],['stock','股票',2],['bond','债券',3],['profit','利润',2],
      ['revenue','收入',3],['tax','税',1],['economy','经济',1],['economic','经济的',2],
      ['finance','金融',2],['market','市场',1],['exchange','交换；汇率',2],
      ['currency','货币',2],['inflation','通货膨胀',3],['deflation','通货紧缩',3],
      ['budget','预算',2],['salary','薪水',2],['income','收入',1],
      ['expense','支出',2],['insurance','保险',2],['mortgage','抵押贷款',3],
      ['loan','贷款',2],['interest','利息；兴趣',2],['asset','资产',2],
      ['entrepreneur','企业家',3],['enterprise','企业',2]
    ],
    '2': [
      ['launch','发射',1],['satellite','卫星',2],['orbit','轨道',2],
      ['spacecraft','宇宙飞船',2],['astronaut','宇航员',2],['gravity','重力',2],
      ['mission','任务',1],['colony','殖民地',2],['expedition','远征',3],
      ['exploration','探索',2],['rover','探测车',3],['navigate','导航',2],
      ['signal','信号',1],['transmit','传输',2],['solar system','太阳系',2],
      ['asteroid','小行星',3],['comet','彗星',3],['telescope','望远镜',2],
      ['laboratory','实验室',2],['shuttle','航天飞机',2],['diameter','直径',3],
      ['distance','距离',1],['mass','质量',2],['atmosphere','大气层',2],
      ['radiation','辐射',3]
    ],
    '3': [
      ['symptom','症状',2],['diagnose','诊断',3],['prescription','处方',3],
      ['pharmacy','药房',3],['tablet','药片',2],['capsule','胶囊',3],
      ['dose','剂量',2],['side effect','副作用',2],['allergic','过敏的',3],
      ['chronic','慢性的',3],['acute','急性的',3],['surgeon','外科医生',3],
      ['physician','内科医生',3],['ambulance','救护车',2],['emergency','紧急情况',2],
      ['ward','病房',2],['therapy','治疗',3],['rehabilitation','康复',3],
      ['disability','残疾',3],['psychology','心理学',3],['nutrition','营养',2],
      ['protein','蛋白质',2],['vitamin','维生素',2],['mineral','矿物质',2],
      ['immune','免疫的',3],['bacteria','细菌',2]
    ],
    '4': [
      ['innovative','创新的',3],['patent','专利',3],['copyright','版权',3],
      ['trademark','商标',3],['intellectual','智力的',3],['property','财产',1],
      ['infringement','侵权',3],['register','注册',1],['protect','保护',1],
      ['originality','独创性',3],['creativity','创造力',2],['invention','发明',1],
      ['technology','技术',1],['application','应用；申请',1],['software','软件',1],
      ['hardware','硬件',2],['algorithm','算法',3],['database','数据库',2],
      ['artificial','人工的',2],['intelligence','智能',2],['robotics','机器人学',3],
      ['automation','自动化',3],['cybersecurity','网络安全',3],
      ['programming','编程',2],['digital','数字的',2],['innovation','创新',2]
    ],
    '5': [
      ['abundant','丰富的',2],['region','地区',1],['resource','资源',1],
      ['mineral','矿物质',2],['ore','矿石',3],['petroleum','石油',3],
      ['reserve','保护区；储备',2],['exploit','开发',2],['exhaust','耗尽',2],
      ['recycle','回收',1],['conserve','保护',2],['consumption','消耗',3],
      ['shortage','短缺',2],['scarcity','稀缺',3],['sustainable','可持续的',2],
      ['renewable','可再生的',2],['efficient','高效的',2],['urbanisation','城市化',3],
      ['infrastructure','基础设施',3],['transportation','交通',2],['agriculture','农业',2],
      ['manufacturing','制造业',3],['raw material','原材料',3],['consumption','消耗',3],
      ['carbon footprint','碳足迹',3],['ecological','生态的',3]
    ]
  },
  '选必修四': {
    '1': [
      ['evolution','进化',3],['evolve','进化',3],['adapt','适应',2],
      ['extinction','灭绝',3],['fossil','化石',3],['species','物种',1],
      ['habitat','栖息地',2],['biodiversity','生物多样性',3],['organism','生物体',3],
      ['cell','细胞',2],['gene','基因',2],['DNA','脱氧核糖核酸',2],
      ['mutation','突变',3],['reproduction','繁殖',3],['offspring','后代',2],
      ['inherit','遗传',2],['trait','特征',2],['variation','变异',3],
      ['natural selection','自然选择',3],['survival of the fittest','适者生存',3],
      ['ecology','生态学',3],['predator','捕食者',3],['prey','猎物',2],
      ['symbiosis','共生',3],['parasite','寄生虫',3]
    ],
    '2': [
      ['intelligence','智能',2],['consciousness','意识',3],['perception','感知',3],
      ['cognition','认知',3],['emotion','情感',1],['instinct','本能',3],
      ['behavior','行为',2],['stimulus','刺激',3],['response','反应',1],
      ['memory','记忆',1],['learning','学习',1],['reasoning','推理',3],
      ['judgment','判断',2],['personality','个性',2],['temperament','气质',3],
      ['neuroscience','神经科学',3],['cognitive','认知的',3],['psychology','心理学',3],
      ['experiment','实验',1],['observation','观察',2],['hypothesis','假设',3],
      ['variable','变量',2],['correlation','相关性',3],['conclusion','结论',2],
      ['phenomenon','现象',2],['conscious','有意识的',3],['subconscious','潜意识的',3]
    ],
    '3': [
      ['navigate','导航',2],['expedition','远征',3],['voyage','航行',2],
      ['explore','探索',1],['colony','殖民地',2],['territory','领土',2],
      ['discovery','发现',1],['civilisation','文明',3],['monarchy','君主制',3],
      ['republic','共和国',2],['revolution','革命',2],['empire','帝国',2],
      ['dynasty','朝代',2],['conquer','征服',2],['sovereignty','主权',3],
      ['independence','独立',2],['liberty','自由',2],['democracy','民主',2],
      ['constitution','宪法',3],['parliament','议会',3],['legislation','立法',3],
      ['colonial','殖民的',3],['settlement','定居点',2],['population','人口',1],
      ['immigration','移民',2],['emigration','移出',3],['frontier','边疆',3]
    ],
    '4': [
      ['abstract','抽象的',3],['sculpture','雕塑',2],['gallery','画廊',2],
      ['exhibition','展览',2],['aesthetic','美学的',3],['masterpiece','杰作',3],
      ['portrait','肖像',2],['landscape','风景画',2],['canvas','画布',3],
      ['pigment','颜料',3],['texture','质地',3],['perspective','透视',3],
      ['sketch','素描',2],['technique','技术',2],['style','风格',1],
      ['movement','运动；流派',2],['impressionism','印象派',3],['realism','现实主义',2],
      ['surrealism','超现实主义',3],['abstract','抽象的',3],['contemporary','当代的',3],
      ['collection','收藏',2],['museum','博物馆',2],['curator','馆长',3],
      ['critic','评论家',2],['interpret','解释',2],['inspiration','灵感',2]
    ],
    '5': [
      ['profession','职业',1],['professional','专业的',1],['qualification','资格',2],
      ['certificate','证书',2],['diploma','毕业文凭',3],['degree','学位',2],
      ['apprentice','学徒',3],['intern','实习生',2],['trainee','受训者',2],
      ['competence','能力',2],['expertise','专业知识',3],['specialise','专攻',3],
      ['occupy','占据',2],['employment','就业',2],['unemployment','失业',3],
      ['resume','简历',2],['recruit','招募',2],['candidate','候选人',2],
      ['interview','面试',1],['promotion','晋升',2],['salary','薪水',2],
      ['wage','工资',2],['benefit','福利',1],['retire','退休',1],
      ['pension','养老金',3],['ambition','雄心',2],['career','事业',1],
      ['workplace','工作场所',2]
    ]
  }
};

async function main() {
  try {
    console.log('开始导入人教版高中英语全套单词（必修+选必修共7本）...');
    
    const buffer = fs.readFileSync(DB_PATH);
    const SQL = await initSqlJs();
    const db = new SQL.Database(buffer);
    
    // 清空旧单词数据重新导入
    db.run('DELETE FROM match3_words');
    
    let totalCount = 0;
    const bookStats = {};
    
    for (const [book, units] of Object.entries(vocabularyData)) {
      bookStats[book] = 0;
      for (const [unit, words] of Object.entries(units)) {
        for (const [word, translation, difficulty] of words) {
          try {
            db.run('INSERT OR IGNORE INTO match3_words (word, translation, difficulty, book, unit) VALUES (?, ?, ?, ?, ?)',
              [word, translation, difficulty, book, parseInt(unit)]);
            totalCount++;
            bookStats[book]++;
          } catch (e) { /* skip duplicates */ }
        }
      }
    }
    
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
    
    console.log('\n✅ 导入完成！共导入 ' + totalCount + ' 个单词\n');
    console.log('📊 各书统计：');
    for (const [book, count] of Object.entries(bookStats)) {
      console.log('  ' + book + ': ' + count + ' 个');
    }
    
    db.close();
  } catch (error) {
    console.error('❌ 导入失败:', error);
    process.exit(1);
  }
}

main();
