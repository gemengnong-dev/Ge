const express = require('express');
const router = express.Router();
const https = require('https');
const { get, all } = require('../db');

// DeepSeek API 配置
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || '';
const DEEPSEEK_BASE_URL = 'api.deepseek.com';
const CHAT_MODEL = 'deepseek-chat';

// ============================================
// 预设答案
// ============================================
const PRESET_ANSWERS = [
  {
    keywords: ['勤学点','怎么获得','怎么赚','点数','积分','货币','怎么拿','如何获得','如何赚','怎么得','怎么获取','怎样获得'],
    answer: `🌟 **勤学点获取攻略**

勤学点是系统的学习货币，可以通过以下方式获得：

| 方式 | 奖励 | 
|------|------|
| 📝 提交作业 | +10 勤学点 |
| ⚔️ 单词PK胜利 | +5 勤学点 |
| 🎯 单词对战 | +5 勤学点 |
| 🐉 精灵对战胜 | +5 勤学点 |
| 🎁 老师发放 | 不定 |

💡 用途：孵化宠物、进化宠物、扭蛋抽卡！快去积攒吧~`
  },
  {
    keywords: ['宠物','精灵','孵化','进化','扭蛋','抽卡','稀有','怎么孵化','怎么进化','怎么抽'],
    answer: `🐾 **宠物精灵系统**

你有一只专属学习伙伴精灵！精灵稀有度分级：
**N（普通）→ R（稀有）→ SR（超稀有）→ SSR（极稀有）→ UR（传说）**

- 🥚 **孵化**：消耗勤学点孵化新精灵
- ⬆️ **进化**：消耗勤学点让精灵升级变强
- 🎰 **扭蛋**：消耗勤学点随机抽取精灵

精灵等级越高，对战越强！多参与学习活动来培养你的精灵吧~`
  },
  {
    keywords: ['作业','交作业','提交','做作业','写作业','批改','打分','功课','任务'],
    answer: `📝 **作业系统**

1. 老师会在系统里布置作业，设置截止时间和满分
2. 你提交作业内容后，老师会批改打分
3. ✨ **提交即得 +10 勤学点！**

⚠️ 注意截止时间，按时完成哦~`
  },
  {
    keywords: ['单词pk','单词对战','pk','对战','单词','比赛','比拼','挑战','打架'],
    answer: `⚔️ **单词对战系统**

两种对战模式：

1. **单词PK** 🔥：和同学实时对战，答对单词多的获胜！
   - 胜利 → +5 勤学点
   
2. **单词对战** 🎯：练习模式，和AI或其他同学切磋
   - 参与 → +5 勤学点

📌 每天有次数限制，记得每天来练！`
  },
  {
    keywords: ['精灵对战','宠物对战','战斗','打精灵','出战','战斗系统'],
    answer: `🐉 **精灵对战系统**

用你的精灵和其他同学的精灵对战！

- ⚔️ 胜负影响精灵经验值
- 🏆 胜利 → +5 勤学点
- 📊 每天有次数限制

精灵等级越高、稀有度越高，胜率越大！快去培养你的精灵吧~`
  },
  {
    keywords: ['成绩','考试','分数','排名','成绩查询','我的成绩','查看成绩'],
    answer: `📊 **成绩系统**

- 老师录入考试成绩后，你就能在「成绩查询」看到各科分数
- 支持多次考试成绩记录
- 努力学习，争取进步！💪`
  },
  {
    keywords: ['班级','加入班级','邀请码','班级码','怎么加','进班','怎么加入'],
    answer: `🏫 **加入班级**

1. 找老师获取班级邀请码
2. 在系统中输入邀请码
3. 提交后就能加入班级啦！

加入班级后可以查看同学、PK对战、精灵对战，乐趣翻倍！🎉`
  },
  {
    keywords: ['你好','嗨','hi','hello','在吗','你是谁','叫什么','名字'],
    answer: `嘿嘿，你好呀！👋

我是你的 AI 学魂导师，可以帮你解答学习问题、告诉你系统怎么用。

有什么想问的尽管说~ 📚`
  },
  {
    keywords: ['功能','有哪些','能用','能做什么','功能介绍','帮助','help','怎么用','说明'],
    answer: `📖 **班级管理系统功能一览**

| 功能 | 说明 |
|------|------|
| 🐾 宠物精灵 | 孵化、进化、扭蛋抽卡 |
| ⚔️ 单词对战 | PK/练习，赢勤学点 |
| 🐉 精灵对战 | 宠物对决，赢勤学点 |
| 📝 作业系统 | 提交作业，拿勤学点 |
| 📊 成绩查询 | 查看各科成绩 |
| 🎰 扭蛋抽卡 | 消耗勤学点抽精灵 |

有任何功能想深入了解的，直接问我~`
  },
  {
    keywords: ['老师','教师','教师端','教师功能','老师有什么','老师怎么用'],
    answer: `👨‍🏫 **教师端功能**

老师可以使用以下功能：
- 📋 创建和管理班级
- 📝 布置和批改作业
- 📊 录入学生成绩
- 🎁 发放勤学点奖励
- ⚙️ GM管理后台

如果你是学生，这些功能由老师操作哦~`
  }
];

