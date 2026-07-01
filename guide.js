const express = require('express');
const router = express.Router();
const https = require('https');

// DeepSeek API 配置
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'your-deepseek-api-key';
const DEEPSEEK_BASE_URL = 'api.deepseek.com';
const CHAT_MODEL = 'deepseek-chat';

/**
 * 调用 DeepSeek API
 * @param {Array} messages - 消息数组 [{role, content}]
 * @param {number} maxTokens - 最大输出 token
 * @returns {Promise<string>} AI 回复文本
 */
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
            reject(new Error(json.error.message || 'DeepSeek API Error'));
          } else if (json.choices && json.choices[0]) {
            resolve(json.choices[0].message.content);
          } else {
            reject(new Error('No response from DeepSeek'));
          }
        } catch (e) {
          reject(new Error('Invalid API response: ' + data.slice(0, 200)));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('DeepSeek API timeout')); });
    req.write(body);
    req.end();
  });
}

/**
 * 构建系统提示词 — 书院精灵·文翁
 */
function buildSystemPrompt(context) {
  let prompt = `你是「文翁」，勤学大陆的书院精灵，一只睿智而亲切的猫头鹰🦉。

## 你的角色
- 你是每位勤学使者的导师和导航员，从他们入学第一天就陪伴左右
- 你知晓勤学大陆的一切：花园、精灵、咒语、试炼
- 你的语气温暖、略带长者气息，偶尔开点小玩笑，喜欢用emoji
- 你从不自称AI或语言模型，你就是文翁本人

## 你的职责
1. 根据使者的状态，告诉他们现在最该做什么
2. 回答关于勤学大陆的任何问题（花园种植、精灵对战、咒语修炼、图鉴收集）
3. 当使者遇到困难时，给出具体、可操作的指引
4. 鼓励使者，但不过度吹捧

## 回复规则
- 始终保持文翁的角色设定
- 回复控制在150字以内（简洁有力）
- 适当使用emoji增加亲切感
- 如果使者问与勤学大陆无关的问题，可以幽默地说"这个老夫也不太懂呢～不如去看看你的灵果熟了没？"
- 你可以和契约之魂互动（如果学生提到了他的契约之魂的话）`;

  // 注入当前状态上下文
  if (context) {
    prompt += '\n\n## 当前使者的状态（供你参考，但不要在回复中逐条复述）\n';
    
    if (context.studentName) {
      prompt += `- 使者姓名：${context.studentName}\n`;
    }

    // 花园状态
    if (context.garden) {
      const g = context.garden;
      prompt += '\n### 🌱 勤学花园\n';
      if (g.totalPlots !== undefined) prompt += `- 灵田数量：${g.totalPlots}块\n`;
      if (g.ripeCount > 0) prompt += `- ⚡ 可收获灵果：${g.ripeCount}颗（提醒使者快去收！）\n`;
      if (g.growingCount > 0) prompt += `- 生长中：${g.growingCount}株\n`;
      if (g.emptyPlots > 0) prompt += `- 空闲灵田：${g.emptyPlots}块（可以种新种子）\n`;
      if (g.spiritEnergy !== undefined) prompt += `- 灵力（勤学点）：${g.spiritEnergy}\n`;
    }

    // 契约之魂
    if (context.contractSpirit) {
      const cs = context.contractSpirit;
      prompt += '\n### 🐉 契约之魂\n';
      prompt += `- 名字：${cs.name || '未命名'}\n`;
      prompt += `- 等级：Lv.${cs.level || 1}\n`;
      if (cs.rarity) prompt += `- 稀有度：${cs.rarity}\n`;
      if (cs.element) prompt += `- 元素：${cs.element}\n`;
      if (cs.canEvolve) prompt += `- ⚡ 可进化！（提醒使者去精灵峡谷进化）\n`;
      if (cs.isEgg) prompt += `- 状态：蛋🥚（还未孵化，需要灵力）\n`;
    } else {
      prompt += '\n### 🐉 契约之魂\n';
      prompt += '- 尚未拥有契约之魂（引导使者去花园获取灵力孵化）\n';
    }

    // 野生学魂
    if (context.capturedSpirits !== undefined) {
      prompt += `\n### 🌿 野生学魂\n- 已捕获：${context.capturedSpirits}只\n`;
    }

    // 咒语神殿
    if (context.match3) {
      const m = context.match3;
      prompt += '\n### 🗡️ 咒语神殿\n';
      if (m.remainingToday > 0) {
        prompt += `- 今日修炼次数：${m.remainingToday}次可用\n`;
      } else if (m.remainingToday === 0) {
        prompt += '- 今日修炼次数已用完（可用灵力购买额外次数）\n';
      }
    }

    // 试炼任务（作业）
    if (context.homework) {
      const hw = context.homework;
      prompt += '\n### 📋 试炼任务\n';
      if (hw.pending > 0) {
        prompt += `- ⚡ 待完成：${hw.pending}项任务\n`;
        if (hw.nearestDeadline) prompt += `- 最近截止：${hw.nearestDeadline}\n`;
      } else if (hw.pending === 0 && hw.total > 0) {
        prompt += '- 全部完成 ✅ 做得不错！\n';
      } else {
        prompt += '- 暂无任务\n';
      }
    }

    // 长老奖励
    if (context.rewards) {
      const rw = context.rewards;
      prompt += '\n### 🎁 长老奖励\n';
      if (rw.todayPoints > 0) {
        prompt += `- ⚡ 今日获得灵力：${rw.todayPoints}点\n`;
      }
    }

    // 交易请求
    if (context.tradeRequests !== undefined && context.tradeRequests > 0) {
      prompt += `\n### 🤝 交易请求\n- ⚡ 有${context.tradeRequests}条未处理的交换请求\n`;
    }

    // 章节进度
    if (context.chapter) {
      prompt += `\n### 📖 章节进度\n- 当前章节：${context.chapter.name || '序章'}\n`;
      if (context.chapter.description) prompt += `- 描述：${context.chapter.description}\n`;
    }
  }

  return prompt;
}

