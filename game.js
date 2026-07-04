const $ = (id) => document.getElementById(id);
const screens = [
  'screenQuiz','screenPolluted','screenGreen','screenMatch','screenReward','screenBattle'
];

const cardAssets = {
  buddy: { name: '巴迪', img: 'assets/buddy.jpeg', reward: 0, type: '生态圈' },
  niuniu: { name: '扭扭', img: 'assets/niuniu.jpeg', reward: 2600, type: '生态圈' },
  sloth: { name: '树懒', img: 'assets/sloth.jpeg', reward: 2600, type: '生态圈' },
  jellyfish: { name: '水母', img: 'assets/jellyfish.jpeg', reward: 3000, type: '生态圈' },
  dewi: { name: '水灵 Dewi', img: 'assets/dewi.jpeg', reward: 6000, type: '生态圈' },
  solis: { name: '小光 Solis', img: 'assets/solis.jpeg', reward: 5000, type: '生态圈' },
  rocket: { name: '火箭', img: 'assets/rocket.jpeg', reward: 10000, type: '宇宙圈' },
  blackhole: { name: '黑洞', img: 'assets/blackhole.jpeg', reward: 50000, type: '宇宙圈' }
};

const state = {
  carbonKg: Number(localStorage.getItem('atozCarbonKg') || 0),
  collection: JSON.parse(localStorage.getItem('atozCollection') || '[]'),
  blackholeUnlocked: localStorage.getItem('atozBlackholeUnlocked') === 'yes',

  puzzlePositions: [],
  puzzleSelected: null,

  levelIndex: 0,
  levelScore: 0,
  timeLeft: 30,
  timerId: null,
  board: [],
  selectedLine: [],

  battle: null
};

const levels = [
  { name: '第一关', time: 30, target: 30000, size: 7, poisonRate: 0.10, germRate: 0.10 },
  { name: '第二关', time: 28, target: 45000, size: 7, poisonRate: 0.14, germRate: 0.13 },
  { name: '第三关', time: 25, target: 60000, size: 7, poisonRate: 0.18, germRate: 0.16 }
];

function save() {
  localStorage.setItem('atozCarbonKg', String(state.carbonKg));
  localStorage.setItem('atozCollection', JSON.stringify(state.collection));
  localStorage.setItem('atozBlackholeUnlocked', state.blackholeUnlocked ? 'yes' : 'no');
}

function showScreen(id) {
  screens.forEach(s => $(s).classList.toggle('active', s === id));
  updateAssetBar();
  if (id === 'screenGreen') renderCollection();
}

function updateAssetBar() {
  $('assetKg').textContent = `${state.carbonKg.toLocaleString()} kg`;
  $('assetTon').textContent = `${Math.floor(state.carbonKg / 1000).toLocaleString()} t`;
}

function addCarbon(amount) {
  state.carbonKg += amount;
  if (state.carbonKg >= 100000 && !state.blackholeUnlocked) {
    state.blackholeUnlocked = true;
    addCardToCollection('blackhole');
    state.carbonKg += cardAssets.blackhole.reward;
    setTimeout(() => {
      alert('隐藏角色解锁：黑洞！额外获得 50,000kg 游戏碳信用，已存入碳资产。');
      updateAssetBar();
      renderCollection();
    }, 200);
  }
  save();
  updateAssetBar();
}

function addCardToCollection(key) {
  state.collection.push({ key, at: Date.now() });
  save();
}

function renderCollection() {
  const wrap = $('collection');
  wrap.innerHTML = '';
  if (state.collection.length === 0) {
    wrap.innerHTML = '<div class="message-box">还没有角色卡。完成微藻吸碳连线关卡后会随机抽取。</div>';
  } else {
    state.collection.slice().reverse().forEach((entry) => {
      const meta = cardAssets[entry.key];
      const div = document.createElement('div');
      div.className = 'collection-card';
      div.innerHTML = `<img src="${meta.img}" alt="${meta.name}"><strong>${meta.name}</strong><small>${meta.type}</small>`;
      wrap.appendChild(div);
    });
  }
  const tons = Math.floor(state.carbonKg / 1000);
  $('giftHint').textContent = tons >= 100
    ? `已达到 ${tons} 吨，可提示玩家到 GMBB Algae Eats 兑换神秘礼物。`
    : `目前 ${tons} 吨；达到 100 吨可获得神秘礼物提示。`;
}