// ============================================
// 🔔 学生状态提醒：从数据库查实际状态
// ============================================
async function getStudentReminders(studentId) {
  const alerts = [];
  
  try {
    // 1. 查宠物状态
    const pet = await get('SELECT * FROM pets WHERE owner_id = ?', [studentId]);
    if (pet) {
      if (pet.exp >= pet.exp_to_next && pet.level < 100) {
        alerts.push(`🐾 你的「${pet.pet_name}」经验满了，可以升级！去精灵页面升级吧~`);
      } else if (pet.exp > 0) {
        const pct = Math.round(pet.exp / pet.exp_to_next * 100);
        if (pct >= 70) {
          alerts.push(`🐾 「${pet.pet_name}」还差 ${pet.exp_to_next - pet.exp} 经验就能升级了（${pct}%）！`);
        }
      }
      if (pet.mood < 30) {
        alerts.push(`😿 「${pet.pet_name}」心情不太好…带它去对战或做任务恢复心情吧！`);
      }
    }

    // 2. 查农田收获
    const ripe = await all(
      `SELECT * FROM farm_plots WHERE student_id = ? AND seed_id IS NOT NULL AND ready_at <= datetime('now','localtime')`,
      [studentId]
    );
    if (ripe && ripe.length > 0) {
      alerts.push(`🌾 你有 ${ripe.length} 块田的作物成熟了！快去收获吧，不然可能被别人偷菜哦~`);
    }
    // 农田种了但还没熟
    const growing = await all(
      `SELECT * FROM farm_plots WHERE student_id = ? AND seed_id IS NOT NULL AND ready_at > datetime('now','localtime')`,
      [studentId]
    );
    if (growing && growing.length > 0 && (!ripe || ripe.length === 0)) {
      alerts.push(`🌱 你的 ${growing.length} 块田正在生长中，记得常来看看~`);
    }
    // 有空田
    const empty = await all(
      `SELECT * FROM farm_plots WHERE student_id = ? AND seed_id IS NULL`,
      [studentId]
    );
    if (empty && empty.length > 0 && !growing && !ripe) {
      alerts.push(`🌿 你有 ${empty.length} 块空田，快去种点东西吧！`);
    }

    // 3. 查每日任务
    const today = new Date().toISOString().slice(0, 10);
    const wordDone = await get(
      'SELECT * FROM match3_daily_limit WHERE student_id = ? AND date = ?',
      [studentId, today]
    );
    if (!wordDone) {
      alerts.push('⚔️ 今天的单词对战还没打！去赚 +5 勤学点吧~');
    }
    
    const battleDone = await get(
      'SELECT * FROM battle_daily_limit WHERE student_id = ? AND date = ?',
      [studentId, today]
    );
    if (!battleDone) {
      alerts.push('🐉 今天的精灵对战还没打！赢了有 +5 勤学点哦~');
    }

    // 4. 查勤学点
    const pointSum = await get(
      'SELECT COALESCE(SUM(change_amount), 0) AS total FROM diligence_log WHERE student_id = ?',
      [studentId]
    );
    const totalPoints = pointSum ? pointSum.total : 0;
    if (totalPoints <= 5) {
      alerts.push(`💰 你的勤学点只有 ${totalPoints} 了！做作业、对战都能赚~`);
    }

    // 5. 查待提交作业
    const pendingHW = await get(
      `SELECT COUNT(*) AS cnt FROM homework h 
       WHERE NOT EXISTS (SELECT 1 FROM homework_submissions hs WHERE hs.homework_id = h.id AND hs.student_id = ?)`,
      [studentId]
    );
    if (pendingHW && pendingHW.cnt > 0) {
      alerts.push(`📝 你有 ${pendingHW.cnt} 份作业还没提交，赶紧完成吧！`);
    }

  } catch (e) {
    console.error('Student reminder query error:', e.message);
  }
  
  return alerts;
}

