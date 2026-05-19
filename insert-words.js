const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'classroom.db');
const SQL = require('sql.js')();
const fileBuffer = fs.readFileSync(DB_PATH);
const db = new SQL.Database(fileBuffer);

const words = [
  ['apple', '苹果', 1],
  ['banana', '香蕉', 1],
  ['cat', '猫', 1],
  ['dog', '狗', 1],
  ['elephant', '大象', 2],
  ['flower', '花', 1],
  ['guitar', '吉他', 2],
  ['house', '房子', 1],
  ['icecream', '冰淇淋', 2],
  ['jacket', '夹克', 2],
  ['kite', '风筝', 1],
  ['lion', '狮子', 1],
  ['monkey', '猴子', 1],
  ['notebook', '笔记本', 2],
  ['orange', '橙子', 1],
  ['penguin', '企鹅', 2]
];

let inserted = 0;
words.forEach(([word, translation, difficulty]) => {
  try {
    db.run('INSERT OR IGNORE INTO match3_words (word, translation, difficulty) VALUES (?, ?, ?)', [word, translation, difficulty]);
    inserted++;
  } catch(e) {}
});

const data = db.export();
fs.writeFileSync(DB_PATH, Buffer.from(data));
console.log('成功插入', inserted, '个单词');
process.exit(0);