// Quiz
Array.from(document.querySelectorAll('.big-choice')).forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.answer === 'oxygen') {
      showScreen('screenGreen');
    } else {
      setupPuzzle();
      showScreen('screenPolluted');
    }
  });
});

// Puzzle
function setupPuzzle() {
  state.puzzlePositions = Array.from({ length: 9 }, (_, i) => i);
  do { shuffle(state.puzzlePositions); } while (isPuzzleSolved());
  state.puzzleSelected = null;
  $('puzzleMessage').textContent = '你选择了 CO₂，地球被污染了。完成拼图后，Buddy 会带你回到绿色地球。';
  renderPuzzle();
}

function isPuzzleSolved() {
  return state.puzzlePositions.every((v, i) => v === i);
}

function renderPuzzle() {
  const board = $('puzzleBoard');
  board.innerHTML = '';
  state.puzzlePositions.forEach((originalIndex, displayIndex) => {
    const tile = document.createElement('button');
    tile.className = 'puzzle-tile';
    const row = Math.floor(originalIndex / 3);
    const col = originalIndex % 3;
    tile.style.backgroundPosition = `${col * 50}% ${row * 50}%`;
    tile.title = `拼图 ${displayIndex + 1}`;
    if (state.puzzleSelected === displayIndex) tile.classList.add('selected');
    tile.addEventListener('click', () => clickPuzzleTile(displayIndex));
    board.appendChild(tile);
  });
}

function clickPuzzleTile(index) {
  if (state.puzzleSelected === null) {
    state.puzzleSelected = index;
  } else if (state.puzzleSelected === index) {
    state.puzzleSelected = null;
  } else {
    const a = state.puzzleSelected;
    const b = index;
    [state.puzzlePositions[a], state.puzzlePositions[b]] = [state.puzzlePositions[b], state.puzzlePositions[a]];
    state.puzzleSelected = null;
    if (isPuzzleSolved()) {
      renderPuzzle();
      $('puzzleMessage').textContent = '拼图完成！其实氧气才是人类的需求。我们要减少过量二氧化碳，让地球重新绿化。';
      setTimeout(() => showScreen('screenGreen'), 1600);
      return;
    }
  }
  renderPuzzle();
}
$('reshufflePuzzle').addEventListener('click', setupPuzzle);

// Home buttons
$('startMatch').addEventListener('click', () => startMatch(0));
$('exitMatch').addEventListener('click', () => { stopTimer(); showScreen('screenGreen'); });
$('rewardHomeBtn').addEventListener('click', () => showScreen('screenGreen'));
$('resetAll').addEventListener('click', () => {
  if (!confirm('确定要重置碳资产与角色卡吗？')) return;
  state.carbonKg = 0;
  state.collection = [];
  state.blackholeUnlocked = false;
  save();
  updateAssetBar();
  renderCollection();
});

// Match game
const tokenMeta = {
  algae: { icon: '🟢', label: '微藻' },
  co2: { icon: 'CO₂', label: '二氧化碳' },
  poison: { icon: '☠️', label: '毒气' },
  germ: { icon: '🦠', label: '病菌' },
  oxygen: { icon: '✨', label: '氧气' }
};

function startMatch(levelIndex) {
  state.levelIndex = levelIndex;
  state.levelScore = 0;
  state.selectedLine = [];
  const level = levels[levelIndex];
  state.timeLeft = level.time;
  state.board = Array.from({ length: level.size * level.size }, () => randomToken(level));
  $('levelTitle').textContent = level.name;
  $('targetScore').textContent = level.target.toLocaleString();
  $('levelScore').textContent = '0';
  $('timer').textContent = state.timeLeft;
  $('matchMessage').textContent = `${level.name}开始：在 ${level.time} 秒内完成 ${level.target.toLocaleString()}kg 游戏碳信用。`;
  renderMatchBoard();
  showScreen('screenMatch');
  stopTimer();
  state.timerId = setInterval(tickMatch, 1000);
}