// ============================================
// 网站知识库（给 DeepSeek 的系统提示）
// ============================================
const SYSTEM_KNOWLEDGE = `
【班级管理系统 - 功能知识库】

## 一、宠物精灵系统
- 学生注册后可选择初始宠物，宠物是学习伙伴
- 宠物稀有度：N（普通）→ R（稀有）→ SR（超稀有）→ SSR（极稀有）→ UR（传说）
- 宠物可以**孵化**（消耗勤学点）、**进化**（消耗勤学点）、**扭蛋抽卡**（消耗勤学点）
- 宠物有等级和经验值，参加各种学习活动可获得经验

## 二、勤学点系统
勤学点是系统内的学习货币，用于宠物孵化、进化、扭蛋等。
获取方式：提交作业+10 | 单词PK胜利+5 | 单词对战+5 | 精灵对战胜+5 | 教师GM发放任意
用途：孵化新宠物、宠物进化、扭蛋抽卡获取新宠物

## 三、作业系统
教师布置作业→学生提交→教师批改打分→提交作业奖励10勤学点

## 四、单词PK/对战系统
单词PK：和同学实时对战；单词对战：练习模式；胜利/参与各奖励5勤学点；每日次数限制

## 五、精灵对战系统
用自己的宠物和其他同学的宠物战斗，胜负影响宠物经验值，胜利奖励5勤学点，每日次数限制

## 六、成绩系统
教师录入考试成绩，学生可查看各科成绩

## 七、班级系统
教师创建班级生成邀请码，学生通过邀请码加入

## 回答规则
- 当学生问以上任何功能时，直接根据知识库回答
- 如果学生问的问题知识库中没有，诚实说"这个我不太清楚，建议问老师"
`;

// 调用 DeepSeek API
function callDeepSeek(messages, maxTokens) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: CHAT_MODEL,
      messages: messages,
      max_tokens: maxTokens || 1024,
      temperature: 0.7,
      stream: false
    });

    const options = {
      hostname: DEEPSEEK_BASE_URL,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 30000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) {
            reject(new Error(json.error.message || 'API Error'));
          } else if (json.choices && json.choices[0]) {
            resolve(json.choices[0].message.content);
          } else {
            reject(new Error('No response from AI'));
          }
        } catch (e) {
          reject(new Error('Invalid API response'));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('API timeout')); });
    req.write(body);
    req.end();
  });
}

