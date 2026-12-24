// 詩吟大辞典の「並べ方」と「入口」の設定。文章そのものは apps/shigin-jiten/data/ にあります。
const g = (k, s) => s.trim().split(/\s+/).map(x => k + '-' + x);
module.exports = {
  SITE: 'https://shigin-portal.com',
  BASE: '/apps/shigin-jiten/',
  FORM: 'https://docs.google.com/forms/d/e/1FAIpQLSfTae1WmuDbTgIqUKCQMHahGo7RJ1gVgEchbMoCmsQEQFbdMA/viewform?usp=dialog',

  // 一覧ページの中の見出し分け。ここに無い項目は「そのほか」に入ります。
  GROUPS: {
    gihou: [
      ['はじめに', g('gihou', 'shoshinsha-saisho karaoke-chigai utau-ginjiru ginpou-gincho ginpu niku-sansoku ginji-jikan shi-erabi')],
      ['姿勢とからだ', g('gihou', 'shisei isu-seiza koshi shosa mesen junbi-undo renzoku tanden')],
      ['呼吸', g('gihou', 'fukushiki-kokyu oukakumaku aomuke tameru shiki-hosoku ikitsugi kirikata iren fukushiki-kenko kokyu-jiritsu')],
      ['声の出し方', g('gihou', 'tameiki koe-mae koe-wo-haru koe-jushin rikimi nodo-hiroku kyoumei karada-kyoumei hana-hibiki hikui-oto tsuyoi-dedashi jigoe-uragoe uraomote straw shiginrashii-koe mic')],
      ['声の悩み', g('gihou', 'kouon koe-tsumaru koe-komoru koe-kasure hikioto uragoe-naosu nodo-care koe-yasumu koe-karei')],
      ['発音と言葉', g('gihou', 'accent boin-shiin-hatsuon kuchi kassetsu-renshu boin-junban boin-basho boin-kuzure onaji-boin shiin-taisetsu haretsuon hagyou youon hanboin tsu n-hatsuon bidakuon museika namari nionsetsu-ippaku futsume-fuen brake atamadashi kotobahakobi')],
      ['節回し', g('gihou', 'fushimawashi honegumi ginjidashi massugu umiji hiki yuri ooyuri nakamawashi yuriage yuriotoshi kobushi vibrato watari ginkawari yoin yoin-yonshu tome ma jiyuu-rhythm waka-no-fushi')],
      ['音程と本数', g('gihou', 'honsu honsu-piano sanshu-honsu ontei-renshu conductor conductor-nashi shuon mittsu-kion onkan honsu-zure in-onkai you-onkai kaimei waon harmony')],
      ['表現', g('gihou', 'shijou-hyougen kankyuu yokuyou kyougin-jakugin jugin-gougin koe-no-iro tanchou')],
      ['練習の進め方', g('gihou', 'renshu-kumitate sodoku mimikopi tehon rokuon-jiko-bunseki douga yokuaru-shippai nobinayami shoso-renshu')]
    ],
    taikai: [
      ['まず全体を知る', g('taikai', 'overview-kaisou-kouzou shukketsu-yosen-nagare todofuken-chiku-yosen-kaisou bumon-nenrei-kubun')],
      ['本番に備える', g('taikai', 'mochimono toujitsu kinchou butaisode te honban-ontei kadaigin gougin-soroi gougin-honsu hakushu')],
      ['審査', g('taikai', 'shinsa-kijun-gainen shinsain kouhyou accent-shinsa chouwa-shinsa')],
      ['大会・コンクール', g('taikai', 'zenkoku-ginei-concours zenkoku-ginei-gogin-concours zenkoku-kenshibu-concours zenkoku-kenshibu-gunbu-concours zenkoku-ginkenshibudo-taikai nihon-columbia-zenkoku-ginei-concours nissikyo-shigin-senshuken zenkoku-yushu-ginsha-gindo-taikai gakufukai-zenkoku-gindo-taikai kangin-shidosha-ginshiken-taikai takamatsunomiyahi-kinenhai kokubunsai-ginkenshibu soubunsai-ginei-kenshibu')],
      ['称号と制度', g('taikai', 'shosoginshi zenkoku-shoso-gineika-senko-shinsakai gindogakuin-ginshikensha danikyui-seido shihan-menkyo-seido')]
    ],
    yougo: [
      ['基本の言葉', g('yougo', 'yobikata-no-chigai ginkenshibu gindou gindai sodoku honsu setchou conductor katarimono issei-nisetsu zanshin')],
      ['吟じ方と形式', g('yougo', 'dokugin gougin rengin kouseigin ippentai joei-honei gincho-no-shurui insenpou-yousenpou hougaku-bansou')],
      ['いろいろな吟と舞', g('yougo', 'rouei imayou tankagin haikugin shintaishi gingin-kayou kenshibu kenbu shibu')],
      ['漢詩のきまり', g('yougo', 'zekku risshi kishoutenketsu gogon-shichigon kintaishi koshi gafu hairitsu ouin hyousoku tsuiku kakikudashibun kundokubun')],
      ['書物', g('yougo', 'wakan-roueishu toushisen santaishi kobun-shinpou nihon-gaishi')],
      ['組織と立場', g('yougo', 'ryuha kaiha souke iemoto shihan dan-i')],
      ['歴史', g('yougo', 'shigin-no-kigen shoheizaka-gakumonjo kangien hankou-shijuku-ginpu jishukan-ryu matsushita-sonjuku meiji-ryuko gekiken-kougyou biwa-to-shigin ryuha-seiritsu zenkoku-shigin-taikai-1935 nhk-housou sengo-fukkou nihon-ginken-shibu-shinkoukai ginken-kenshou zengaku-gakusei-renmei kaigai gendai-jijou')]
    ],
    ryuha: [
      ['流派の系譜', g('ryuha', 'kimura-gakufu-kei yamada-sekizen-kei')],
      ['統括団体・大きな会', g('ryuha', 'ginken-shinkokai gakufukai kansai-ginshi nihon-kokufu kinjoryu gindogakuin nissikyo')]
    ]
  },
  REST: { ryuha: '各地の流派' },

  // 「困りごとから探す」。[住所, 題名, ひとこと, 項目]
  MICHI: [
    ['takai-koe', '高い声が出ない', '力まずに上へ届かせる手がかり', 'gihou-kouon gihou-rikimi gihou-koe-jushin gihou-kyoumei gihou-uragoe-naosu gihou-honsu gihou-sanshu-honsu'],
    ['iki', '息が続かない', '吸い方より、吐き方と切り方から', 'gihou-koe-tsumaru gihou-fukushiki-kokyu gihou-aomuke gihou-shiki-hosoku gihou-ikitsugi gihou-kirikata gihou-tameru'],
    ['kasure', '声がかすれる・のどが疲れる', '休み方と、のどに頼らない出し方', 'gihou-koe-kasure gihou-koe-yasumu gihou-nodo-care gihou-tameiki gihou-straw gihou-koe-karei'],
    ['komoru', '声がこもる・前に出ない', '響きの場所と口の形を見直す', 'gihou-koe-komoru gihou-hikioto gihou-koe-mae gihou-nodo-hiroku gihou-kuchi gihou-koe-wo-haru gihou-karada-kyoumei'],
    ['ontei', '音程がずれる', '帰る音を覚えて、ずれに気づく耳を作る', 'gihou-ontei-renshu gihou-mittsu-kion gihou-shuon gihou-conductor gihou-honsu-zure gihou-onkan taikai-honban-ontei'],
    ['fushi', '節がうまく回らない', '骨組みを先に、飾りは後から', 'gihou-fushimawashi gihou-honegumi gihou-umiji gihou-yuri gihou-yoin-yonshu gihou-mimikopi gihou-kobushi'],
    ['kotoba', '言葉がはっきりしない', '頭の音と母音を整える', 'gihou-atamadashi gihou-shiin-taisetsu gihou-boin-shiin-hatsuon gihou-boin-kuzure gihou-kassetsu-renshu gihou-bidakuon gihou-n-hatsuon gihou-accent'],
    ['tanchou', '吟が単調になる', '強弱、間、声の色で変化をつける', 'gihou-tanchou gihou-kankyuu gihou-yokuyou gihou-shijou-hyougen gihou-ma gihou-koe-no-iro gihou-kyougin-jakugin'],
    ['nobinayami', '伸び悩んでいる', '練習のしかたを変えてみる', 'gihou-nobinayami gihou-renshu-kumitate gihou-rokuon-jiko-bunseki gihou-shoso-renshu gihou-utau-ginjiru gihou-shiginrashii-koe gihou-tehon'],
    ['kinchou', '人前だと緊張する', '前の日から吟じ出しまでの過ごし方', 'taikai-kinchou taikai-toujitsu taikai-butaisode gihou-mesen gihou-shosa taikai-te'],
    ['taikai', 'はじめて大会に出る', '流れ、審査、持ち物をひととおり', 'taikai-overview-kaisou-kouzou taikai-shukketsu-yosen-nagare taikai-shinsa-kijun-gainen taikai-kouhyou taikai-chouwa-shinsa taikai-accent-shinsa taikai-kadaigin taikai-mochimono'],
    ['kyoshitsu', '教室を選びたい', '探し方、費用、見学で見る所', 'kyoshitsu-checklist kyoshitsu-sagashikata-kensaku kyoshitsu-gessha-sobane kyoshitsu-nyukai-mae-chishiki kyoshitsu-culture-center kyoshitsu-jichitai-koza kyoshitsu-online-manabu']
  ].map(x => ({ key: x[0], title: x[1], lead: x[2], ids: x[3].split(' ') })),

  HAJIMETE: {
    key: 'hajimete', title: 'はじめての人の八つ', lead: '上から順に読むと、詩吟のおおよそが分かります',
    ids: 'yougo-yobikata-no-chigai gihou-karaoke-chigai gihou-shoshinsha-saisho gihou-shisei gihou-fukushiki-kokyu gihou-sodoku gihou-honsu dougu-hatsu-soroeru'.split(' ')
  },

  // 本文の中で自動でリンクにする二文字の言葉（三文字以上の題名は自動）
  LINK2: '丹田 素読 余韻 共鳴 産字 合吟 連吟 独吟 吟題 絶句 律詩 節調 宗家 家元 雅号 平仄 押韻 対句 吟譜 残心 詩舞 剣舞 朗詠 今様'.split(' '),
  NOLINK: ['コンダクター', '日本吟剣詩舞振興会の設立'],

  // 検索で同じ意味として扱う言葉
  SYN: [
    ['喉', 'のど', '咽'], ['かすれ', '枯れ', '嗄れ', 'がらがら', 'がれ'], ['高音', '高い音', '高い声'], ['低音', '低い音', '低い声'],
    ['息切れ', '息が続かない', '息がもたない', '息が短い'], ['緊張', 'あがり症', '上がり症', 'あがる', 'どきどき'], ['節回し', '節調', '節'],
    ['ビブラート', '揺り', 'ゆり'], ['着物', '袴', '衣装', '服装', '洋服'], ['月謝', '費用', '料金', '値段', 'いくら'], ['箏', '琴'],
    ['段位', '昇段', '資格', '免許'], ['なまり', '訛り', '方言'], ['音程', '音痴', '音がずれる', '音が外れる'], ['ブレス', '息継ぎ'],
    ['伴奏器', 'コンダクター', 'こんだくたー'], ['滑舌', '早口言葉'], ['初心者', '入門', '始め方', 'はじめて', '初めて'], ['コンクール', '大会', '競吟'],
    ['腹式', 'お腹', 'おなか'], ['マナー', '作法', '所作', '礼'], ['キー', '本数'], ['痛い', '痛み', '炎症'], ['先生', '師範', '指導者']
  ],

  // 種類ごとに、あわせて使えるサイト内の道具
  TOOLS: {
    gihou: ['../keiko/', '詩吟の学び舎', '練習方法を動画で見る'],
    taikai: ['../../events/', '全国詩吟イベントナビ', '近くの大会・発表会を探す'],
    kyoshitsu: ['../kyoshitsu-map/', '全国詩吟教室マップ', '近くの教室を地図で探す'],
    ryuha: ['../kyoshitsu-map/', '全国詩吟教室マップ', '流派の教室を地図で探す'],
    jinbutsu: ['../ginshi-archives/', '吟士アーカイブス', '吟詠家の映像と音源を探す'],
    yougo: ['../kanshi-jiten/', '漢詩の図書館', '吟じる漢詩を読む'],
    dani: ['../kyoshitsu-map/', '全国詩吟教室マップ', '近くの教室を地図で探す']
  }
};