function randomToken(level) {
  const r = Math.random();
  if (r < level.poisonRate) return 'poison';
  if (r < level.poisonRate + level.germRate) return 'germ';
  if (r < 0.54) return 'co2';
  if (r < 0.78) return 'algae';
  return 'oxygen';
}

function renderMatchBoard() {
  const level = levels[state.levelIndex];
  const board = $('matchBoard');
  board.style.gridTemplateColumns = `repeat(${level.size}, 1fr)`;
  board.innerHTML = '';
  state.board.forEach((token, index) => {
    const meta = tokenMeta[token];
    const btn = document.createElement('button');
    btn.className = `gem ${token}`;
    if (state.selectedLine.includes(index)) btn.classList.add('selected');
    btn.innerHTML = `<span class="icon">${meta.icon}</span><span class="label">${meta.label}</span>`;
    btn.addEventListener('click', () => selectGem(index));
    board.appendChild(btn);
  });
}

function selectGem(index) {
  if (state.timeLeft <= 0) return;
  const selected = state.selectedLine;
  if (selected.includes(index)) {
    const pos = selected.indexOf(index);
    state.selectedLine = selected.slice(0, pos + 1);
    renderMatchBoard();
    return;
  }
  if (selected.length === 0 || isAdjacent(selected[selected.length - 1], index, levels[state.levelIndex].size)) {
    state.selectedLine.push(index);
    renderMatchBoard();
  } else {
    $('matchMessage').textContent = '只能连接相邻格子。重新选择，或点击“清除选择”。';
  }
}

function isAdjacent(a, b, size) {
  const ar = Math.floor(a / size), ac = a % size;
  const br = Math.floor(b / size), bc = b % size;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

$('clearLine').addEventListener('click', () => {
  state.selectedLine = [];
  renderMatchBoard();
  $('matchMessage').textContent = '已清除选择。';
});

$('submitLine').addEventListener('click', submitLine);
function submitLine() {
  if (state.timeLeft <= 0) return;
  const selectedTokens = state.selectedLine.map(i => state.board[i]);
  const algae = selectedTokens.filter(t => t === 'algae').length;
  const co2 = selectedTokens.filter(t => t === 'co2').length;
  if (algae < 1 || co2 < 2) {
    $('matchMessage').textContent = '还不能吸碳：最低需要 1 个微藻 + 2 个 CO₂。';
    return;
  }
  const level = levels[state.levelIndex];
  const isBigBuddy = algae >= 2 && co2 >= 6;
  let gained = isBigBuddy ? 3000 : 300;
  const sets = Math.max(1, Math.min(algae, Math.floor(co2 / 2)));
  if (!isBigBuddy && sets > 1) gained += (sets - 1) * 300;

  const toClear = new Set(state.selectedLine);
  if (isBigBuddy) {
    state.selectedLine.forEach(idx => {
      neighbors(idx, level.size).forEach(n => {
        if (state.board[n] === 'poison' || state.board[n] === 'germ') toClear.add(n);
      });
    });
    const detox = Array.from(toClear).filter(i => state.board[i] === 'poison' || state.board[i] === 'germ').length;
    gained += detox * 200;
  }

  toClear.forEach(idx => { state.board[idx] = randomToken(level); });
  state.selectedLine = [];
  state.levelScore += gained;
  addCarbon(gained);
  $('levelScore').textContent = state.levelScore.toLocaleString();
  $('matchMessage').textContent = isBigBuddy
    ? `大巴迪出现！清除毒气/病菌，获得 ${gained.toLocaleString()}kg，已存入碳资产。`
    : `吸碳成功！获得 ${gained.toLocaleString()}kg，已存入碳资产。`;
  renderMatchBoard();
  if (state.levelScore >= level.target) levelClear();
}

function neighbors(idx, size) {
  const list = [];
  const r = Math.floor(idx / size), c = idx % size;
  [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr,dc]) => {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) list.push(nr * size + nc);
  });
  return list;
}

