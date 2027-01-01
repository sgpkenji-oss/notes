// ゲームの数値はすべてここ。バランス調整はこのファイルだけで行う。
(function (root) {
  const CELL = 80, COLS = 9, ROWS = 12;

  // ---- 仲間 ---- それぞれ、できることを1つにしぼる。足りないところは、隣の相棒からもらう力でおぎなう
  //   cap: 1回の攻撃で当たる数  own: 自分の性質を自分でも使うか（1=使う）  prop: 隣の相棒にあげる力
  //   A・B: 2方向の強化。書いてある項目だけが伸びる（capは足し算、ほかは掛け算。0〜4段目）
  const UNITS = {
    hen: { name: 'にわとり', role: '連射', cost: 85, range: 185, rate: 2.5, dmg: 5, cap: 1, area: 0, form: 'たまご', prop: 'again', own: 0,
      feat: '1個ずつだが、とにかく速い。一発は軽い', good: '葉の多い野菜、足の速い野菜', bad: 'かたい皮（はじかれる）',
      A: { name: 'はやうち', names: ['せかせか', '早口', '卵の雨', 'にわとり大合唱'], rate: [1, 1.4, 1.95, 3, 5] }, B: { name: 'おもい卵', names: ['かたい卵', '大きい卵', '金の卵', '伝説の一番どり'], dmg: [1, 1.65, 2.7, 5, 11] } },
    farmer: { name: '農夫', role: 'なぎ払い', cost: 130, range: 114, rate: .85, dmg: 8, cap: 4, area: 0, form: '鎌', prop: 'crit', own: 0,
      feat: '近くの野菜を、まとめて刈る。遠くには届かない', good: '小さい野菜の群れ', bad: '離れた道、丈夫な野菜',
      A: { name: 'おおぶり', names: ['長い柄', '大振り', '回転刈り', '大車輪'], cap: [0, 3, 8, 20, 50], range: [1, 1.08, 1.16, 1.28, 1.42], dmg: [1, 1, 1.15, 1.6, 2.6] }, B: { name: 'とぎすまし', names: ['といだ鎌', '鋭い目', 'じいちゃんの鎌', '収穫名人'], dmg: [1, 1.7, 2.8, 5.2, 10], rate: [1, 1.05, 1.1, 1.2, 1.35] } },
    cloud: { name: 'かみなり雲', role: '一撃', cost: 210, range: 235, rate: .3, dmg: 125, cap: 1, area: 0, form: 'いなずま', prop: 'chain', own: 0, aim: 1,
      feat: '1個だけに、特大の一撃。次に落とすまでが長い', good: '大きい野菜、かたい皮、主', bad: '数の多い群れ、葉の多い野菜',
      A: { name: 'せっかち', names: ['むくむく', 'ごろごろ', '雷雨', '神鳴り'], rate: [1, 1.4, 1.95, 3, 5] }, B: { name: 'とくだい', names: ['太い雷', '青い雷', '大かみなり', '空の主'], dmg: [1, 1.7, 2.9, 5.6, 13] } },
    bee: { name: 'みつばち', role: '足どめ', cost: 115, range: 200, rate: .8, dmg: 2, cap: 3, area: 0, form: 'はち便', prop: 'slow', own: 1,
      feat: 'みつで足をおそくする。収穫する力はほとんどない', good: '足の速い野菜。仲間の手前に置く', bad: 'ひとりで守ること、トゲのある野菜',
      A: { name: 'おおぜい', names: ['友だち', '花畑の群れ', '巣箱まるごと', '黄金の大群'], cap: [0, 2, 5, 11, 24], range: [1, 1.05, 1.1, 1.2, 1.3] }, B: { name: 'こいみつ', names: ['とろとろ', 'ねばねば', 'ローヤルゼリー', '女王の号令'], own: [1, 1.35, 1.8, 2.5, 3.6], give: [1, 1.2, 1.4, 1.7, 2.1], dmg: [1, 2, 4, 9, 20] } },
    mole: { name: 'もぐら', role: '皮はがし', cost: 150, range: 165, rate: .55, dmg: 15, cap: 2, area: 40, form: 'もぐら', prop: 'shell', own: 1,
      feat: '足もとから飛び出し、葉と皮をはぐ。土の中にも届く', good: 'かたい皮、葉、もぐる野菜', bad: '数の多い群れ',
      A: { name: 'おおあな', names: ['大きな穴', '兄弟もぐら', '土けむり', '地ひびき'], cap: [0, 2, 6, 15, 38], area: [1, 1.2, 1.45, 1.8, 2.3], dmg: [1, 1, 1.2, 1.7, 2.8] }, B: { name: 'かたい爪', names: ['かたい爪', '早ぼり', '鉄のつるはし', 'もぐら大将'], dmg: [1, 1.7, 2.8, 5.2, 11], own: [1, 1.3, 1.7, 2.2, 3] } },
    windy: { name: 'つむじ風', role: '置き風', cost: 165, range: 180, rate: .3, dmg: 4.5, cap: 6, area: 48, form: 'つむじ風', prop: 'splash', own: 0,
      feat: '道に竜巻を置き、固まりを少しずつ巻き上げる', good: 'かたまった群れ、足のおそい野菜', bad: 'かたい皮、すぐ通りすぎる野菜',
      A: { name: 'おおきく', names: ['ふくらむ風', '大つむじ', '竜巻', '大竜巻'], cap: [0, 4, 10, 26, 70], area: [1, 1.18, 1.4, 1.7, 2.1], dmg: [1, 1, 1.2, 1.7, 2.8] }, B: { name: 'ながく', names: ['居つづけ', '強い風', 'かまいたち', '嵐の目'], life: [1, 1.25, 1.5, 1.9, 2.4], dmg: [1, 1.35, 1.9, 2.9, 5] } },
    cow: { name: '牛', role: '押し返し', cost: 200, range: 175, rate: .22, dmg: 24, cap: 7, area: 34, form: '突進', prop: 'knock', own: .8,
      feat: '道をさかのぼって突進し、まとめて押しもどす。間隔は長い', good: '列になった野菜、突破されそうなとき', bad: '根の深い野菜、続けての攻撃',
      A: { name: 'だいぎょうれつ', names: ['助走', '子牛たち', '牛の行進', '大行進'], cap: [0, 5, 14, 34, 85], area: [1, 1.1, 1.25, 1.4, 1.6], dmg: [1, 1, 1.2, 1.7, 2.8] }, B: { name: 'よこづな', names: ['ふみこみ', '牛乳パワー', '黄金の角', '横綱牛'], dmg: [1, 1.7, 2.8, 5.2, 11], own: [1, 1.2, 1.4, 1.7, 2.1], rate: [1, 1.05, 1.15, 1.3, 1.5] } },
    scare: { name: 'かかし', role: '遠射ち', cost: 185, range: 300, min: 105, rate: .42, dmg: 24, cap: 4, area: 24, form: 'わら矢', prop: 'stun', own: 0,
      feat: 'とても遠くまで、一直線に貫く。すぐ近くはねらえない', good: 'まっすぐな道に並んだ野菜', bad: '足もとまで来た野菜、葉の多い野菜',
      A: { name: 'つらぬき', names: ['長いわら', '太いわら', '大わら矢', '一本道'], cap: [0, 4, 11, 28, 70], area: [1, 1.15, 1.3, 1.5, 1.8], dmg: [1, 1, 1.2, 1.7, 2.8] }, B: { name: 'するどさ', names: ['しめ縄', '竹の矢じり', '魔よけの目', '田んぼの守り神'], dmg: [1, 1.7, 2.9, 5.4, 12], range: [1, 1.05, 1.1, 1.15, 1.2] } },
  };
  const ORDER = ['hen', 'farmer', 'cloud', 'bee', 'mole', 'windy', 'cow', 'scare'];
  const PROPS = {
    again: { name: 'おかわり', tip: 'ときどき、もう一度攻撃する', color: '#ff8a5b' }, crit: { name: '大あたり', tip: 'ときどき威力が4倍になり、お金も2倍', color: '#ffc928' },
    slow: { name: 'みつ', tip: '当たった野菜の足をおそくする', color: '#ffab1f' }, splash: { name: 'うずまき', tip: '当たった所のまわりも巻きこむ', color: '#59c3d8' },
    shell: { name: 'からわり', tip: '葉とかたい皮をはぐ。土の中にも届く', color: '#b07a4f' }, knock: { name: 'どすこい', tip: '当たった野菜を後ろへ押しもどす', color: '#8c7bd8' },
    chain: { name: 'びりびり', tip: '近くの野菜へ次々に伝わる', color: '#6f8cff' }, stun: { name: 'びっくり', tip: 'ときどき、その場で立ちすくませる', color: '#f26fa5' },
  };
  const pct = v => Math.round(v * 100) + '%';
  // 性質の強さ p から実際の効果を出す式
  const P = {
    again: p => .4 * p, crit: p => Math.min(.75, .16 * p), critMul: 4,
    slow: p => 1 - 1 / (1 + .5 * p), slowT: 2,
    splashN: p => Math.round(3 * p), splashR: p => 46 + 12 * p, splashD: .45,
    peel: p => Math.round(1.5 * p), strip: p => .2 * p, mark: p => .15 * p, markT: 3,
    knock: p => 42 * p, knockCd: 1.3, chainN: p => Math.round(2.6 * p), chainR: 105, chainD: .55,
    stun: p => Math.min(.65, .2 * p), stunT: 1, stunCd: 2,
  };
  const TWIN = .2; // 同じ種類どうしは、あげる力がこの割合に下がる
  const GIVE = [1, 1.1, 1.22, 1.38, 1.6, 1.85, 2.2]; // あげる力は、強化した段の合計で伸びる

  // ---- アップグレード ---- 2段目までは両方。3段目より上は、どちらか片方だけ
  const UP = { cost: [.8, 2, 6, 17], cross: 2, same: 1.36, refund: .7 };
  const BOUNCE = .1; // 皮にはじかれたときに残る威力

  // ---- 野菜と果物 ---- size: 群れの中での数の割合（大きいほど少ない）  leak: 納屋に入られたときの痛手
  //   arm: かたい皮。1回の威力からこの分だけ引かれる（弱い攻撃は、ほとんどはじかれる）  leaf: 葉。どんなに強い攻撃でも1回に1枚
  const CROPS = {
    strawberry: { name: 'いちご', kind: 'swarm', hp: 10, sp: 1, size: 1, r: 15, trait: '小さくて数が多い' },
    carrot: { name: 'にんじん', kind: 'fast', hp: 20, sp: 1.75, size: 1.3, r: 16, trait: '足がとても速い' },
    turnip: { name: 'かぶ', kind: 'hard', hp: 70, sp: .85, size: 2.6, r: 19, arm: 10, trait: 'かたい皮。軽い攻撃をはじく' },
    tomato: { name: 'トマト', kind: 'tough', hp: 36, sp: 1.1, size: 1.7, r: 17, trait: 'くせのない元気もの' },
    cabbage: { name: 'キャベツ', kind: 'leaf', hp: 40, sp: .85, size: 2.6, r: 21, leaf: 6, trait: '葉が何枚も。強い攻撃でも1回に1枚だけ' },
    grape: { name: 'ぶどう', kind: 'swarm', hp: 60, sp: .9, size: 3, r: 20, kids: ['berry', 6], trait: '収穫すると6つの粒に分かれる' },
    corn: { name: 'とうもろこし', kind: 'swarm', hp: 110, sp: .95, size: 3, r: 20, kids: ['popcorn', 5], trait: 'はじけて、足の速い粒になる' },
    mikan: { name: 'みかん', kind: 'swarm', hp: 24, sp: 1.35, size: 1.1, r: 15, clump: 6, trait: '6個ずつ固まって転がってくる' },
    eggplant: { name: 'なす', kind: 'tough', hp: 140, sp: 1, size: 3, r: 20, trait: '中身がつまっていて丈夫' },
    sweetpotato: { name: 'さつまいも', kind: 'dig', hp: 170, sp: 1, size: 3, r: 20, dig: 1, trait: 'もぐる間は「からわり」しか届かない' },
    watermelon: { name: 'すいか', kind: 'hard', hp: 700, sp: .7, size: 9, r: 29, arm: 12, roll: 1, kids: ['slice', 2], trait: 'かたい皮。転がって加速し、2つに割れる' },
    apple: { name: 'りんご', kind: 'fast', hp: 170, sp: 1.25, size: 2.4, r: 18, trait: '丈夫なのに足が速い' },
    pumpkin: { name: 'かぼちゃ', kind: 'hard', hp: 900, sp: .7, size: 8, r: 28, arm: 20, trait: 'とてもかたい皮。はがすか、重い一撃で' },
    daikon: { name: 'だいこん', kind: 'hard', hp: 420, sp: 1.05, size: 3.4, r: 20, arm: 15, heavy: 1, trait: '皮がかたく、根が深くて押しもどせない' },
    hakusai: { name: 'はくさい', kind: 'leaf', hp: 160, sp: .85, size: 5, r: 24, leaf: 14, trait: '葉がとても多い' },
    broccoli: { name: 'ブロッコリー', kind: 'tough', hp: 420, sp: .85, size: 5, r: 23, grow: .16, trait: '攻撃がとぎれると、傷がどんどん治る' },
    peach: { name: 'もも', kind: 'fast', hp: 130, sp: 1.2, size: 3, r: 19, trait: 'やわらかいが足が速い' },
    pineapple: { name: 'パイナップル', kind: 'hard', hp: 620, sp: .9, size: 6, r: 24, arm: 14, thorn: 1, trait: 'トゲと皮。足どめ・びっくり・押し返し無効' },
    melon: { name: 'メロン', kind: 'hard', hp: 2200, sp: .65, size: 14, r: 30, arm: 20, kids: ['slice', 3], trait: '大きくてかたく、切り分けると3つになる' },
    starfruit: { name: '星の実', kind: 'fast', hp: 180, sp: 1, size: 2.6, r: 18, dash: 1, trait: 'ときどき流れ星のように飛びだす' },
    berry: { name: 'ぶどうの粒', hp: 12, sp: 1.25, size: 1, r: 9, kid: 1 },
    popcorn: { name: 'ポップコーン', hp: 14, sp: 1.9, size: 1, r: 11, kid: 1 },
    slice: { name: '切り身', hp: 200, sp: 1.15, size: 2, r: 18, kid: 1 },
    boss: { name: '主', hp: 1, sp: .5, size: 1, r: 58, arm: 4, boss: 1 },
  };
  const val = t => CROPS[t].boss ? 0 : Math.max(1, Math.round((CROPS[t].hp / 10) ** .36 + (CROPS[t].leaf || 0) * .25));
  // 手ごわさの目安: 丈夫さ・葉・はじけた粒・皮・足の速さ・もぐる・加速をまとめた数。waveの組み立てに使う
  const heft = t => { const T = CROPS[t]; return (T.hp + (T.leaf || 0) * 12 + (T.kids ? T.kids[1] * CROPS[T.kids[0]].hp : 0)) * (1 + (T.arm || 0) / 30) * Math.sqrt(T.sp) * (T.roll ? 1.4 : T.dig ? 1.6 : T.dash ? 1.4 : 1); };
  const leak = t => CROPS[t].boss ? 999 : CROPS[t].kid ? 1 : Math.max(1, Math.round(CROPS[t].size));

  // ---- 5つの面 ---- 座標は縦長（列,行）。横長の画面では縦横を入れ替えて使うので、道のりは同じになる
  // n: 1waveの収穫数（初めの数, 1waveごとの倍率）  b: 手ごわさの合計（同じ）。野菜1個の丈夫さは、どの面のどのwaveでも変わらない
  // intro: 野菜が初めて出るwave。前半は「数」と「丈夫さ」だけで仲間を自由に選べるようにし、特殊能力（葉・もぐる・皮など）は半ばから、皮は最後のほうに
  const STAGES = [
    { name: '春の畑道', boss: '大王かぶ', waves: 20, units: 4, paths: [[[1, -1], [1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [4, 10]]], block: [[3, 10], [3, 11], [4, 11], [5, 11], [8, 5], [0, 2]],
      gold: 320, n: [9, 1.118], bonus: [36, 5.5], b: [129, 1.239], bossHp: 2700, bossArm: 6.7, dur: [10, 12], intro: { strawberry: 1, tomato: 3, grape: 7, eggplant: 8, carrot: 11, cabbage: 13, turnip: 16 },
      // 1面だけは、1waveずつ手で決めてある。[野菜, 数, 出はじめ(秒), 出きるまで(秒)]。前半は数と丈夫さだけ、葉は13、かたい皮は16から
      script: [[['strawberry', 8, 0, 9]], [['strawberry', 13, 0, 9]], [['tomato', 5, 0, 9], ['strawberry', 6, 3, 6]], [['strawberry', 24, 0, 9]], [['tomato', 12, 0, 9], ['strawberry', 6, 2, 6]],
        [['tomato', 14, 0, 9], ['strawberry', 18, 2, 7]], [['grape', 5, 0, 9], ['tomato', 5, 2, 7]], [['eggplant', 6, 0, 9], ['strawberry', 24, 2, 7]], [['tomato', 22, 0, 9], ['eggplant', 4, 3, 6]], [['strawberry', 80, 0, 9], ['eggplant', 6, 2, 7]],
        [['carrot', 26, 0, 9], ['tomato', 26, 1, 9]], [['grape', 9, 0, 9], ['eggplant', 7, 2, 7], ['carrot', 10, 4, 5]], [['cabbage', 8, 0, 9], ['strawberry', 60, 1, 9], ['eggplant', 5, 3, 7]], [['carrot', 44, 0, 9], ['tomato', 40, 1, 9]], [['strawberry', 90, 0, 9], ['eggplant', 18, 1, 9]],
        [['turnip', 10, 0, 9], ['cabbage', 8, 3, 7], ['strawberry', 60, 1, 9], ['tomato', 20, 2, 8]], [['grape', 15, 0, 9], ['tomato', 45, 1, 9], ['carrot', 16, 5, 5]], [['cabbage', 12, 0, 9], ['turnip', 16, 2, 8], ['strawberry', 80, 1, 10], ['eggplant', 6, 4, 6]], [['eggplant', 22, 0, 9], ['turnip', 14, 2, 8], ['grape', 10, 3, 8]], [['strawberry', 80, 0, 11], ['eggplant', 20, 0, 10], ['turnip', 20, 1, 9], ['cabbage', 9, 4, 8], ['grape', 9, 6, 7], ['boss', 1, 4, 1]]] },
    { name: '夏のうずまき道', boss: '横綱すいか', waves: 30, units: 5, paths: [[[4, -1], [4, 1], [1, 1], [1, 10], [7, 10], [7, 3], [4, 3], [4, 7]]], block: [[3, 7], [5, 7], [4, 8], [3, 8], [5, 8], [8, 0], [0, 11]],
      gold: 300, n: [10, 1.108], bonus: [44, 5.6], b: [450, 1.163], bossHp: 12000, bossArm: 6, dur: [10, 13], intro: { tomato: 1, mikan: 3, eggplant: 6, corn: 9, grape: 12, carrot: 14, cabbage: 17, broccoli: 20, sweetpotato: 22, watermelon: 25 } },
    { name: '秋の合流道', boss: 'でっぷりかぼちゃ', waves: 40, units: 6, paths: [[[1, -1], [1, 3], [4, 3], [4, 6], [1, 6], [1, 9], [7, 9], [7, 11], [4, 11]], [[7, -1], [7, 3], [4, 3], [4, 6], [1, 6], [1, 9], [7, 9], [7, 11], [4, 11]]], block: [[3, 11], [3, 10], [4, 10], [5, 10], [4, 0], [4, 1], [8, 7]],
      gold: 340, n: [11, 1.094], bonus: [43, 6.5], b: [280, 1.163], bossHp: 25000, bossArm: 7, dur: [10, 13], intro: { strawberry: 1, tomato: 2, eggplant: 4, mikan: 7, grape: 11, corn: 14, apple: 17, cabbage: 21, sweetpotato: 25, watermelon: 29, pumpkin: 33 } },
    { name: '冬の十字道', boss: '雪だるま大根', waves: 50, units: 7, paths: [[[2, -1], [2, 8], [6, 8], [6, 4], [0, 4], [0, 11], [4, 11]]], block: [[5, 11], [5, 10], [4, 10], [3, 10], [8, 1], [8, 2], [4, 6]],
      gold: 420, n: [12, 1.085], bonus: [52, 5.2], b: [420, 1.145], bossHp: 65000, bossArm: 8, dur: [10, 14], intro: { mikan: 1, tomato: 2, eggplant: 5, grape: 9, corn: 13, apple: 17, carrot: 21, hakusai: 26, broccoli: 30, sweetpotato: 33, turnip: 36, daikon: 40, pumpkin: 44 } },
    { name: '天空のふたまた道', boss: 'おてんとマト', waves: 60, units: 8, paths: [[[0, -1], [0, 3], [3, 3], [3, 7], [0, 7], [0, 10], [4, 10]], [[8, -1], [8, 3], [5, 3], [5, 7], [8, 7], [8, 10], [4, 10]]], block: [[4, 11], [3, 11], [5, 11], [4, 0], [4, 9]],
      gold: 720, n: [13, 1.0775], bonus: [58, 8], b: [270, 1.135], bossHp: 130000, bossArm: 9, dur: [10, 14], intro: { strawberry: 1, tomato: 2, peach: 5, eggplant: 8, grape: 12, corn: 17, mikan: 22, starfruit: 27, hakusai: 31, broccoli: 35, pineapple: 39, sweetpotato: 43, melon: 47, pumpkin: 52 } },
  ];
  const RULE = { door: 50, speed: 74, gap: 1.6, linger: 8 };

  // ---- 永続アップグレード（たね） ----
  const PERMA = [
    { id: 'dmg', name: '力こぶ', desc: '仲間みんなの威力', step: .025 },
    { id: 'rate', name: 'はやおき', desc: '仲間みんなの攻撃の速さ', step: .02 },
    ...ORDER.map(k => ({ id: k, unit: k, name: UNITS[k].name + 'の「' + PROPS[UNITS[k].prop].name + '」', desc: '性質の強さ', step: .03 })),
  ];
  const permaCost = l => Math.round(12 * 1.3 ** l);
  const permaMul = (perma, id) => 1 + (perma[id] || 0) * PERMA.find(p => p.id === id).step;
  const seedsFor = (harvest, waves, clear) => Math.floor((harvest / 30 + waves) * (clear ? 1.5 : 1));

  const D = { CELL, COLS, ROWS, UNITS, ORDER, PROPS, P, GIVE, TWIN, BOUNCE, UP, CROPS, val, heft, leak, STAGES, RULE, PERMA, permaCost, permaMul, seedsFor, pct,
    // まざり方の名前（性質+攻撃の形）
    mixName: (a, b) => PROPS[UNITS[b].prop].name + UNITS[a].form, pairKey: (a, b) => [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join('+') };
  if (typeof module !== 'undefined') module.exports = D; else root.D = D;
})(this);
