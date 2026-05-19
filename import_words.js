const db = require('./db');
const fs = require('fs');

// 从图片中提取的单词（Unit 1 & Unit 2）
const words = [
  // Unit 1
  { word: 'teenage', translation: '青少年的', difficulty: 1 },
  { word: 'volunteer', translation: '志愿者', difficulty: 1 },
  { word: 'debate', translation: '辩论', difficulty: 1 },
  { word: 'prefer', translation: '更喜欢', difficulty: 1 },
  { word: 'content', translation: '内容', difficulty: 1 },
  { word: 'movement', translation: '运动', difficulty: 1 },
  { word: 'greenhouse', translation: '温室', difficulty: 1 },
  { word: 'suitable', translation: '合适的', difficulty: 1 },
  { word: 'actually', translation: '实际上', difficulty: 1 },
  { word: 'challenge', translation: '挑战', difficulty: 1 },
  { word: 'title', translation: '标题', difficulty: 1 },
  { word: 'topic', translation: '话题', difficulty: 1 },
  { word: 'freshman', translation: '新生', difficulty: 1 },
  { word: 'literature', translation: '文学', difficulty: 2 },
  { word: 'extra', translation: '额外的', difficulty: 1 },
  { word: 'obviously', translation: '明显地', difficulty: 2 },
  { word: 'quit', translation: '停止', difficulty: 1 },
  { word: 'improve', translation: '改善', difficulty: 1 },
  { word: 'responsible', translation: '负责的', difficulty: 2 },
  { word: 'responsibility', translation: '责任', difficulty: 2 },
  { word: 'solution', translation: '解决方案', difficulty: 1 },
  { word: 'schedule', translation: '日程', difficulty: 1 },
  { word: 'adventure', translation: '冒险', difficulty: 1 },
  { word: 'expert', translation: '专家', difficulty: 1 },
  { word: 'youth', translation: '青年', difficulty: 1 },
  { word: 'survival', translation: '生存', difficulty: 2 },
  { word: 'behaviour', translation: '行为', difficulty: 2 },
  { word: 'attraction', translation: '吸引', difficulty: 2 },
  { word: 'focus', translation: '集中', difficulty: 1 },
  { word: 'addicted', translation: '上瘾的', difficulty: 2 },
  { word: 'adult', translation: '成年人', difficulty: 1 },
  { word: 'million', translation: '百万', difficulty: 1 },
  { word: 'recover', translation: '恢复', difficulty: 1 },
  
  // Unit 2
  { word: 'castle', translation: '城堡', difficulty: 1 },
  { word: 'apply', translation: '申请', difficulty: 1 },
  { word: 'visa', translation: '签证', difficulty: 1 },
  { word: 'rental', translation: '租金', difficulty: 2 },
  { word: 'pack', translation: '打包', difficulty: 1 },
  { word: 'amazing', translation: '令人惊奇的', difficulty: 1 },
  { word: 'arrangement', translation: '安排', difficulty: 2 },
  { word: 'extremely', translation: '极其', difficulty: 2 },
  { word: 'source', translation: '来源', difficulty: 1 },
  { word: 'narrow', translation: '狭窄的', difficulty: 1 },
  { word: 'flat', translation: '公寓', difficulty: 1 },
  { word: 'powerful', translation: '强大的', difficulty: 1 },
  { word: 'empire', translation: '帝国', difficulty: 2 },
  { word: 'emperor', translation: '皇帝', difficulty: 2 },
  { word: 'site', translation: '地点', difficulty: 1 },
  { word: 'official', translation: '官方的', difficulty: 1 },
  { word: 'recognise', translation: '认出', difficulty: 2 },
  { word: 'type', translation: '类型', difficulty: 1 },
  { word: 'flight', translation: '航班', difficulty: 1 },
  { word: 'accommodation', translation: '住宿', difficulty: 2 },
  { word: 'unique', translation: '独特的', difficulty: 1 },
  { word: 'path', translation: '小路', difficulty: 1 },
  { word: 'destination', translation: '目的地', difficulty: 2 },
  { word: 'other than', translation: '除了', difficulty: 2 },
  { word: 'admire', translation: '欣赏', difficulty: 2 },
  { word: 'architecture', translation: '建筑学', difficulty: 3 },
  { word: 'economy', translation: '经济', difficulty: 1 },
  { word: 'economic', translation: '经济的', difficulty: 2 },
  { word: 'document', translation: '文件', difficulty: 1 },
  { word: 'transport', translation: '交通', difficulty: 1 },
  { word: 'hug', translation: '拥抱', difficulty: 1 },
  { word: 'married', translation: '已婚的', difficulty: 1 },
  { word: 'contact', translation: '联系', difficulty: 1 },
  { word: 'cafe', translation: '咖啡馆', difficulty: 1 },
  { word: 'internet', translation: '互联网', difficulty: 1 },
  { word: 'check out', translation: '查看', difficulty: 2 }
];

console.log(`准备导入 ${words.length} 个单词...`);

const stmt = db.prepare('INSERT OR IGNORE INTO match3_words (word, translation, difficulty) VALUES (?, ?, ?)');

let successCount = 0;
let skipCount = 0;

for (const w of words) {
  try {
    const result = stmt.run(w.word, w.translation, w.difficulty);
    if (result.changes > 0) {
      successCount++;
      console.log(`✅ 导入: ${w.word} (${w.translation})`);
    } else {
      skipCount++;
      console.log(`⏭️  跳过: ${w.word} (已存在)`);
    }
  } catch (e) {
    console.error(`❌ 错误: ${w.word} - ${e.message}`);
  }
}

console.log(`\n导入完成！`);
console.log(`成功: ${successCount}`);
console.log(`跳过: ${skipCount}`);
console.log(`总计: ${words.length}`);

// 查看当前单词库
const total = db.prepare('SELECT COUNT(*) as count FROM match3_words').get();
console.log(`\n当前单词库总数: ${total.count}`);