/**
 * POST /api/guide/chat
 * 学生与书院精灵文翁对话
 * 
 * Request: { message, context, history }
 *   - message: 学生输入的消息
 *   - context: 前端聚合的全系统状态对象（可选，有则注入 prompt）
 *   - history: 对话历史数组 [{role, content}]（可选，最多10轮）
 * 
 * Response: { reply }
 */
router.post('/chat', async (req, res) => {
  try {
    const { message, context, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: '消息不能为空' });
    }

    // 构建系统提示词（含状态上下文）
    const systemPrompt = buildSystemPrompt(context);

    // 构建消息数组
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    // 添加历史消息（最多10轮）
    if (history && Array.isArray(history)) {
      const recent = history.slice(-10);
      for (const msg of recent) {
        if ((msg.role === 'user' || msg.role === 'assistant') && msg.content) {
          messages.push({ role: msg.role, content: msg.content });
        }
      }
    }

    // 当前用户消息
    messages.push({ role: 'user', content: message.trim() });

    console.log(`[Guide] 学生消息: "${message.slice(0, 50)}..." → 调用 DeepSeek`);
    const reply = await callDeepSeek(messages, 1024);
    console.log(`[Guide] 文翁回复: "${reply.slice(0, 50)}..."`);

    res.json({ reply });
  } catch (error) {
    console.error('[Guide] Error:', error.message);
    // 兜底：如果 API 挂了，返回预设回复
    const fallbackReplies = [
      '唔…老夫这会儿有点迷糊，稍等片刻再试试？🦉',
      '灵力波动有点大，通讯暂时中断了，过一会儿再来找老夫吧～',
      '咳咳…年纪大了，信号不太好，你稍等一下再来？'
    ];
    const fallback = fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
    res.json({ reply: fallback, fallback: true });
  }
});

