// ゲームの数値はすべてここ。バランス調整はこのファイルだけで行う。
(function (root) {
  const CELL = 80, COLS = 9, ROWS = 12;

  // ---- 仲間 ----  form=攻撃の形  prop=性質。隣の相棒の性質が、自分の攻撃にまざる
  // cap: 1回の攻撃で当てられる数（「ひろがり」0〜4段目）。はじめは1つずつ、育つと一度にたくさん
  const UNITS = {
    hen: { name: 'にわとり', cost: 90, range: 200, rate: 1.35, dmg: 1, cap: [1, 2, 4, 9, 20], area: 0, form: 'たまご', formTip: '卵を飛ばす。連射がとくい', prop: 'again',
      A: ['ふたごの卵', '親子づれ', '卵の雨', 'にわとり大合唱'], B: ['かたい卵', '早起き', '金のとさか', '伝説の一番どり'] },
    farmer: { name: '農夫', cost: 110, range: 124, rate: 1.05, dmg: 1.4, cap: [1, 3, 7, 16, 40], area: 0, form: '鎌', formTip: 'まわりを刈りはらう。近くだけ', prop: 'crit',
      A: ['長い柄', '大振り', '回転刈り', '大車輪'], B: ['といだ鎌', 'すばやい腕', 'じいちゃんの鎌', '収穫名人'] },
    bee: { name: 'みつばち', cost: 120, range: 235, rate: .95, dmg: .8, cap: [1, 2, 4, 8, 17], area: 0, form: 'はち便', formTip: 'はちが野菜から野菜へ飛びまわる。遠くまで届く', prop: 'slow',
      A: ['2ひき目', '花畑の群れ', '巣箱まるごと', '黄金の大群'], B: ['とがった針', 'いそぎ便', 'ローヤルゼリー', '女王の号令'] },
    windy: { name: 'つむじ風', cost: 150, range: 185, rate: .36, dmg: .74, cap: [1, 3, 6, 14, 34], area: 46, form: 'つむじ風', formTip: '道に竜巻を置く。その場に残って巻き上げ続ける', prop: 'splash',
      A: ['ふくらむ風', '大つむじ', '竜巻', '大竜巻'], B: ['強い風', 'つづけ風', 'かまいたち', '嵐の目'] },
    mole: { name: 'もぐら', cost: 140, range: 170, rate: .62, dmg: 2.4, cap: [1, 3, 7, 16, 40], area: 50, form: 'もぐら', formTip: '野菜の足もとから飛び出す。土の中にも届く', prop: 'shell',
      A: ['大きな穴', '兄弟もぐら', '土けむり', '地ひびき'], B: ['かたい爪', '早ぼり', '鉄のつるはし', 'もぐら大将'] },
    cow: { name: '牛', cost: 175, range: 185, rate: .38, dmg: 4.4, cap: [2, 4, 9, 22, 55], area: 34, form: '突進', formTip: '道をさかのぼって走りぬける。間隔は長い', prop: 'knock',
      A: ['助走', '長い角', '牛の行進', '大行進'], B: ['ふみこみ', '牛乳パワー', '黄金の角', '横綱牛'] },
    cloud: { name: 'かみなり雲', cost: 200, range: 215, rate: .55, dmg: 3, cap: [1, 2, 3, 5, 10], area: 0, form: 'いなずま', formTip: '真上から雷を落とす。一瞬で届く', prop: 'chain',
      A: ['広がる雲', '二すじの雷', '雷雨', '神鳴り'], B: ['ふくらむ電気', 'せっかちな空', '青い雷', '空の主'] },
    scare: { name: 'かかし', cost: 160, range: 265, rate: .66, dmg: 2.7, cap: [2, 4, 8, 18, 45], area: 28, form: 'わら矢', formTip: '一直線に貫く矢。並んだ野菜にとくい', prop: 'stun',
      A: ['長いわら', '太いわら', '大わら矢', '一本道'], B: ['しめ縄', '早打ち', '魔よけの目', '田んぼの守り神'] },
  };
  const ORDER = ['hen', 'farmer', 'bee', 'windy', 'mole', 'cow', 'cloud', 'scare'];
  const PROPS = {
    again: { name: 'おかわり', tip: 'ときどき、もう一度攻撃する', color: '#ff8a5b', show: p => `もう一度 ${pct(P.again(p))}` },
    crit: { name: '大あたり', tip: 'ときどき大きく効き、お金も多くもらえる', color: '#ffc928', show: p => `${pct(P.crit(p))}で威力${P.critMul}倍` },
    slow: { name: 'みつ', tip: 'べとべとにして、足をおそくする', color: '#ffab1f', show: p => `速さ −${pct(P.slow(p))}` },
    splash: { name: 'うずまき', tip: '当たった所のまわりも巻きこむ', color: '#59c3d8', show: p => `まわり${P.splashN(p)}個・半径${Math.round(P.splashR(p))}` },
    shell: { name: 'からわり', tip: '葉や皮をはぎ、しばらく効きやすくする', color: '#b07a4f', show: p => `葉を+${P.peel(p)}枚・効きやすさ+${pct(P.mark(p))}` },
    knock: { name: 'どすこい', tip: '道の後ろへ押しもどす', color: '#8c7bd8', show: p => `${Math.round(P.knock(p))}もどす` },
    chain: { name: 'びりびり', tip: '近くの野菜へ次々に伝わる', color: '#6f8cff', show: p => `${P.chainN(p)}個へ伝わる` },
    stun: { name: 'びっくり', tip: 'ときどき、その場で立ちすくませる', color: '#f26fa5', show: p => `${pct(P.stun(p))}で${P.stunT.toFixed(1)}秒` },
  };
  const pct = v => Math.round(v * 100) + '%';
  // 性質の強さ p から実際の効果を出す式。表示も計算もここを使うので、ずれない
  const P = {
    again: p => .47 * p, crit: p => Math.min(.75, .17 * p), critMul: 4,
    slow: p => 1 - 1 / (1 + .62 * p), slowT: 2.2,
    splashN: p => Math.round(2.5 * p), splashR: p => 44 + 13 * p, splashD: .42,
    peel: p => Math.round(2 * p), mark: p => .42 * p, markT: 3,
    knock: p => 42 * p, knockCd: 1.1, chainN: p => Math.round(3 * p), chainR: 110, chainD: .64,
    stun: p => Math.min(.7, .25 * p), stunT: 1.1, stunCd: 2,
  };
  // 性質がどれだけ出るか: ひとりのとき / 相棒がいるとき / 同じ種類どうし
  const MIX = { solo: .45, own: 1, mate: 1, same: 1.7 };

  // ---- アップグレード ---- A=ひろがり（一度に当たる数） B=つよさ。3段目より上は、どちらか片方だけ
  const UP = {
    costA: [.8, 2, 6, 17], costB: [.7, 1.8, 5.5, 16], cross: 2, same: 1.12, refund: .7,
    A: { range: [1, 1.05, 1.12, 1.2, 1.3], area: [1, 1.2, 1.45, 1.75, 2.2], dmg: [1, 1, 1.15, 1.5, 2.3] },
    B: { dmg: [1, 1.5, 2.1, 3.7, 7], rate: [1, 1.1, 1.3, 1.6, 2.1], prop: [1, 1.12, 1.3, 1.6, 2.1] },
  };

  // ---- 野菜と果物 ---- size: 群れの中での数の割合（大きいほど少ない）  leak: 納屋に入られたときの痛手
  const CROPS = {
    strawberry: { name: 'いちご', hp: 1, sp: 1, size: 1, r: 15, trait: '小さくて数が多い' },
    carrot: { name: 'にんじん', hp: 1.3, sp: 1.65, size: 1.1, r: 16, trait: '足が速い' },
    turnip: { name: 'かぶ', hp: 3, sp: .9, size: 1.6, r: 18, trait: 'どっしりしている' },
    tomato: { name: 'トマト', hp: 3, sp: 1.1, size: 1.5, r: 17, trait: 'くせのない元気もの' },
    cabbage: { name: 'キャベツ', hp: 2, sp: .85, size: 2.6, r: 21, leaf: 4, trait: '1回当てるごとに葉が1枚むける。強い一撃でも1枚' },
    grape: { name: 'ぶどう', hp: 4, sp: .9, size: 3, r: 20, kids: ['berry', 6], trait: '収穫すると粒に分かれる' },
    corn: { name: 'とうもろこし', hp: 6, sp: .95, size: 3, r: 20, kids: ['popcorn', 5], trait: 'はじけて、足の速いポップコーンになる' },
    mikan: { name: 'みかん', hp: 2, sp: 1.35, size: 1, r: 15, trait: 'ころころ固まって転がってくる' },
    eggplant: { name: 'なす', hp: 9, sp: 1, size: 3, r: 20, trait: '中身がつまっている' },
    sweetpotato: { name: 'さつまいも', hp: 7, sp: 1, size: 3, r: 20, dig: 1, trait: '土にもぐって進む。もぐっている間は、もぐらしか届かない' },
    watermelon: { name: 'すいか', hp: 28, sp: .7, size: 9, r: 29, roll: 1, kids: ['slice', 2], trait: '転がるほど速くなり、2つに割れる' },
    apple: { name: 'りんご', hp: 8, sp: 1.2, size: 2.4, r: 18, trait: '元気に走ってくる' },
    pumpkin: { name: 'かぼちゃ', hp: 26, sp: .7, size: 8, r: 28, skin: .3, trait: 'かたい皮で効きめが3割に。半分まで収穫すると皮が割れる' },
    daikon: { name: 'だいこん', hp: 13, sp: 1.05, size: 3.4, r: 20, heavy: 1, trait: '根が深く、押しもどせない' },
    hakusai: { name: 'はくさい', hp: 5, sp: .85, size: 5, r: 24, leaf: 11, trait: '葉がとても多い' },
    broccoli: { name: 'ブロッコリー', hp: 16, sp: .85, size: 5, r: 23, grow: .16, trait: '放っておくと、どんどん元気になる' },
    peach: { name: 'もも', hp: 11, sp: 1.15, size: 3, r: 19, trait: 'やわらかいが足が速い' },
    pineapple: { name: 'パイナップル', hp: 24, sp: .9, size: 6, r: 24, thorn: 1, trait: 'トゲで、おそくなる・止まる・押されるのを受けつけない' },
    melon: { name: 'メロン', hp: 60, sp: .65, size: 14, r: 30, skin: .5, kids: ['slice', 3], trait: '大きくてかたく、切り分けると3つになる' },
    starfruit: { name: '星の実', hp: 8, sp: 1, size: 2.6, r: 18, dash: 1, trait: 'ときどき流れ星のように飛びだす' },
    berry: { name: 'ぶどうの粒', hp: .8, sp: 1.25, size: 1, r: 9, kid: 1 },
    popcorn: { name: 'ポップコーン', hp: 1, sp: 1.9, size: 1, r: 11, kid: 1 },
    slice: { name: '切り身', hp: 9, sp: 1.15, size: 2, r: 18, kid: 1 },
    boss: { name: '主', hp: 1, sp: .5, size: 1, r: 58, boss: 1 },
  };
  const val = t => CROPS[t].boss ? 0 : Math.max(1, Math.round(CROPS[t].hp ** .55 + (CROPS[t].leaf || 0) * .25));
  const leak = t => CROPS[t].boss ? 999 : CROPS[t].kid ? 1 : Math.max(1, Math.round(CROPS[t].size));

  // ---- 5つの面 ---- 座標は縦長（列,行）。横長の画面では縦横を入れ替えて使うので、道のりは同じになる
  const STAGES = [
    { name: '春の畑道', boss: '大王かぶ', waves: 20, units: 4, paths: [[[1, -1], [1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [4, 10]]], block: [[3, 10], [3, 11], [4, 11], [5, 11], [8, 5], [0, 2]],
      gold: 260, n: [9, 1.118], hp: [1, 1.142], bossHp: 760, dur: [10, 12], intro: { strawberry: 1, carrot: 3, turnip: 5, cabbage: 8, tomato: 10, grape: 13 } },
    { name: '夏のうずまき道', boss: '横綱すいか', waves: 30, units: 5, paths: [[[4, -1], [4, 1], [1, 1], [1, 10], [7, 10], [7, 3], [4, 3], [4, 7]]], block: [[3, 7], [5, 7], [4, 8], [3, 8], [5, 8], [8, 0], [0, 11]],
      gold: 300, n: [10, 1.108], hp: [1.05, 1.066], bossHp: 3000, dur: [10, 13], intro: { tomato: 1, carrot: 2, mikan: 4, corn: 7, eggplant: 10, cabbage: 13, sweetpotato: 16, watermelon: 20, grape: 24 } },
    { name: '秋の合流道', boss: 'でっぷりかぼちゃ', waves: 40, units: 6, paths: [[[1, -1], [1, 3], [4, 3], [4, 6], [1, 6], [1, 9], [7, 9], [7, 11], [4, 11]], [[7, -1], [7, 3], [4, 3], [4, 6], [1, 6], [1, 9], [7, 9], [7, 11], [4, 11]]], block: [[3, 11], [3, 10], [4, 10], [5, 10], [4, 0], [4, 1], [8, 7]],
      gold: 340, n: [11, 1.094], hp: [1.1, 1.055], bossHp: 7000, dur: [10, 13], intro: { apple: 2, strawberry: 1, sweetpotato: 5, grape: 8, corn: 11, mikan: 14, pumpkin: 16, cabbage: 21, eggplant: 24, watermelon: 28 } },
    { name: '冬の十字道', boss: '雪だるま大根', waves: 50, units: 7, paths: [[[2, -1], [2, 8], [6, 8], [6, 4], [0, 4], [0, 11], [4, 11]]], block: [[5, 11], [5, 10], [4, 10], [3, 10], [8, 1], [8, 2], [4, 6]],
      gold: 420, n: [12, 1.085], hp: [1.1, 1.06], bossHp: 16000, dur: [10, 14], intro: { mikan: 1, turnip: 1, carrot: 3, daikon: 6, hakusai: 10, broccoli: 15, sweetpotato: 20, corn: 24, pumpkin: 28, apple: 32, watermelon: 37, grape: 41 } },
    { name: '天空のふたまた道', boss: 'おてんとマト', waves: 60, units: 8, paths: [[[0, -1], [0, 3], [3, 3], [3, 7], [0, 7], [0, 10], [4, 10]], [[8, -1], [8, 3], [5, 3], [5, 7], [8, 7], [8, 10], [4, 10]]], block: [[4, 11], [3, 11], [5, 11], [4, 0], [4, 9]],
      gold: 720, n: [13, 1.0775], hp: [1, 1.039], bossHp: 20000, dur: [10, 14], intro: { peach: 3, strawberry: 1, tomato: 2, starfruit: 9, grape: 10, pineapple: 14, hakusai: 18, corn: 22, melon: 27, mikan: 31, broccoli: 35, pumpkin: 40, sweetpotato: 45, watermelon: 50 } },
  ];
  const RULE = { door: 100, speed: 74, waveBonus: w => 30 + 4 * w, gap: 1.6, linger: 8 };

  // ---- 永続アップグレード（たね） ----
  const PERMA = [
    { id: 'dmg', name: '力こぶ', desc: '仲間みんなの威力', step: .025 },
    { id: 'rate', name: 'はやおき', desc: '仲間みんなの攻撃の速さ', step: .02 },
    ...ORDER.map(k => ({ id: k, unit: k, name: UNITS[k].name + 'の「' + PROPS[UNITS[k].prop].name + '」', desc: '性質の強さ', step: .03 })),
  ];
  const permaCost = l => Math.round(12 * 1.3 ** l);
  const permaMul = (perma, id) => 1 + (perma[id] || 0) * PERMA.find(p => p.id === id).step;
  const seedsFor = (harvest, waves, clear) => Math.floor((harvest / 30 + waves) * (clear ? 1.5 : 1));

  const D = { CELL, COLS, ROWS, UNITS, ORDER, PROPS, P, MIX, UP, CROPS, val, leak, STAGES, RULE, PERMA, permaCost, permaMul, seedsFor, pct,
    // まざり方の名前（性質+攻撃の形）
    mixName: (a, b) => PROPS[UNITS[b].prop].name + UNITS[a].form, pairKey: (a, b) => [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join('+') };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