function tickMatch() {
  state.timeLeft -= 1;
  $('timer').textContent = state.timeLeft;
  if (state.timeLeft <= 0) {
    stopTimer();
    const level = levels[state.levelIndex];
    if (state.levelScore >= level.target) {
      levelClear();
    } else {
      $('matchMessage').textContent = `时间到！本关获得 ${state.levelScore.toLocaleString()}kg，未达到 ${level.target.toLocaleString()}kg。可以重新挑战。`;
      setTimeout(() => {
        if (confirm('重新挑战这一关吗？')) startMatch(state.levelIndex);
        else showScreen('screenGreen');
      }, 700);
    }
  }
}
function stopTimer() {
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = null;
}

function levelClear() {
  stopTimer();
  const rewardKey = drawRewardCard();
  const meta = cardAssets[rewardKey];
  addCardToCollection(rewardKey);
  addCarbon(meta.reward);
  $('rewardTitle').textContent = `获得角色卡：${meta.name}`;
  $('rewardImage').src = meta.img;
  $('rewardImage').alt = meta.name;
  $('rewardText').textContent = `${levels[state.levelIndex].name}通关！${meta.name} 已加入角色卡收藏，额外 ${meta.reward.toLocaleString()}kg 游戏碳信用已存入碳资产。`;
  const hasNext = state.levelIndex + 1 < levels.length;
  $('nextLevelBtn').textContent = hasNext ? `进入${levels[state.levelIndex + 1].name}` : '三关完成，回到绿色地球';
  $('nextLevelBtn').onclick = () => hasNext ? startMatch(state.levelIndex + 1) : showScreen('screenGreen');
  showScreen('screenReward');
}

function drawRewardCard() {
  const pool = [
    ['sloth', 20], ['niuniu', 20], ['jellyfish', 30], ['solis', 15], ['dewi', 10], ['rocket', 5]
  ];
  const r = Math.random() * 100;
  let acc = 0;
  for (const [key, weight] of pool) {
    acc += weight;
    if (r < acc) return key;
  }
  return 'niuniu';
}

// Battle game
const ecoRoles = [
  { key: 'buddy', name: '巴迪', className: 'buddy' },
  { key: 'niuniu', name: '扭扭', className: 'niuniu' },
  { key: 'sloth', name: '树懒', className: 'sloth' },
  { key: 'jellyfish', name: '水母', className: 'jellyfish' },
  { key: 'dewi', name: '水灵', className: 'dewi' },
  { key: 'solis', name: '小光', className: 'solis' }
];

$('startBattle').addEventListener('click', startBattle);
$('newBattle').addEventListener('click', startBattle);
$('exitBattle').addEventListener('click', () => showScreen('screenGreen'));
$('sortHand').addEventListener('click', () => { sortHand(state.battle.hands[0]); renderBattle(); });
$('playCards').addEventListener('click', userPlayCards);
$('passTurn').addEventListener('click', userPass);

function makeDeck() {
  const deck = [];
  ecoRoles.forEach(role => {
    for (let n = 1; n <= 9; n++) deck.push({ ...role, num: n, cosmic: false, id: `${role.key}-${n}` });
  });
  deck.push({ key: 'rocket', name: '火箭', className: 'rocket', num: 10, cosmic: true, id: 'rocket' });
  deck.push({ key: 'blackhole', name: '黑洞', className: 'blackhole', num: 11, cosmic: true, id: 'blackhole' });
  return deck;
}

function startBattle() {
  const deck = makeDeck();
  shuffle(deck);
  const hands = [deck.slice(0, 18), deck.slice(18, 36), deck.slice(36, 54)];
  const leftover = deck.slice(54);
  let priorityHolder = hands.findIndex(hand => hand.some(c => c.key === 'buddy' && c.num === 1));
  if (priorityHolder < 0) priorityHolder = 0;
  hands[priorityHolder].push(...leftover);
  hands.forEach(sortHand);
  state.battle = {
    hands,
    selected: [],
    currentPlayer: priorityHolder,
    currentTrick: null,
    lastPlayer: null,
    passes: 0,
    over: false,
    names: ['你', '电脑 A', '电脑 B']
  };
  $('battleLog').textContent = `${state.battle.names[priorityHolder]} 拥有优先1号巴迪，先出牌。`;
  showScreen('screenBattle');
  renderBattle();
  if (priorityHolder !== 0) setTimeout(cpuLoop, 700);
}

