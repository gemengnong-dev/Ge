/**
 * B3U5 The Value of Money 题库数据库
 * window.farmQuestions - farming（种田）题库（单词/语法填空类）
 * window.bossQuests   - clue_collection（副本）题库（阅读理解/完形类）
 *
 * 字段说明：
 *   id          唯一ID
 *   unit        单元名称
 *   worksheet  工作表名称
 *   taskName    任务名称
 *   type        题型
 *   question    题目文本
 *   answer      正确答案（或 options 数组 for 多选题）
 *   studyPoints 奖励学魂币（答对获得）
 *   difficulty  难度 1-3
 *
 * clue_collection 额外字段：
 *   clues[]     线索碎片 {clueText, unlockText, questions[]}
 *   bossChallenge 终极Boss题 {bossText, question, options, answer}
 */

// ===================== FARMING 题库（日常答题） =====================
window.farmQuestions = [
  // ── WS01: Listening and Speaking ──────────────────────────
  {
    id: "B3U5_WS01_Q01", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The two rich brothers made ______ bet on whether a man could survive with a million-pound note.",
    answer: "a", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q02", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "Henry was lost in London, ______ (wear) ragged clothes and having no money.",
    answer: "wearing", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q03", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The old man ______ (hug) his granddaughter tightly when he saw her at the airport.",
    answer: "hugged", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q04", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "When you are in trouble, don't hesitate ______ (ask) for help.",
    answer: "to ask", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q05", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "She has great ______ (patient) with young children.",
    answer: "patience", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q06", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "He was spotted ______ (wander) around the streets late at night.",
    answer: "wandering", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q07", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "I was about to leave ______ it started to rain.",
    answer: "when", studyPoints: 5, difficulty: 2
  },
  {
    id: "B3U5_WS01_Q08", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The teacher was kind ______ all the students in the class.",
    answer: "to", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q09", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The young man went to the American consulate ______ (seek) help.",
    answer: "to seek", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q10", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ (honest) speaking, I don't think it's a good idea.",
    answer: "Honestly", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q11", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "We met each other ______ accident on the train to London.",
    answer: "by", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q12", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "He doesn't dare ______ (argue) with his father about his future career.",
    answer: "(to) argue", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_Q13", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The two brothers gave Henry an envelope, ______ (tell) him not to open it until 2 o'clock.",
    answer: "telling", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q14", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ (eventual), Henry managed to return the bank note to the brothers.",
    answer: "Eventually", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q15", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "It is the million-pound note ______ changes Henry's life completely.",
    answer: "that", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_Q16", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ the contrary, he didn't feel angry at all about their bet.",
    answer: "On", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q17", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The poor man walked on the street ______ rags, looking hungry and tired.",
    answer: "in", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q18", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The story is set ______ London in the early 20th century.",
    answer: "in", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_Q19", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "Can you account ______ your absence from the meeting yesterday?",
    answer: "for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_Q20", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The latest findings ______ (indicate) that money can't really buy happiness.",
    answer: "indicate", studyPoints: 5, difficulty: 1
  },

  // ── WS01: 语篇填空 ──────────────────────────
  {
    id: "B3U5_WS01_D01", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry Adams, an American businessman, found himself lost in London without any money. While he was walking outside the American consulate, he was called by two rich brothers who gave him an envelope containing a million-pound bank note. The brothers had made a bet about what would happen to a man with such a note. At first, Henry was confused and had no idea what to do.",
    question: "Henry Adams, an American businessman, found himself ______ (lose) in London without any money.",
    answer: "lost", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_D02", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry Adams, an American businessman, found himself lost in London without any money. While he was walking outside the American consulate, he was called by two rich brothers who gave him an envelope containing a million-pound bank note.",
    question: "While he ______ (walk) outside the American consulate, he was called by two rich brothers.",
    answer: "was walking", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_D03", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nTwo rich brothers gave Henry an envelope. It was ______ gave him the million-pound note that changed his life completely.",
    question: "...two rich brothers ______ gave him an envelope.",
    answer: "who/that", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS01_D04", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nThe brothers had made a bet about what would happen to a man with a million-pound bank note. They wanted to see if someone could survive for a month with only this note but no actual cash.",
    question: "The brothers had made ______ bet about what would happen to a man with such a note.",
    answer: "a", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_D05", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nAt first, when Henry received the note, he was confused and had no idea what to do or how to use it. He didn't understand why anyone would give him so much money.",
    question: "At first, Henry was ______ (confuse) and had no idea what to do.",
    answer: "confused", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_D06", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry went into a restaurant. The owner looked at his ragged clothes and treated him coldly because of his poor appearance. But everything changed after the owner saw the bank note.",
    question: "...the owner treated him ______ (cold) because of his poor appearance.",
    answer: "coldly", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS01_D07", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nAfter the restaurant owner saw the million-pound note, everyone's attitude changed completely. They were shocked by the large amount of money and treated Henry like a king.",
    question: "...everyone's attitude changed ______ (complete).",
    answer: "completely", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_D08", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nThey were all shocked by the large amount of money on the bank note. No one had ever seen such a thing before.",
    question: "They were all ______ (shock) by the large amount of money.",
    answer: "shocked", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_D09", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nLater, Henry discovered that people were nice to him only because of the note. He realized the truth about human nature — everyone cared about money more than anything else.",
    question: "...he discovered ______ people were nice to him only because of the note.",
    answer: "that", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS01_D10", unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "语篇填空：Henry's London Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nThe whole experience taught Henry an important lesson about the value of money. He learned that money can change people's attitudes, but it cannot buy true friendship or happiness.",
    question: "...taught him ______ important lesson about the value of money.",
    answer: "an", studyPoints: 5, difficulty: 1
  },

  // ── WS02: Reading and Thinking ──────────────────────────
  {
    id: "B3U5_WS02_Q01", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The man ______ (seat) on the bench is a famous financial expert.",
    answer: "seated", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q02", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "It is the first time that he ______ (master) the basic rules of money management.",
    answer: "has mastered", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS02_Q03", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The ______ (wise) of using money properly is taught in this unit.",
    answer: "wisdom", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q04", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The plan ______ (discuss) tomorrow will focus on rational wealth use.",
    answer: "to be discussed", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS02_Q05", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ (obvious), money can't buy happiness and spiritual wealth.",
    answer: "Obviously", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q06", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "...he has a clear attitude towards ______ value of money.",
    answer: "the", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q07", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "Young people should learn to make plans ______ their daily expenses.",
    answer: "for", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q08", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ is unwise to spend all your money without thinking about the future.",
    answer: "It", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q09", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "His ______ (choose) to help the poor with his money moved everyone.",
    answer: "choice", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q10", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "We made the plan ______ the basis of the facts.",
    answer: "on", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q11", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "The young man applied ______ a loan to start his business.",
    answer: "for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_Q12", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "I sent him a gift in return ______ his help.",
    answer: "for", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q13", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "Don't hesitate ______ (ask) the teacher for advice.",
    answer: "to ask", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q14", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "Please arrange these numbers ______ sequence.",
    answer: "in", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q15", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "...get a loan ______ (pay) for his college tuition.",
    answer: "to pay", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q16", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "______ (judge) from his expression, he must have won the bet.",
    answer: "Judging", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_Q17", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "...reduce the use of plastic ______ (bag) to protect the environment.",
    answer: "bags", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q18", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "It's impolite to ignore others when they ______ (communicate).",
    answer: "are communicating", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_Q19", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "You must apologize ______ your parents for your unreasonable anger.",
    answer: "to", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_Q20", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "基础单词填空", type: "blank_filling",
    question: "She kept trying and ______ (eventual) achieved her academic goal.",
    answer: "eventually", studyPoints: 5, difficulty: 1
  },

  // ── WS02: 语篇填空 Teenagers & Money ──────────────────────────
  {
    id: "B3U5_WS02_D01", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nMoney management is a topic that concerns everyone, especially teenagers. We need money to meet our daily needs. Some teenagers ask their parents for money without limit and waste money on useless things like video games.",
    question: "...a topic that ______ (concern) everyone, especially teenagers.",
    answer: "concerns", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D02", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nWe need money to meet our daily needs like food, clothes and education. However, we should learn to use it wisely instead of spending it carelessly.",
    question: "We need money ______ (meet) our daily needs...",
    answer: "to meet", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D03", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nSome teenagers ask their parents for money without limit. They never think about how hard their parents work to earn this money.",
    question: "...ask their parents for money ______ limit.",
    answer: "without", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D04", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nMany teenagers waste money on useless things like video games or expensive snacks. This is a bad habit that should be changed.",
    question: "...waste money on ______ (use) things like video games.",
    answer: "useless", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D05", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nLearning the correct value of money is an important lesson for every teenager. It helps them grow into responsible adults.",
    question: "______ (learn) the correct value of money is an important lesson...",
    answer: "Learning", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_D06", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nWe should also learn to help others in need with our money. Sharing makes us happier than keeping everything for ourselves.",
    question: "...help ______ (other) in need.",
    answer: "others", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D07", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nTeenagers should learn to use money in meaningful and positive ways, such as buying books, helping others, or saving for the future.",
    question: "...use money in ______ (meaning) and positive ways.",
    answer: "meaningful", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D08", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nParents and teachers should guide teenagers to form a right attitude towards money. This guidance will benefit them throughout their lives.",
    question: "...guide teenagers ______ (form) a right attitude towards money.",
    answer: "to form", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D09", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nWe should avoid wasting money on things we don't really need. Every coin counts, and good habits start young.",
    question: "...avoid ______ (waste) money.",
    answer: "wasting", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS02_D10", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "语篇填空：Teenagers & Money", type: "discourse_filling",
    passage: "【Teenagers & Money · 语篇原文】\nUnderstanding money better helps teenagers make wise decisions. It's not about how much you have, but how well you use it.",
    question: "...helps teenagers understand money ______ (well).",
    answer: "better", studyPoints: 5, difficulty: 1
  },

  // ── WS02: 选词填空 Money Phrases ──────────────────────────
  {
    id: "B3U5_WS02_P01", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "The old man was dressed ______ and looked very poor.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "in rags", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P02", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "I found the missing key ______ while cleaning the room.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "by accident", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P03", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "He didn't refuse the offer. ______, he accepted it gladly.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "On the contrary", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS02_P04", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "The police officer who was ______ helped the lost child find his way home.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "on duty", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P05", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "We made our decision ______ the survey results.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "on the basis of", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS02_P06", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "If you need any help, please don't ______ ask me.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "hesitate to", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P07", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "The teacher asked the students to arrange the events ______.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "in sequence", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P08", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "She gave me a beautiful gift ______ for my help with her project.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "in return", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P09", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "How can you ______ your long absence from the meeting?",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "account for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS02_P10", unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "选词填空：Money Phrases", type: "phrase_choice",
    question: "______ the budget, we still need to discuss it further.",
    options: ["on the basis of","by accident","in return","hesitate to","in sequence","on duty","in rags","on the contrary","as for","account for"],
    answer: "As for", studyPoints: 6, difficulty: 2
  },

  // ── WS03: Discovering Useful Structures ──────────────────────────
  {
    id: "B3U5_WS03_M01", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "-______ we go swimming or skiing this weekend? -Either is OK. It's up to you.",
    answer: "Shall", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M02", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "She ______ have been caught in the heavy traffic. If so, she won't arrive here by five.",
    answer: "may/might", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M03", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "Peter ______ be really difficult at times even if he's a nice person in general.",
    answer: "can", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M04", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "I ______ go to the cinema this Saturday. Would you like to go with me?",
    answer: "may/might", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M05", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "I ______ really appreciate it if you hold a positive attitude toward the hardship.",
    answer: "would", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS03_M06", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "You ______ be Carol. You haven't changed a bit after all these years.",
    answer: "must", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M07", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "I ______ say that the computer would provide a clear answer to that.",
    answer: "dare", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS03_M08", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "...where I ______ to decide which way to go.",
    answer: "need", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M09", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "...So it ______ be reliable.",
    answer: "must/should", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_M10", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "情态动词填空", type: "modal_verb",
    question: "...every student ______ wear school uniforms while at school.",
    answer: "shall/must", studyPoints: 6, difficulty: 2
  },

  // ── WS03: 单词填空 ──────────────────────────
  {
    id: "B3U5_WS03_W01", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "______ (normal), there are more boys fond of football in a school.",
    answer: "Normally", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W02", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "Weather ______ (permit), we'll go to visit the Great Wall.",
    answer: "permitting", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_W03", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "It is said that this subject is ______ (option) in that school.",
    answer: "optional", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W04", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "A popular ______ (say) goes, \"It is easier to change the source of a river than a person's nature.\"",
    answer: "saying", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W05", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "...the keys to ______ (maintain) a healthy life.",
    answer: "maintaining", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_W06", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "My monitor got ______ (break), so could you please help me repair it?",
    answer: "broken", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W07", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "...it is good manners ______ (shake) hands with those you meet for the first time.",
    answer: "to shake", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_W08", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "______ is often the case, he usually studies deep into the night before the exam.",
    answer: "As", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W09", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "...is willing ______ (give) me a hand when I am caught in hardships.",
    answer: "to give", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS03_W10", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "单词填空", type: "blank_filling",
    question: "...speaking to your mother ______ a rude manner.",
    answer: "in", studyPoints: 5, difficulty: 1
  },

  // ── WS03: 选词填空 ──────────────────────────
  {
    id: "B3U5_WS03_C01", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The two rich brothers made a ______ on whether Henry could survive with the note.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "bet", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C02", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The restaurant owner ______ Henry when he entered the restaurant in rags.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "spotted", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C03", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "Henry didn't ______ to order a big meal, even though he had no money.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "hesitate", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C04", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The owner's face showed great ______ when he saw the million-pound note.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "patience", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C05", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The opening ______ of the story takes place outside the American consulate.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "scene", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C06", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "Henry's strange behavior ______ that he was hiding something.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "indicated", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C07", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "It seemed ______ that the owner let Henry eat without paying.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "odd", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C08", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The envelope was ______ the table, waiting for Henry to pick it up.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "beneath", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C09", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "The brothers wanted the note to ______ as a test of Henry's character.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "serve", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS03_C10", unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "选词填空：Money & Story Words", type: "word_choice",
    question: "They decided to ______ the meeting until Henry returned the note.",
    options: ["patience","hesitate","bet","scene","serve","spot","indicate","odd","beneath","postpone"],
    answer: "postpone", studyPoints: 6, difficulty: 2
  },

  // ── WS04: 词汇变形 ──────────────────────────
  {
    id: "B3U5_WS04_T01", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "叙述者n. → 叙述v. → 叙述n.",
    answer: "narrator; narrate; narration", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T02", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "耐心n. → 耐心的adj. → 耐心地adv.",
    answer: "patience; patient; patiently", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T03", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "表明v. → 迹象n.",
    answer: "indicate; indication", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T04", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "忽视v. → 无知的adj. → 无知n.",
    answer: "ignore; ignorant; ignorance", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T05", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "犹豫v. → 犹豫n.",
    answer: "hesitate; hesitation", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T06", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "智慧n. → 明智的adj. → 明智地adv.",
    answer: "wisdom; wise; wisely", studyPoints: 7, difficulty: 3
  },
  {
    id: "B3U5_WS04_T07", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "词汇变形", type: "word_transformation",
    question: "选择n. → 选择v.(过去式/分词)",
    answer: "choice; choose; chose; chosen", studyPoints: 7, difficulty: 3
  },

  // ── WS04: 单词填空 ──────────────────────────
  {
    id: "B3U5_WS04_W01", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...he got rapid ______ (promote), and ended up as a manager.",
    answer: "promotion", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W02", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...I forgot ______ (leave) the time.",
    answer: "to leave", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W03", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...Chinese New Year ______ (celebrate).",
    answer: "celebrations", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W04", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "______ (indeed), we are all unique in our personalities.",
    answer: "Indeed", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W05", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...went ______ (downstairs) for lunch.",
    answer: "downstairs", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W06", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...pursue ______ (I) dream.",
    answer: "my", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W07", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...attention to their ______ (externally) beauty.",
    answer: "external", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W08", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...walks ______ (relax) along the broad street.",
    answer: "relaxedly", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS04_W09", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "Why are you ______ (frown) at me?",
    answer: "frowning", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS04_W10", unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "单词填空", type: "blank_filling",
    question: "...best way to the ______ (stair).",
    answer: "stairs", studyPoints: 5, difficulty: 1
  },

  // ── WS05: 重点词汇&短语 ──────────────────────────
  {
    id: "B3U5_WS05_E01", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "打赌",
    answer: "bet", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E02", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "场景;场面",
    answer: "scene", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E03", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "发现",
    answer: "spot", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E04", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "领事馆",
    answer: "consulate", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E05", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "推迟",
    answer: "postpone", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E06", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "犹豫",
    answer: "hesitate", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E07", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "最后;终于",
    answer: "eventually", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E08", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "表明",
    answer: "indicate", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E09", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "在......下面",
    answer: "beneath", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E10", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "奇怪的",
    answer: "odd", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E11", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "意图",
    answer: "intention", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E12", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "拥抱",
    answer: "hug", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E13", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "歌剧",
    answer: "opera", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E14", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "职员",
    answer: "clerk", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_E15", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "词汇翻译", type: "chinese_to_english",
    question: "追求",
    answer: "pursue", studyPoints: 5, difficulty: 1
  },

  // ── WS05: 短语翻译 ──────────────────────────
  {
    id: "B3U5_WS05_P01", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "打赌",
    answer: "make a bet", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P02", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "偶然;意外地",
    answer: "by accident", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P03", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "相反",
    answer: "on the contrary", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P04", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "衣衫褴褛",
    answer: "in rags", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P05", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "关于;至于",
    answer: "as for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P06", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "解释;说明",
    answer: "account for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P07", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "以......为基础",
    answer: "on the basis of", studyPoints: 7, difficulty: 2
  },
  {
    id: "B3U5_WS05_P08", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "作为回报",
    answer: "in return", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P09", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "按顺序",
    answer: "in sequence", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_P10", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "短语翻译", type: "phrase_translation",
    question: "冒险",
    answer: "take a chance", studyPoints: 6, difficulty: 2
  },

  // ── WS05: 单词填空 ──────────────────────────
  {
    id: "B3U5_WS05_W01", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "They made ______ bet on the result of the sailing race.",
    answer: "a", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W02", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "...you must have ______ (patient) with your students.",
    answer: "patience", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W03", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "I was about ______ (leave) home when it began to rain heavily.",
    answer: "to leave", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W04", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "I met my old friend ______ accident in the supermarket yesterday.",
    answer: "by", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W05", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "The young man ______ (spot) by the police while walking in the street.",
    answer: "was spotted", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_W06", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "He doesn't dare ______ (argue) with his boss about the plan.",
    answer: "(to) argue", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_W07", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "The story is set in London ______ the 19th century.",
    answer: "in", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W08", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "______ (honest) speaking, I don't like the way he behaves.",
    answer: "Honestly", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W09", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "The two brothers were very kind ______ the poor young man.",
    answer: "to", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W10", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "The note ______ (write) by the two brothers changed Henry's life.",
    answer: "written", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_W11", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "On the contrary, he didn't feel angry ______ all.",
    answer: "at", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W12", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "The man walked on the street ______ rags, looking hungry.",
    answer: "in", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_W13", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "Can you account ______ your absence from the meeting?",
    answer: "for", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_W14", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "______ (judge) from his appearance, he must be rich.",
    answer: "Judging", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_W15", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "单词填空", type: "blank_filling",
    question: "She kept trying and ______ (eventual) achieved her goal.",
    answer: "eventually", studyPoints: 5, difficulty: 1
  },

  // ── WS05: 语篇填空 ──────────────────────────
  // 【统一背景】The Million Pound Bank Note 亨利·亚当斯在伦敦的奇遇
  {
    id: "B3U5_WS05_D01", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry Adams was an American businessman who came to London by accident. One day, two rich brothers gave him an envelope containing a million-pound bank note as part of a bet.",
    question: "Henry Adams was ______ American businessman.",
    answer: "an", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D02", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry found himself stranded in London with no money and no friends. He was walking hopelessly outside the American consulate when he was called by two rich brothers.",
    question: "...found himself ______ (strand) in London with no money.",
    answer: "stranded", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_D03", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nWhile Henry was walking hopelessly outside the consulate, he was called by two rich brothers who offered him an envelope.",
    question: "While he ______ (walk) hopelessly outside the consulate.",
    answer: "was walking", studyPoints: 6, difficulty: 2
  },
  {
    id: "B3U5_WS05_D04", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nThe envelope contained a million-pound bank note. The brothers had made a bet about what would happen to a man with such a note.",
    question: "...envelope ______ (contain) a million-pound bank note.",
    answer: "containing", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D05", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry went to a restaurant. The owner treated him coldly at first because of his ragged clothes, but his attitude changed completely after seeing the note.",
    question: "...treated him ______ (cold) at first.",
    answer: "coldly", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D06", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nAfter the owner saw the million-pound note, everyone's attitude changed completely. They were all shocked by the large amount of money.",
    question: "...attitude changed ______ (complete).",
    answer: "completely", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D07", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nWhen Henry opened the envelope and saw the million-pound note, he couldn't believe his eyes. He thought it was a mistake or a joke.",
    question: "He couldn't believe ______ eyes.",
    answer: "his", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D08", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nHenry experienced a series of adventures during that month in London. Some people were kind to him because of the note.",
    question: "...series of ______ (adventure).",
    answer: "adventures", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D09", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nSome people were kind to Henry while others were jealous of his sudden wealth. He learned that money could reveal people's true nature.",
    question: "Some were kind, ______ others were jealous.",
    answer: "while", studyPoints: 5, difficulty: 1
  },
  {
    id: "B3U5_WS05_D10", unit: "B3U5", worksheet: "重点词汇&短语",
    taskName: "语篇填空：Henry's Adventure", type: "discourse_filling",
    passage: "【The Million Pound Bank Note · 语篇原文】\nIn the end, Henry realized that the true value in life was love and friendship, not money. He met Portia and they fell in love.",
    question: "...true ______ (valuable) in life was love and friendship.",
    answer: "value", studyPoints: 5, difficulty: 1
  }
];

