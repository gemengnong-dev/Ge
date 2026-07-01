/**
 * pokemon-type-restrictions.js
 * 宝可梦类型限制系统
 * 
 * 规则：不同系别只能捕获特定类型的宝可梦
 * - etymo（词源系）→ 妖精系、超能力系
 * - order（语法系） → 钢系、岩石系、格斗系
 * - sprachgefuehl（语感系） → 一般系、飞行系、电系
 */

// 系别可捕获的宝可梦类型（按 Pokedex 主要类型）
const SPECIES_TYPE_MAP = {
  etymo: {
    label: '词源系',
    allowedTypes: ['Fairy', 'Psychic', 'Normal'],  // 妖精、超能力、一般（补充）
    icon: '📚',
    description: '擅长词根词源，可捕获妖精系和超能力系宝可梦'
  },
  order: {
    label: '语法系',
    allowedTypes: ['Steel', 'Rock', 'Fighting', 'Ground'],  // 钢、岩石、格斗、地面
    icon: '📏',
    description: '擅长语法规则，可捕获钢系和岩石系宝可梦'
  },
  sprachgefuehl: {
    label: '语感系',
    allowedTypes: ['Normal', 'Flying', 'Electric', 'Dragon'],  // 一般、飞行、电、龙
    icon: '🎵',
    description: '擅长语感培养，可捕获一般系和飞行系宝可梦'
  }
};

// 宝可梦类型映射（根据 POKEMON_DATA 中的主要类型）
const POKEMON_TYPE_MAP = {
  // 词源系可捕获（妖精、超能力）
  'pikachu': 'Electric',         // 会被语感系捕获
  'eevee': 'Normal',             // 三系都可
  'mewtwo': 'Psychic',          // 词源系
  'mew': 'Psychic',             // 词源系
  'togepi': 'Fairy',            // 词源系
  'togetic': 'Fairy',           // 词源系
  'togekiss': 'Fairy',         // 词源系
  'gardevoir': 'Psychic',       // 词源系
  'sylveon': 'Fairy',           // 词源系
  'whimsicott': 'Fairy',        // 词源系
  'hatterene': 'Psychic',       // 词源系

  // 语法系可捕获（钢、岩石、格斗）
  'beldum': 'Steel',           // 语法系
  'metang': 'Steel',           // 语法系
  'metagross': 'Steel',        // 语法系
  'lucario': 'Fighting',       // 语法系
  'ferroseed': 'Grass',        // 偏钢
  'ferrothorn': 'Grass',       // 偏钢
  'aegislash': 'Steel',        // 语法系
  'duraludon': 'Steel',        // 语法系

  // 语感系可捕获（一般、飞行、电）
  'pidgey': 'Normal',           // 语感系
  'pidgeotto': 'Normal',        // 语感系
  'pidgeot': 'Normal',          // 语感系
  'pikachu': 'Electric',        // 语感系
  'raichu': 'Electric',         // 语感系
  'doduo': 'Normal',            // 语感系
  'dodrio': 'Normal',           // 语感系
  'dragonite': 'Dragon',        // 语感系
  'charizard': 'Fire',          // 偏飞行

  // 通用（三系都可捕获）
  'magikarp': 'Water',          // 三系都可
  'gyarados': 'Water',          // 三系都可
  'charizard': 'Fire',          // 三系都可（偏飞行给语感系）
  'venusaur': 'Grass',         // 三系都可
  'blastoise': 'Water',         // 三系都可
  'snorlax': 'Normal',         // 三系都可
  'lapras': 'Water',            // 三系都可
  'mewtwo': 'Psychic',         // 词源系
  'mew': 'Psychic',            // 词源系
};

/**
 * 检查某个系别是否可以捕获某个宝可梦
 * @param {string} species - 系别（etymo/order/sprachgefuehl）
 * @param {string} pokemonName - 宝可梦名称
 * @returns {boolean}
 */
function canCatchPokemon(species, pokemonName) {
  const pkmType = POKEMON_TYPE_MAP[pokemonName] || 'Normal';
  const allowedTypes = SPECIES_TYPE_MAP[species]?.allowedTypes || [];
  
  // 通用宝可梦（三系都可）
  const universalPokemon = ['magikarp', 'gyarados', 'charizard', 'venusaur', 'blastoise', 'snorlax', 'lapras'];
  if (universalPokemon.includes(pokemonName)) return true;
  
  return allowedTypes.includes(pkmType);
}

/**
 * 获取某个系别可以捕获的所有宝可梦
 * @param {string} species 
 * @returns {string[]} 宝可梦名称数组
 */
function getCatchablePokemon(species) {
  const allowedTypes = SPECIES_TYPE_MAP[species]?.allowedTypes || [];
  const universalPokemon = ['magikarp', 'gyarados', 'charizard', 'venusaur', 'blastoise', 'snorlax', 'lapras'];
  
  return Object.entries(POKEMON_TYPE_MAP)
    .filter(([name, type]) => allowedTypes.includes(type) || universalPokemon.includes(name))
    .map(([name]) => name);
}

/**
 * 获取捕获概率加成（基于系别匹配度）
 * @param {string} species 
 * @param {string} pokemonName 
 * @returns {number} 概率倍数（1.0 = 基础概率）
 */
function getCatchBonus(species, pokemonName) {
  if (canCatchPokemon(species, pokemonName)) {
    const pkmType = POKEMON_TYPE_MAP[pokemonName] || 'Normal';
    const allowedTypes = SPECIES_TYPE_MAP[species]?.allowedTypes || [];
    
    // 完全匹配系别 → 1.5倍概率
    if (allowedTypes.includes(pkmType)) return 1.5;
    
    // 通用宝可梦 → 1.0倍概率（基础）
    return 1.0;
  }
  
  // 不匹配 → 0.5倍概率（很难捕获）
  return 0.5;
}

// 导出（如果在浏览器环境）
if (typeof window !== 'undefined') {
  window.SPECIES_TYPE_MAP = SPECIES_TYPE_MAP;
  window.POKEMON_TYPE_MAP = POKEMON_TYPE_MAP;
  window.canCatchPokemon = canCatchPokemon;
  window.getCatchablePokemon = getCatchablePokemon;
  window.getCatchBonus = getCatchBonus;
}

// 导出（如果在 Node 环境）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SPECIES_TYPE_MAP,
    POKEMON_TYPE_MAP,
    canCatchPokemon,
    getCatchablePokemon,
    getCatchBonus
  };
}
