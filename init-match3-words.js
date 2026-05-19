// 初始化消消乐单词库
const defaultWords = [
  { word: 'apple', translation: '苹果', difficulty: 1 },
  { word: 'banana', translation: '香蕉', difficulty: 1 },
  { word: 'cat', translation: '猫', difficulty: 1 },
  { word: 'dog', translation: '狗', difficulty: 1 },
  { word: 'elephant', translation: '大象', difficulty: 2 },
  { word: 'flower', translation: '花', difficulty: 1 },
  { word: 'guitar', translation: '吉他', difficulty: 2 },
  { word: 'house', translation: '房子', difficulty: 1 },
  { word: 'icecream', translation: '冰淇淋', difficulty: 2 },
  { word: 'jacket', translation: '夹克', difficulty: 2 },
  { word: 'kite', translation: '风筝', difficulty: 1 },
  { word: 'lion', translation: '狮子', difficulty: 1 },
  { word: 'monkey', translation: '猴子', difficulty: 1 },
  { word: 'notebook', translation: '笔记本', difficulty: 2 },
  { word: 'orange', translation: '橙子', difficulty: 1 },
  { word: 'penguin', translation: '企鹅', difficulty: 2 }
];

console.log('默认单词列表：');
console.log(JSON.stringify(defaultWords, null, 2));

// 复制到剪贴板或手动添加到数据库
console.log('\nSQL 插入语句：');
defaultWords.forEach(w => {
  console.log(`INSERT OR IGNORE INTO match3_words (word, translation, difficulty, created_by) VALUES ('${w.word}', '${w.translation}', ${w.difficulty}, NULL);`);
});