// ===================== BOSS 副本题库 =====================
window.bossQuests = [
  {
    id: "BOSS_B3U5_WS01_A",
    unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "阅读理解A：The Million Pound Bank Note",
    totalClues: 3,
    clues: [
      {
        clueId: 1,
        clueText: "Mark Twain's story follows Henry Adams, stranded penniless in London. Two wealthy brothers make a bet about a million-pound note.",
        unlockText: "✨ Clue Unlocked! You now know Henry's trouble and the brothers' bet.",
        questions: [
          {
            id: 1,
            question: "Why do the two brothers give Henry the note?",
            options: ["A. To help him survive", "B. To settle their disagreement", "C. To test his honesty", "D. To make him famous"],
            answer: "B"
          }
        ]
      },
      {
        clueId: 2,
        clueText: "At a restaurant, the owner looks down on Henry for ragged clothes. But the note shocks him, and he offers a free meal.",
        unlockText: "✨ Clue Unlocked! The note changes people's attitudes lightning fast.",
        questions: [
          {
            id: 2,
            question: "How does the owner react to the note?",
            options: ["A. Calls police", "B. Refuses it", "C. Offers free meal", "D. Asks to cash it"],
            answer: "C"
          }
        ]
      },
      {
        clueId: 3,
        clueText: "Henry becomes famous; people invite him to dinners and treat him well. He meets Portia and falls in love.",
        unlockText: "✨ Clue Unlocked! Fame and love come with the note.",
        questions: []
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Solve the mystery of people's true intentions!",
      question: "What can we infer about people inviting Henry to dinners?",
      options: ["A. They care about Henry truly", "B. They're impressed by the note", "C. They want to help the poor", "D. They're the brothers' friends"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS01_B",
    unit: "B3U5", worksheet: "Listening and Speaking",
    taskName: "阅读理解B：Money's Uses & Limits",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "Money can buy many things but not health, true friendship or direct happiness. Wealth alone can't replace care and real connections.",
        unlockText: "✨ Clue Unlocked! You learn what money CANNOT buy.",
        questions: [
          {
            id: 6,
            question: "Which can money buy according to the passage?",
            options: ["A. True friendship", "B. Good health directly", "C. Better living conditions", "D. Genuine happiness"],
            answer: "C"
          }
        ]
      },
      {
        clueId: 2,
        clueText: "Money is a tool to improve life, not a master. We should use it wisely instead of being controlled by it.",
        unlockText: "✨ Clue Unlocked! You get the right attitude toward money.",
        questions: [
          {
            id: 5,
            question: "What does the saying mean?",
            options: ["A. Money controls life", "B. Serve money well", "C. Control money, not vice versa", "D. Money is always helpful"],
            answer: "C"
          }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Master the core idea of money!",
      question: "What is the main idea of the passage?",
      options: ["A. Money solves all problems", "B. Money has uses and limitations", "C. Money is the most important thing", "D. Money buys happiness indirectly"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS02_A",
    unit: "B3U5", worksheet: "Reading and Thinking",
    taskName: "阅读理解：Personality & Spending",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "Cambridge researchers analyzed 77,000 transactions. Spending matching personality links to higher life satisfaction.",
        unlockText: "✨ Clue Unlocked! Personality affects spending and happiness.",
        questions: [
          {
            id: 4,
            question: "What do transaction results imply?",
            options: ["A. Extroverts earn more", "B. Spending reflects personality", "C. Brits are daring", "D. Personality affects happiness"],
            answer: "D"
          }
        ]
      },
      {
        clueId: 2,
        clueText: "A second test: extroverts spending in clubs felt happier than introverts in bookstores.",
        unlockText: "✨ Clue Unlocked! The link between spending and satisfaction is real.",
        questions: [
          {
            id: 5,
            question: "What's the purpose of the second experiment?",
            options: ["A. Compare habits", "B. Confirm the personality link", "C. Prove money buys happiness", "D. See free money speed"],
            answer: "B"
          }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Get the researcher's advice!",
      question: "What might Sandra Matz suggest?",
      options: ["A. Earn more money", "B. Help low-income groups", "C. Be self-aware of spending", "D. Fulfill basic needs first"],
      answer: "C",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS03_A",
    unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "阅读理解A：Money Games for Kids",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "Four money games help kids learn finance. Buy It Right teaches prices; Money Match Me tests coin knowledge.",
        unlockText: "✨ Clue Unlocked! Basic money games for young kids.",
        questions: [
          {
            id: 1,
            question: "Skill focus of Buy It Right?",
            options: ["A. Business concepts", "B. Recognize coins", "C. Count money", "D. Consider prices"],
            answer: "D"
          },
          {
            id: 2,
            question: "Youngest age limit game?",
            options: ["A. Buy It Right", "B. Money Bags", "C. Money Match Me", "D. Pay Day"],
            answer: "C"
          }
        ]
      },
      {
        clueId: 2,
        clueText: "Money Bags (7+) counts coins; Pay Day (8+) simulates paychecks and savings interest.",
        unlockText: "✨ Clue Unlocked! Advanced games for older kids.",
        questions: []
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Find the game similarity!",
      question: "What do Money Bags and Pay Day share?",
      options: ["A. Add bills", "B. Most money wins", "C. Budget skills", "D. Earn savings interest"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS03_B",
    unit: "B3U5", worksheet: "Discovering Useful Structures",
    taskName: "阅读理解B：Financial Literacy for Kids",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "October is Financial Planning Month. Kids need financial literacy: budget, save, manage debt.",
        unlockText: "✨ Clue Unlocked! Why kids learn money skills.",
        questions: [
          {
            id: 1,
            question: "Why financial literacy for kids?",
            options: ["A. Avoid debt", "B. Get happiness", "C. Be experts", "D. Smart money view"],
            answer: "D"
          }
        ]
      },
      {
        clueId: 2,
        clueText: "Parents should be role models; let kids budget and save for charity.",
        unlockText: "✨ Clue Unlocked! How parents teach financial skills.",
        questions: [
          {
            id: 2,
            question: "Parent's way to teach?",
            options: ["A. Set example", "B. Open store", "C. Shop alone", "D. Solve issues"],
            answer: "A"
          },
          {
            id: 3,
            question: "Ramirez's suggestion?",
            options: ["A. Praise efforts", "B. Donate charity", "C. Save for a cause", "D. Earn money"],
            answer: "C"
          }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Master financial education core!",
      question: "What's the key to kids' financial literacy?",
      options: ["A. School courses only", "B. Parental guidance + practice", "C. Earn money early", "D. Avoid spending"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS04_A",
    unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "七选五：Make a Personal Budget",
    totalClues: 4,
    clues: [
      {
        clueId: 1,
        clueText: "Making a budget keeps finances in order. It relies on balance—cut one area to spend more on another.",
        unlockText: "✨ Clue Unlocked! Budget basics: balance is key.",
        questions: [
          { id: 1, question: "1空答案？", options: ["A. Create expense list","B. Balance matters","C. Total income","D. Monthly income","E. Gather info","F. Unsure spending","G. Variable expenses"], answer: "B" }
        ]
      },
      {
        clueId: 2,
        clueText: "Gather bank/credit card statements first. More info helps make a better budget.",
        unlockText: "✨ Clue Unlocked! Step1: collect all financial papers.",
        questions: [
          { id: 2, question: "2空答案？", options: ["A. Create expense list","B. Balance matters","C. Total income","D. Monthly income","E. Gather info","F. Unsure spending","G. Variable expenses"], answer: "E" }
        ]
      },
      {
        clueId: 3,
        clueText: "Calculate monthly income. Use net pay if taxes are deducted automatically.",
        unlockText: "✨ Clue Unlocked! Step2: figure out your monthly income.",
        questions: [
          { id: 3, question: "3空答案？", options: ["A. Create expense list","B. Balance matters","C. Total income","D. Monthly income","E. Gather info","F. Unsure spending","G. Variable expenses"], answer: "D" }
        ]
      },
      {
        clueId: 4,
        clueText: "List all monthly expenses. Split into fixed (same cost) and variable (changing cost).",
        unlockText: "✨ Clue Unlocked! Step3: list and categorize expenses.",
        questions: [
          { id: 4, question: "4空答案？", options: ["A. Create expense list","B. Balance matters","C. Total income","D. Monthly income","E. Gather info","F. Unsure spending","G. Variable expenses"], answer: "A" },
          { id: 5, question: "5空答案？", options: ["A. Create expense list","B. Balance matters","C. Total income","D. Monthly income","E. Gather info","F. Unsure spending","G. Variable expenses"], answer: "G" }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Master budget-making steps!",
      question: "What's the final step of making a budget?",
      options: ["A. Gather papers", "B. Calculate income", "C. Adjust expenses", "D. List fixed costs"],
      answer: "C",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS04_B",
    unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "完形填空：The Crossing Guard",
    totalClues: 5,
    clues: [
      {
        clueId: 1,
        clueText: "It's -20℃. I sit warm in the car, while Sam stands in the cold as a crossing guard. I feel sorry for driving.",
        unlockText: "✨ Clue Unlocked! Cold morning and Sam's work.",
        questions: [
          { id: 1, question: "1空：A.wisely B.comfortably C.secretly D.quietly", answer: "B", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 2, question: "2空：A.wisely B.comfortably C.secretly D.quietly", answer: "C", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] }
        ]
      },
      {
        clueId: 2,
        clueText: "Sam has worked 3 years. Unlike other guards, he's friendly—remembers kids' names and cares about them.",
        unlockText: "✨ Clue Unlocked! Sam's warm personality.",
        questions: [
          { id: 3, question: "3空：A.wisely B.comfortably C.secretly D.quietly", answer: "A", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 4, question: "4空：A.wisely B.comfortably C.secretly D.quietly", answer: "D", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 5, question: "5空：A.wisely B.comfortably C.secretly D.quietly", answer: "A", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] }
        ]
      },
      {
        clueId: 3,
        clueText: "Our talks are full of kindness. He shares family stories and sent a gentle message about valuing kids.",
        unlockText: "✨ Clue Unlocked! Sam's kind acts.",
        questions: [
          { id: 6, question: "6空：A.wisely B.comfortably C.secretly D.quietly", answer: "B", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 7, question: "7空：A.wisely B.comfortably C.secretly D.quietly", answer: "C", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 8, question: "8空：A.wisely B.comfortably C.secretly D.quietly", answer: "B", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 9, question: "9空：A.wisely B.comfortably C.secretly D.quietly", answer: "C", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] }
        ]
      },
      {
        clueId: 4,
        clueText: "Mornings are busy—drivers honk. Sam protects kids firmly. He's watched my kids grow.",
        unlockText: "✨ Clue Unlocked! Sam's responsibility.",
        questions: [
          { id: 10, question: "10空：A.wisely B.comfortably C.secretly D.quietly", answer: "C", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 11, question: "11空：A.wisely B.comfortably C.secretly D.quietly", answer: "D", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 12, question: "12空：A.wisely B.comfortably C.secretly D.quietly", answer: "D", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] }
        ]
      },
      {
        clueId: 5,
        clueText: "Sam turns the crossing warm. He waves and greets everyone. He holds the neighborhood together.",
        unlockText: "✨ Clue Unlocked! Sam's big impact.",
        questions: [
          { id: 13, question: "13空：A.wisely B.comfortably C.secretly D.quietly", answer: "B", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 14, question: "14空：A.wisely B.comfortably C.secretly D.quietly", answer: "D", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] },
          { id: 15, question: "15空：A.wisely B.comfortably C.secretly D.quietly", answer: "B", options: ["A.wisely","B.comfortably","C.secretly","D.quietly"] }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Understand Sam's true value!",
      question: "What does Sam bring to the community?",
      options: ["A. Strict rules", "B. Warm connections", "C. Fast traffic", "D. Rich knowledge"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS04_C",
    unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "阅读理解A：Financial Education",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "Cambridge study: kids with school financial education save more as adults—30% more savings accounts by 25.",
        unlockText: "✨ Clue Unlocked! Financial education boosts saving habits.",
        questions: [
          { id: 1, question: "Main study finding?", options: ["A. More math","B. Better saving habits","C. Bad money skills","D. Debt problem"], answer: "B" }
        ]
      },
      {
        clueId: 2,
        clueText: "Financial literacy means delayed gratification: wait for better rewards instead of immediate ones.",
        unlockText: "✨ Clue Unlocked! Key skill: delayed gratification.",
        questions: [
          { id: 2, question: "Delayed gratification meaning?", options: ["A. Spend fast","B. Wait for better rewards","C. No spending","D. Borrow money"], answer: "B" }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Extra benefit of financial education!",
      question: "What extra benefit does the study find?",
      options: ["A. Richer students","B. Better planning skills","C. Better grades","D. Lower education cost"],
      answer: "B",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS04_D",
    unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "阅读理解B：Real Million-Pound Notes",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "The story's million-pound notes are real! UK's 'giants' (1M) and 'titans' (100M) were for bank use only.",
        unlockText: "✨ Clue Unlocked! Real high-value banknotes exist.",
        questions: [
          { id: 1, question: "Why mention the story?", options: ["A. Raise topic","B. Question readers","C. Retell story","D. Support topic"], answer: "A" },
          { id: 2, question: "Giants/titans use?", options: ["A. Same size","B. Discount sale","C. Scottish banks","D. Bank internal use"], answer: "D" }
        ]
      },
      {
        clueId: 2,
        clueText: "9 1M notes issued 1948 for US aid. 7 destroyed, 2 kept by private collectors.",
        unlockText: "✨ Clue Unlocked! History of 1948 million-pound notes.",
        questions: [
          { id: 3, question: "1948 notes fact?", options: ["A. 7 destroyed in WWII","B. 2 private collections","C. 8B value now","D. Public use then"], answer: "B" }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Understand Mark Twain's skill!",
      question: "What's special about Mark Twain's story?",
      options: ["A. True history","B. Real banknotes","C. Humor from unrealistic situations","D. Serious money lessons"],
      answer: "C",
      studyPoints: 30
    }
  },
  {
    id: "BOSS_B3U5_WS04_E",
    unit: "B3U5", worksheet: "Listening and Talking & Reading for Writing",
    taskName: "阅读理解C：Advertising Views",
    totalClues: 2,
    clues: [
      {
        clueId: 1,
        clueText: "Different views on ads: some say ads lie; others say they help consumers with pricing.",
        unlockText: "✨ Clue Unlocked! Two opposite views on advertising.",
        questions: [
          { id: 4, question: "Why Godrej calls ads liars?", options: ["A. Harm body","B. Full of images","C. Change feelings","D. Goods for wealthy"], answer: "C" },
          { id: 5, question: "Calfee's ad benefit?", options: ["A. Control prices","B. Less interest","C. Avoid arguments","D. Good health"], answer: "A" }
        ]
      },
      {
        clueId: 2,
        clueText: "Neutral view: ads fund free programs. Author says ads need objective criticism.",
        unlockText: "✨ Clue Unlocked! Neutral view and author's attitude.",
        questions: [
          { id: 6, question: "Author's attitude?", options: ["A. Positive","B. Objective","C. Doubtful","D. Subjective"], answer: "B" }
        ]
      }
    ],
    bossChallenge: {
      bossText: "⚔️ BOSS ENCOUNTER: Core of advertising debate!",
      question: "What's the main focus of the passage?",
      options: ["A. Ad's harm","B. Ad's benefits","C. Different views on ads","D. Ad's history"],
      answer: "C",
      studyPoints: 30
    }
  }
];

// 实用工具函数
window.QuestionDB = {
  getRandomFarmQuestions(count = 5) {
    const shuffled = [...window.farmQuestions].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  },
  getRandomBossQuest() {
    return window.bossQuests[Math.floor(Math.random() * window.bossQuests.length)];
  },
  getFarmCount() {
    return window.farmQuestions ? window.farmQuestions.length : 0;
  },
  getBossCount() {
    return window.bossQuests ? window.bossQuests.length : 0;
  }
};