function sortHand(hand) {
  const order = { buddy: 1, niuniu: 2, sloth: 3, jellyfish: 4, dewi: 5, solis: 6, rocket: 7, blackhole: 8 };
  hand.sort((a,b) => (a.num - b.num) || (order[a.key] - order[b.key]));
}

function renderBattle() {
  const battle = state.battle;
  if (!battle) return;
  $('currentPlayerName').textContent = battle.names[battle.currentPlayer];
  $('tableCombo').textContent = battle.currentTrick ? comboLabel(battle.currentTrick) : '无';
  $('cpuAcount').textContent = battle.hands[1].length;
  $('cpuBcount').textContent = battle.hands[2].length;
  $('playCards').disabled = battle.currentPlayer !== 0 || battle.over;
  $('passTurn').disabled = battle.currentPlayer !== 0 || battle.over || !battle.currentTrick;

  const handWrap = $('playerHand');
  handWrap.innerHTML = '';
  battle.hands[0].forEach((card, index) => {
    const btn = document.createElement('button');
    btn.className = `play-card ${card.className}`;
    if (battle.selected.includes(index)) btn.classList.add('selected');
    btn.innerHTML = `<div class="role">${card.name}</div><div class="num">${card.cosmic ? (card.key === 'rocket' ? '🚀' : '🕳') : card.num}</div><div class="type">${card.cosmic ? '宇宙圈' : '生态圈'}</div>`;
    btn.addEventListener('click', () => {
      if (battle.currentPlayer !== 0 || battle.over) return;
      const pos = battle.selected.indexOf(index);
      if (pos >= 0) battle.selected.splice(pos, 1);
      else battle.selected.push(index);
      renderBattle();
    });
    handWrap.appendChild(btn);
  });
}

function analyzeCards(cards) {
  if (!cards || cards.length === 0 || cards.length > 3) return null;
  const keys = cards.map(c => c.key).sort().join('|');
  if (cards.length === 2 && keys === 'blackhole|rocket') {
    return { type: 'ultimate', strength: 999, cards, label: '终极组合：火箭 + 黑洞' };
  }
  if (cards.length === 1) {
    return { type: 'single', strength: cards[0].num, cards, label: `单牌 ${cards[0].name}${cards[0].cosmic ? '' : cards[0].num + '号'}` };
  }
  if (cards.length === 2) {
    const isSpecialPair = cards.some(c => c.key === 'buddy' && c.num === 9) && cards.some(c => c.key === 'niuniu' && c.num === 9);
    if (isSpecialPair) return { type: 'pair', strength: 9.5, cards, label: '超级双牌：巴迪9号 + 扭扭9号' };
    const sameNum = cards.every(c => !c.cosmic) && cards[0].num === cards[1].num && cards[0].key !== cards[1].key;
    if (sameNum) return { type: 'pair', strength: cards[0].num, cards, label: `双牌 ${cards[0].num}号` };
    return null;
  }
  if (cards.length === 3) {
    const hasBuddy9 = cards.some(c => c.key === 'buddy' && c.num === 9);
    const hasNiuNiu9 = cards.some(c => c.key === 'niuniu' && c.num === 9);
    const hasCosmic = cards.some(c => c.cosmic);
    if (hasBuddy9 && hasNiuNiu9 && hasCosmic) {
      return { type: 'triple', strength: 99, cards, label: '超级三牌：巴迪9号 + 扭扭9号 + 宇宙圈' };
    }
    const ecoCards = cards.filter(c => !c.cosmic);
    const roles = new Set(cards.map(c => c.key));
    const sameNum = ecoCards.length === 3 && ecoCards.every(c => c.num === ecoCards[0].num) && roles.size === 3;
    if (sameNum) return { type: 'triple', strength: ecoCards[0].num, cards, label: `三牌 ${ecoCards[0].num}号` };
    return null;
  }
}

function canBeat(combo, current) {
  if (!combo) return false;
  if (!current) return true;
  if (combo.type === 'ultimate') return true;
  if (current.type === 'ultimate') return false;
  return combo.type === current.type && combo.strength > current.strength;
}

function comboLabel(combo) {
  if (!combo) return '无';
  return combo.label;
}