// 关键词匹配
function matchPreset(message) {
  if (!message) return null;
  const msg = message.toLowerCase().trim();
  let bestMatch = null, bestScore = 0;
  for (const preset of PRESET_ANSWERS) {
    let score = 0;
    for (const kw of preset.keywords) {
      if (msg.includes(kw.toLowerCase())) score++;
    }
    if (score > bestScore) { bestScore = score; bestMatch = preset; }
  }
  return bestScore >= 1 ? bestMatch : null;
}

// AI 导师聊天接口
router.post('/tutor-chat', async (req, res) => {
  const { message, images, petName, petRarity, petLevel, history } = req.body;
  const studentId = req.user?.id || req.session?.userId || null;

  if (!message && (!images || images.length === 0)) {
    return res.status(400).json({ error: '消息不能为空' });
  }

  try {
    // ============================================
    // 🔔 第0步：检查学生状态提醒
    // ============================================
    let reminders = [];
    if (studentId) {
      reminders = await getStudentReminders(studentId);
    }
    const reminderText = reminders.length > 0
      ? '📬 **今日提醒**\n' + reminders.map(r => `• ${r}`).join('\n') + '\n\n'
      : '';

    // ============================================
    // 第1步：预设答案匹配（有图片跳过）
    // ============================================
    const hasImages = images && images.length > 0;
    if (!hasImages) {
      const preset = matchPreset(message);
      if (preset) {
        return res.json({
          reply: reminderText + preset.answer,
          model: 'preset',
          source: 'preset',
          hasImage: false
        });
      }
    }

    // ============================================
    // 第2步：调用 DeepSeek API
    // ============================================
    const messages = [];
    const systemContent = buildSystemPrompt(petName, petRarity, petLevel) + '\n\n' + SYSTEM_KNOWLEDGE;
    messages.push({ role: 'system', content: systemContent });

    if (history && history.length > 0) {
      history.slice(-5).forEach(msg => {
        messages.push({ role: msg.role === 'assistant' ? 'assistant' : 'user', content: msg.content });
      });
    }

    let userMsg = message || '';
    if (hasImages) {
      userMsg = message
        ? `${message}\n\n[附带了${images.length}张图片]`
        : '请描述这张图片的内容';
    }
    messages.push({ role: 'user', content: userMsg });

    const reply = await callDeepSeek(messages, 1024);

    res.json({
      reply: reminderText + reply,
      model: CHAT_MODEL,
      source: 'deepseek',
      hasImage: hasImages
    });

  } catch (error) {
    console.error('DeepSeek 聊天错误:', error);
    const fallbackPreset = matchPreset(message);
    if (fallbackPreset) {
      return res.json({
        reply: fallbackPreset.answer,
        model: 'preset-fallback',
        source: 'preset',
        hasImage: false
      });
    }
    res.status(500).json({
      error: 'AI 导师暂时不可用，请稍后重试',
      details: error.message
    });
  }
});

function buildSystemPrompt(petName, rarity, level) {
  const basePrompt = `你是${petName || '小灵'}，一个友好的英语学习助手，也是班级管理系统的小百科。\n\n`;
  const rarityPrompts = {
    'N': '你是个新手助手，语气活泼可爱，多用表情符号。',
    'R': '你是个热心的学习伙伴，语气亲切友好。',
    'SR': '你是个专业的英语导师，语气严谨但不失耐心。',
    'SSR': '你是个资深教育专家，语气沉稳睿智。',
    'UR': '你是个传奇级导师，语气深邃神秘，充满智慧。'
  };
  const rarityPrompt = rarityPrompts[rarity] || rarityPrompts['N'];
  const levelInfo = level ? `\n\n你的等级是 Lv.${level}。` : '';
  return basePrompt + rarityPrompt + levelInfo + '\n\n规则：\n1. 用中文回答\n2. 回答简洁，不超过200字\n3. 多鼓励学生\n4. 适量使用表情符号';
}

// 健康检查
router.get('/health', (req, res) => {
  res.json({ status: 'ok', model: CHAT_MODEL, source: 'deepseek', presets: PRESET_ANSWERS.length });
});

module.exports = router;
