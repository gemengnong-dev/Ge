const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

// Ollama API 配置
const OLLAMA_URL = 'http://localhost:11434/api/chat';
const MODEL_TEXT = 'qwen2.5:3b';      // 纯文字对话（轻量）
const MODEL_VISION = 'minicpm-v:8b';   // 识图模型（重量级)

// ============================================
// 网站知识库（AI导师的系统知识）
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

### 如何获得勤学点：
| 活动 | 奖励勤学点 | 说明 |
|------|-----------|------|
| 提交作业 | +10 | 教师布置的作业 |
| 单词PK胜利 | +5 | 和同学进行单词对战 |
| 单词对战 | +5 | 日常单词练习对战 |
| 精灵对战胜 | +5 | 宠物之间的战斗 |
| GM发放 | 任意 | 教师手动奖励 |

### 勤学点用途：
- 孵化新宠物
- 宠物进化
- 扭蛋抽卡获取新宠物

## 三、作业系统
- 教师布置作业，设置截止时间和满分值
- 学生提交作业（文字内容）
- 教师批改作业、打分
- 提交作业奖励10勤学点

## 四、单词PK / 对战系统
- 单词PK：和同学实时对战，答对单词多的获胜
- 单词对战：练习模式，和AI或其他同学比拼
- PK胜利/对战各奖励5勤学点
- 有每日次数限制

## 五、精灵对战系统
- 用自己的宠物和其他同学的宠物战斗
- 战斗结果影响宠物经验值
- 胜利奖励5勤学点
- 有每日次数限制

## 六、成绩系统
- 教师录入考试成绩
- 学生可查看自己的各科成绩
- 支持多次考试成绩记录

## 七、班级系统
- 教师创建班级，生成邀请码
- 学生通过邀请码加入班级
- 教师可管理班级成员

## 八、其他功能
- 📖 AI小说阅读：阅读冒险世界（readventure.world）
- 🧠 AI学魂导师：就是你！可以回答学习问题、看图片
- 📊 个人中心：查看等级、经验、宠物、成绩等

## 回答规则
- 当学生问以上任何功能时，直接根据知识库回答
- 如果学生问的问题知识库中没有，诚实说"这个我不太清楚，建议问老师"
- 鼓励学生多使用系统功能来赚取勤学点
`;

// AI 导师聊天接口
router.post('/tutor-chat', async (req, res) => {
  const { message, images, petName, petRarity, petLevel, history } = req.body;
  
  if (!message && (!images || images.length === 0)) {
    return res.status(400).json({ error: '消息不能为空' });
  }

  try {
    // 自动选择模型：有图片用视觉模型，否则用轻量模型
    const hasImages = images && images.length > 0;
    const model = hasImages ? MODEL_VISION : MODEL_TEXT;

    // 构建消息（OpenAI chat 格式）
    const messages = [];
    
    // 系统提示词（含知识库）
    const systemContent = buildSystemPrompt(petName, petRarity, petLevel) + '\n\n' + SYSTEM_KNOWLEDGE;
    messages.push({ role: 'system', content: systemContent });

    // 历史对话（最近5轮）
    if (history && history.length > 0) {
      history.slice(-5).forEach(msg => {
        messages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        });
      });
    }

    // 当前用户消息
    messages.push({ role: 'user', content: message || (hasImages ? '请描述这张图片' : '') });

    // 构建 API 请求体
    const requestBody = {
      model,
      messages,
      stream: false,
      options: {
        temperature: 0.7,
        top_p: 0.9,
        num_predict: 500
      }
    };
    // 视觉模型：图片放顶层 images 字段（不是 content 数组）
    if (hasImages) {
      requestBody.images = images;
    }

    // 调用 Ollama chat API
    const ollamaResponse = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!ollamaResponse.ok) {
      const errText = await ollamaResponse.text();
      throw new Error(`Ollama ${ollamaResponse.status}: ${errText}`);
    }

    const ollamaData = await ollamaResponse.json();
    const reply = ollamaData.message?.content || '抱歉，我现在无法回答，请稍后再试。';
    
    res.json({
      reply,
      model,
      source: 'ollama',
      hasImage: hasImages
    });

  } catch (error) {
    console.error('Ollama 聊天错误:', error);
    res.status(500).json({
      error: 'AI 导师暂时不可用，请稍后重试',
      details: error.message
    });
  }
});

// 构建系统提示词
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

  return basePrompt + rarityPrompt + levelInfo + '\n\n规则：\n1. 用中文回答（英文单词/句子除外）\n2. 回答简洁明了，不超过200字\n3. 多鼓励学生\n4. 可以适量使用表情符号\n5. 学生问网站功能问题时，参考下方知识库准确回答';
}

// 健康检查
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    models: { text: MODEL_TEXT, vision: MODEL_VISION },
    ollama_url: OLLAMA_URL 
  });
});

module.exports = router;