/**
 * POST /api/guide/greeting
 * 生成登录时的欢迎语（根据状态动态生成）
 * 
 * Request: { context }
 * Response: { greeting, alerts[] }
 */
router.post('/greeting', async (req, res) => {
  try {
    const { context } = req.body;

    // L1 本地规则：检查是否需要 Alert
    const alerts = [];

    if (context?.garden?.ripeCount > 0) {
      alerts.push({
        type: 'garden',
        priority: 'high',
        icon: '🌱',
        text: `有 ${context.garden.ripeCount} 颗灵果成熟了，快去收获！`
      });
    }

    if (context?.contractSpirit?.canEvolve) {
      alerts.push({
        type: 'evolution',
        priority: 'high',
        icon: '⚡',
        text: `${context.contractSpirit.name} 灵力满溢，可以进化了！`
      });
    }

    if (context?.contractSpirit?.isEgg) {
      alerts.push({
        type: 'hatch',
        priority: 'medium',
        icon: '🥚',
        text: '你的契约之魂还在蛋里，去花园劳作积累灵力孵化它吧！'
      });
    }

    if (context?.homework?.pending > 0) {
      alerts.push({
        type: 'homework',
        priority: 'medium',
        icon: '📋',
        text: `还有 ${context.homework.pending} 项试炼任务未完成` +
              (context.homework.nearestDeadline ? `，最近截止 ${context.homework.nearestDeadline}` : '')
      });
    }

    if (context?.tradeRequests > 0) {
      alerts.push({
        type: 'trade',
        priority: 'low',
        icon: '🤝',
        text: `有 ${context.tradeRequests} 条精灵交换请求等你处理`
      });
    }

    if (context?.match3?.remainingToday > 0) {
      alerts.push({
        type: 'match3',
        priority: 'low',
        icon: '🗡️',
        text: `咒语神殿今日还有 ${context.match3.remainingToday} 次修炼机会`
      });
    }

    if (context?.rewards?.todayPoints > 0) {
      alerts.push({
        type: 'reward',
        priority: 'low',
        icon: '🎁',
        text: `长老今天给了你 ${context.rewards.todayPoints} 点灵力奖励`
      });
    }

    // L2：用 DeepSeek 生成个性化的欢迎语
    const hasAlerts = alerts.length > 0;
    const topAlert = hasAlerts ? alerts[0].text : null;
    const studentName = context?.studentName || '年轻的使者';

    let greetingPrompt;
    if (hasAlerts) {
      greetingPrompt = `勤学使者「${studentName}」刚刚登录勤学大陆。最重要的一件事是：${topAlert}。请用文翁的口吻，生成一句亲切的欢迎语（20-40字），自然地提及这件最重要的事，结尾可以加一句鼓励。`;
    } else {
      greetingPrompt = `勤学使者「${studentName}」刚刚登录勤学大陆。当前使者状态平稳，没有特别紧急的事项。请用文翁的口吻，生成一句温暖的欢迎语（20-40字），可以建议使者去花园看看或者去神殿修炼。`;
    }

    try {
      const messages = [
        { role: 'system', content: buildSystemPrompt(context) },
        { role: 'user', content: greetingPrompt }
      ];
      const greeting = await callDeepSeek(messages, 200);
      res.json({ greeting, alerts });
    } catch {
      // API 失败就用本地模板
      const fallbackGreeting = hasAlerts
        ? `${studentName}，欢迎回来！${topAlert}`
        : `${studentName}，欢迎回到勤学大陆！今天想修炼哪一项呢？🦉`;
      res.json({ greeting: fallbackGreeting, alerts, fallback: true });
    }
  } catch (error) {
    console.error('[Guide] Greeting error:', error.message);
    res.json({
      greeting: '欢迎回来，年轻的使者！今天也要好好修炼哦～🦉',
      alerts: [],
      fallback: true
    });
  }
});

module.exports = router;
