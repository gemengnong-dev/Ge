const express = require('express');
const router = express.Router();
const https = require('https');

const SILICONFLOW_API_KEY = 'sk-amyiagfclpyuwsjpejhsrobyuscobdcgcfdmqodxgdackibz';
const SILICONFLOW_BASE_URL = 'api.siliconflow.cn';

// 默认模型
const CHAT_MODEL = 'deepseek-ai/DeepSeek-V3.2';

// 调用 SiliconFlow API
function callAI(messages, model, maxTokens) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: model || CHAT_MODEL,
      messages: messages,
      max_tokens: maxTokens || 2048,
      temperature: 0.7,
      stream: false
    });

    const options = {
      hostname: SILICONFLOW_BASE_URL,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SILICONFLOW_API_KEY}`,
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

// 学生端 - 学魂导师对话
router.post('/tutor-chat', async (req, res) => {
  try {
    const { message, petName, petRarity, petLevel, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: '消息不能为空' });
    }

    // 构建系统提示词 - 根据宠物稀有度调整性格
    const rarityPersonalities = {
      'N': '活泼开朗、有点话痨的小助手，说话带点调皮语气，喜欢用emoji',
      'R': '温柔耐心、像大姐姐一样的学伴，说话温和有条理',
      'SR': '聪明冷静、知识渊博的学长/学姐风格，偶尔会考你一下',
      'SSR': '高冷但内心温暖的强者，说话简洁有力，偶尔会夸你一句',
      'UR': '传说中的存在，神秘而强大，每次回答都充满智慧，仿佛看透一切'
    };

    const personality = rarityPersonalities[petRarity] || rarityPersonalities['N'];
    const name = petName || '小灵';

    const systemPrompt = `你是「${name}」，一名高中英语学习AI学魂导师。你的性格：${personality}。

你的主人是一名高中生，正在学习英语词汇（使用人教版教材）。

## 你的能力：
1. **单词解释**：用简单易懂的中文解释英文单词意思，给出例句和记忆技巧
2. **语法答疑**：解答高中英语语法问题
3. **例句生成**：根据单词生成贴近高中生生活的例句
4. **鼓励激励**：当学生答对时给予符合角色性格的鼓励；答错时温柔提示
5. **学习建议**：根据学生的提问给出个性化的学习方法建议

## 回复规则：
- 始终保持角色设定，不要说"我是AI"或"我是语言模型"
- 用${name}的身份和口吻回复
- 回复控制在200字以内（除非用户要求详细解释）
- 适当使用emoji增加趣味性
- 如果学生问非英语相关的问题，可以幽默地引导回学习话题`;

    // 构建消息历史
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    // 添加历史消息（最多保留最近10轮）
    if (history && Array.isArray(history)) {
      const recentHistory = history.slice(-10);
      for (const msg of recentHistory) {
        if (msg.role === 'user' || msg.role === 'assistant') {
          messages.push({ role: msg.role, content: msg.content });
        }
      }
    }

    messages.push({ role: 'user', content: message.trim() });

    const reply = await callAI(messages, CHAT_MODEL, 1024);

    res.json({ reply: reply });
  } catch (error) {
    console.error('AI Tutor Error:', error.message);
    res.status(500).json({ error: 'AI 助手暂时无法响应，请稍后再试' });
  }
});

// 教师端 - 备课助手
router.post('/teacher-assist', async (req, res) => {
  try {
    const { task, book, unit, topic, customPrompt } = req.body;

    if (!task && !customPrompt) {
      return res.status(400).json({ error: '请选择任务或输入需求' });
    }

    let systemPrompt = `你是一位资深的高中英语教师备课AI助手，拥有15年教学经验，擅长游戏化教学设计。

你服务的学校是厦门第十中学，正在开发一套游戏化班级管理系统。

## 任务类型说明：
- **出题**：根据指定书本和单元生成词汇练习题（选择题、填空题、匹配题）
- **教案**：生成完整的课堂教学设计（含导入、活动、练习、总结）
- **导入语**：生成课堂开场白，要有趣、能吸引学生注意力
- **活动设计**：设计课堂互动游戏或小组活动
- **学情分析模板**：生成用于分析班级学生学习情况的框架

## 输出规则：
- 使用Markdown格式输出
- 内容要具体、可直接使用
- 适当融入游戏化元素（如积分、等级、挑战等概念）
- 语言专业但不枯燥`;

    let userMessage = '';

    switch (task) {
      case 'quiz':
        userMessage = `请为《${book || '高一英语'}》第${unit || ''}单元生成一套词汇练习题，包含：
1. 5道选择题（选词填空）
2. 5道英译中翻译题
3. 3道中译英翻译题
4. 2道情景运用题

每题附答案和解析。难度适合普通高中生。`;
        break;
      case 'lesson':
        userMessage = `请为《${book || '高一英语'}》第${unit || ''}单元设计一份45分钟的完整教案，包含：
1. 教学目标（知识与技能、过程与方法、情感态度）
2. 教学重难点
3. 教学过程（导入5min→新授20min→练习12min→总结5min→作业3min）
4. 板书设计
5. 教学反思提示`;
        break;
      case 'opening':
        userMessage = `请为《${book || '高一英语'}》第${unit || ''}单元设计3个不同风格的课堂导入语（各2-3分钟）：
1. 故事引入型
2. 问题悬念型
3. 游戏互动型

要求有趣、能快速吸引学生注意力。`;
        break;
      case 'activity':
        userMessage = `请为《${book || '高一英语'}》第${unit || ''}单元设计2个课堂互动活动：
1. 小组竞赛类活动（10分钟）
2. 个人挑战类活动（8分钟）

每个活动包含：活动名称、规则、所需材料、评分标准。融入游戏化元素。`;
        break;
      case 'analysis':
        userMessage = `请生成一份高中英语学情分析报告模板，包含以下维度：
1. 词汇掌握情况分析
2. 课堂参与度评估
3. 作业完成质量追踪
4. 学习进步曲线
5. 个性化建议生成

使用表格和图表描述格式。`;
        break;
      default:
        userMessage = customPrompt || task || '';
    }

    if (topic) {
      userMessage += `\n\n额外主题/关键词：${topic}`;
    }

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ];

    const reply = await callAI(messages, CHAT_MODEL, 4096);

    res.json({ result: reply });
  } catch (error) {
    console.error('AI Teacher Assist Error:', error.message);
    res.status(500).json({ error: 'AI 备课助手暂时无法响应，请稍后再试' });
  }
});

module.exports = router;