function userPlayCards() {
  const battle = state.battle;
  const selectedIndexes = battle.selected.slice().sort((a,b) => b - a);
  const cards = selectedIndexes.map(i => battle.hands[0][i]);
  const combo = analyzeCards(cards);
  if (!combo) {
    $('battleLog').textContent = '这个组合不符合规则。请重新选择。';
    return;
  }
  if (!canBeat(combo, battle.currentTrick)) {
    $('battleLog').textContent = `这组牌还不能大过桌面组合：${comboLabel(battle.currentTrick)}。`;
    return;
  }
  playCombo(0, selectedIndexes, combo);
}

function userPass() {
  const battle = state.battle;
  if (!battle.currentTrick) {
    $('battleLog').textContent = '你现在拥有出牌权，不能 Pass，必须先出牌。';
    return;
  }
  passPlayer(0);
}

function playCombo(player, selectedIndexesDesc, combo) {
  const battle = state.battle;
  selectedIndexesDesc.forEach(i => battle.hands[player].splice(i, 1));
  battle.selected = [];
  battle.lastPlayer = player;
  battle.passes = 0;
  if (combo.type === 'ultimate') {
    battle.currentTrick = null;
    battle.currentPlayer = player;
    $('battleLog').textContent = `${battle.names[player]} 出了 ${combo.label}，拿回出牌权。`;
  } else {
    battle.currentTrick = combo;
    battle.currentPlayer = (player + 1) % 3;
    $('battleLog').textContent = `${battle.names[player]} 出了 ${combo.label}。`;
  }
  if (battle.hands[player].length === 0) return endBattle(player);
  renderBattle();
  if (battle.currentPlayer !== 0) setTimeout(cpuLoop, 700);
}

function passPlayer(player) {
  const battle = state.battle;
  battle.passes += 1;
  $('battleLog').textContent = `${battle.names[player]} Pass。`;
  if (battle.passes >= 2 && battle.lastPlayer !== null) {
    battle.currentPlayer = battle.lastPlayer;
    battle.currentTrick = null;
    battle.passes = 0;
    $('battleLog').textContent = `两人 Pass，${battle.names[battle.lastPlayer]} 拿回出牌权。`;
  } else {
    battle.currentPlayer = (player + 1) % 3;
  }
  renderBattle();
  if (battle.currentPlayer !== 0) setTimeout(cpuLoop, 700);
}

function cpuLoop() {
  const battle = state.battle;
  if (!battle || battle.over || battle.currentPlayer === 0) return;
  const p = battle.currentPlayer;
  const choice = findCpuPlay(battle.hands[p], battle.currentTrick);
  if (!choice) {
    passPlayer(p);
  } else {
    playCombo(p, choice.indexes.sort((a,b) => b - a), choice.combo);
  }
}

function findCpuPlay(hand, current) {
  const candidates = [];
  // singles
  hand.forEach((card, i) => {
    const combo = analyzeCards([card]);
    if (canBeat(combo, current)) candidates.push({ indexes: [i], combo });
  });
  // pairs
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const combo = analyzeCards([hand[i], hand[j]]);
      if (canBeat(combo, current)) candidates.push({ indexes: [i,j], combo });
    }
  }
  // triples
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      for (let k = j + 1; k < hand.length; k++) {
        const combo = analyzeCards([hand[i], hand[j], hand[k]]);
        if (canBeat(combo, current)) candidates.push({ indexes: [i,j,k], combo });
      }
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a,b) => (a.combo.type === 'ultimate') - (b.combo.type === 'ultimate') || a.combo.strength - b.combo.strength || a.indexes.length - b.indexes.length);
  if (!current) {
    candidates.sort((a,b) => a.indexes.length - b.indexes.length || a.combo.strength - b.combo.strength);
  }
  return candidates[0];
}

function endBattle(winner) {
  const battle = state.battle;
  battle.over = true;
  if (winner === 0) {
    addCarbon(10000);
    $('battleLog').textContent = '你最快出完牌，获得胜利！额外 10,000kg 游戏碳信用已存入碳资产。';
  } else {
    $('battleLog').textContent = `${battle.names[winner]} 最快出完牌。你输了，再挑战一次！`;
  }
  renderBattle();
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

updateAssetBar();
renderCollection();
