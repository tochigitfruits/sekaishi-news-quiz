#!/usr/bin/env python3
"""ニュースの区切りごとに場面の絵（js/scenes.js のID）を選び、data/scenes.json に書き出す。

実行: cd /home/user/snq && python3 tools/scenes.py
時代ファイル（data/episodes/*.json）は読むだけで書き換えない。

選び方
1. 見出し（telop）・地名（place）・本文（lines の text）・注（note）から、キーワード→場面の表で点を付ける。
   見出し3点、地名2点、本文1点、注0.5点。
2. 場面ごとの使える年の範囲（SCENE_YEARS）と、キーワードごとの地域・年の条件に合うものだけ残す。
3. 戦争・災害・迫害のニュースは、建物や風景だけの穏やかな場面（CALM）に限る。
4. 合うものがなければ、地域×時代の既定の候補から、使われた回数の少ないものを選ぶ。
5. 1つの場面が全体の10%を超えないよう、超えたら次の候補に回す。同じ回で直前と同じ場面は避ける。
"""
import json
import os
import re
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ERAS = ['kodai', 'c01-06', 'c07-12', 'c13-15', 'c16-18', 'c19', 'c20']
KINDS = ('top', 'local', 'japan', 'special', 'bulletin')
INF = 9999

# 場面ごとの使える年（その物がある時代）。js/scenes.js の SCENES と同じID。
SCENE_YEARS = {
    'wall-stone': (-1500, 1900), 'wall-mudbrick': (-3500, 1600), 'pyramid': (-2700, INF), 'ziggurat': (-3500, -300),
    'greek-temple': (-800, INF), 'aqueduct': (-320, INF), 'colosseum': (70, INF), 'great-wall': (-300, INF),
    'china-gate': (-1000, 1950), 'pagoda': (550, INF), 'stupa': (-300, INF), 'hindu-temple': (300, INF),
    'mosque': (630, INF), 'cathedral': (800, INF), 'castle-stone': (900, 1700), 'viking-ship': (750, 1150),
    'galley': (-1200, 1650), 'sailing-ship': (1400, 1870), 'junk': (800, 1950), 'caravan': (-1000, 1950),
    'yurt-steppe': (-800, INF), 'horse-riders': (-900, 1900), 'stone-circle': (-3500, INF), 'maya-pyramid': (-1200, INF),
    'inca-wall': (1400, INF), 'mud-mosque': (1000, INF), 'market': (-3500, INF), 'harbor': (-2500, 1950),
    'rice-village': (-5000, INF), 'kofun': (250, 800), 'japan-castle': (1570, INF), 'torii': (500, INF),
    'steam-train': (1825, 1970), 'factory': (1770, INF), 'steamship': (1810, 1950), 'parliament': (1650, INF),
    'iron-tower': (1880, INF), 'bridge': (1860, INF), 'skyscraper': (1890, INF), 'airplane': (1910, INF),
    'rocket': (1942, INF), 'space': (1957, INF), 'clay-tablet': (-3300, -100), 'scroll': (-500, 1900),
    'printing-press': (1440, 1900), 'globe': (1490, INF), 'compass': (1100, INF), 'cannon': (1350, 1880),
    'tent-camp': (-3500, INF), 'snow-pass': (-3500, INF), 'oasis': (-3500, INF), 'reed-boat': (-3500, 1000),
    'jomon-village': (-5000, 0), 'edo-town': (1600, 1880), 'western-town': (1850, 1960), 'port-modern': (1950, INF),
    'palace-baroque': (1600, 1920), 'hall-meeting': (1600, INF), 'windmill': (1200, INF),
}

# 戦争・災害・迫害のニュースでも使ってよい、建物や風景だけの場面
CALM = {
    'wall-stone', 'wall-mudbrick', 'pyramid', 'ziggurat', 'greek-temple', 'aqueduct', 'colosseum', 'great-wall',
    'china-gate', 'pagoda', 'stupa', 'hindu-temple', 'mosque', 'cathedral', 'castle-stone', 'stone-circle',
    'maya-pyramid', 'inca-wall', 'mud-mosque', 'harbor', 'rice-village', 'kofun', 'japan-castle', 'torii',
    'parliament', 'iron-tower', 'bridge', 'skyscraper', 'snow-pass', 'oasis', 'jomon-village', 'edo-town',
    'western-town', 'palace-baroque', 'hall-meeting', 'windmill', 'yurt-steppe', 'factory',
}
WAR = ['戦争', '戦い', '戦う', '合戦', '内戦', '大戦', '攻め', '攻撃', '侵攻', '侵入', '侵略', '征服', '征討', '遠征', '滅ぼ', '滅亡', '占領',
       '虐殺', '迫害', '弾圧', '処刑', '反乱', '暴動', '爆撃', '原爆', '原子爆弾', '空襲', 'テロ', '地震', '噴火', '津波', '洪水',
       '飢饉', '疫病', 'ペスト', '災害', '大火', '包囲', '略奪', '奴隷', '戦死', '軍隊', '兵士', '兵を', '出兵', '艦隊', '敗れ', '破り', '戦車', 'ミサイル', '核']

# (キーワード, 場面の候補（先のものほど優先）, 地域の条件 or None, 年の下限, 年の上限)
ALL = None
W = ['west-asia']; EU = ['europe']; EA = ['east-asia']; SA = ['south-asia']; SEA = ['southeast-asia']; CA = ['central-asia']
AF = ['africa']; AM = ['americas']; JP = ['japan']
ISLAM = W + CA + SA + AF + EU + SEA
K = [
    # 古代の建造物・遺跡
    ('ストーンヘンジ', ['stone-circle'], ALL, -INF, INF), ('巨石', ['stone-circle'], ALL, -INF, INF), ('環状列石', ['stone-circle'], ALL, -INF, INF),
    ('ピラミッド', ['pyramid'], W + AF, -INF, INF), ('ピラミッド', ['maya-pyramid'], AM, -INF, INF),
    ('ファラオ', ['pyramid'], ALL, -INF, INF), ('エジプト', ['pyramid', 'reed-boat'], W + AF, -INF, 600), ('ナイル', ['reed-boat', 'pyramid'], ALL, -INF, 600),
    ('パピルス', ['reed-boat'], ALL, -INF, INF), ('葦', ['reed-boat'], ALL, -INF, INF), ('ヌビア', ['pyramid'], ALL, -INF, 400), ('クシュ', ['pyramid'], AF, -INF, 400),
    ('ジッグラト', ['ziggurat'], ALL, -INF, INF), ('シュメール', ['ziggurat', 'clay-tablet'], ALL, -INF, INF), ('ウルク', ['ziggurat'], ALL, -INF, INF),
    ('メソポタミア', ['ziggurat', 'wall-mudbrick'], ALL, -INF, 0), ('バビロン', ['wall-mudbrick', 'ziggurat'], ALL, -INF, 0), ('アッシリア', ['wall-mudbrick'], ALL, -INF, 0),
    ('楔形', ['clay-tablet'], ALL, -INF, INF), ('粘土板', ['clay-tablet'], ALL, -INF, INF), ('法典', ['clay-tablet'], W, -INF, 0), ('文字', ['clay-tablet'], W + AF, -INF, -500),
    ('アケメネス', ['greek-temple', 'wall-mudbrick'], ALL, -INF, 0), ('ペルセポリス', ['greek-temple'], ALL, -INF, INF),
    ('インダス', ['wall-mudbrick'], SA, -INF, 0), ('モヘンジョ', ['wall-mudbrick'], ALL, -INF, INF), ('ハラッパー', ['wall-mudbrick'], ALL, -INF, INF), ('ロータル', ['harbor'], ALL, -INF, INF),
    ('城壁', ['great-wall'], EA, -INF, INF), ('城壁', ['wall-mudbrick'], W + AF + CA + SA, -INF, INF), ('城壁', ['wall-stone'], ALL, -INF, INF),
    ('城郭', ['wall-stone'], ALL, -INF, INF), ('城塞', ['wall-stone'], ALL, -INF, INF), ('要塞', ['wall-stone'], ALL, -INF, INF), ('砦', ['wall-stone'], ALL, -INF, INF),
    ('都市国家', ['wall-mudbrick', 'greek-temple'], ALL, -INF, 0), ('計画都市', ['wall-mudbrick'], ALL, -INF, INF),
    # ギリシア・ローマ
    ('ギリシア', ['greek-temple'], ALL, -INF, 600), ('アテネ', ['greek-temple'], ALL, -INF, 600), ('スパルタ', ['greek-temple'], ALL, -INF, INF),
    ('ポリス', ['greek-temple'], ALL, -INF, 0), ('パルテノン', ['greek-temple'], ALL, -INF, INF), ('オリンピア', ['greek-temple'], ALL, -INF, 600), ('ヘレニズム', ['greek-temple'], ALL, -INF, INF),
    ('アレクサンドロス', ['greek-temple'], ALL, -INF, INF), ('神殿', ['maya-pyramid'], AM, -INF, INF), ('神殿', ['hindu-temple'], SA + SEA, -INF, INF), ('神殿', ['greek-temple'], ALL, -INF, 700),
    ('フェニキア', ['galley'], ALL, -INF, INF), ('カルタゴ', ['galley', 'harbor'], ALL, -INF, 700), ('ガレー', ['galley'], ALL, -INF, INF),
    ('コロッセウム', ['colosseum'], ALL, -INF, INF), ('闘技場', ['colosseum'], ALL, -INF, INF), ('剣闘', ['colosseum'], ALL, -INF, INF),
    ('水道', ['aqueduct'], ALL, -INF, 1500), ('ローマ', ['aqueduct', 'colosseum'], ALL, -INF, 600), ('元老院', ['colosseum', 'aqueduct'], ALL, -INF, 600),
    ('カエサル', ['colosseum'], ALL, -INF, INF), ('ビザンツ', ['cathedral', 'wall-stone'], ALL, -INF, INF), ('コンスタンティノープル', ['wall-stone', 'cathedral'], ALL, -INF, 1500),
    # 中国・東アジア
    ('長城', ['great-wall'], ALL, -INF, INF), ('匈奴', ['great-wall', 'yurt-steppe'], ALL, -INF, INF), ('始皇帝', ['great-wall', 'china-gate'], ALL, -INF, INF),
    ('長安', ['china-gate'], ALL, -INF, INF), ('洛陽', ['china-gate'], ALL, -INF, INF), ('紫禁城', ['china-gate'], ALL, -INF, INF), ('北京', ['china-gate'], EA, -INF, 1912),
    ('皇帝', ['china-gate'], EA, -INF, 1912), ('宮殿', ['china-gate'], EA + JP, -INF, 1912), ('宮殿', ['palace-baroque'], EU, -INF, INF),
    ('科挙', ['scroll'], ALL, -INF, INF), ('孔子', ['scroll'], ALL, -INF, INF), ('儒', ['scroll'], ALL, -INF, INF), ('論語', ['scroll'], ALL, -INF, INF),
    ('紙', ['scroll'], EA + JP + W + CA, -INF, INF), ('書物', ['scroll'], EA + JP, -INF, INF), ('漢字', ['scroll'], ALL, -INF, INF), ('経典', ['scroll'], ALL, -INF, INF),
    ('歴史書', ['scroll'], ALL, -INF, INF), ('詩', ['scroll'], EA + JP, -INF, INF), ('木版', ['scroll'], ALL, -INF, INF), ('甲骨', ['scroll'], ALL, -INF, INF),
    ('ジャンク', ['junk'], ALL, -INF, INF), ('鄭和', ['junk'], ALL, -INF, INF), ('倭寇', ['junk'], ALL, -INF, INF), ('海禁', ['junk'], ALL, -INF, INF), ('朝貢', ['junk', 'china-gate'], ALL, -INF, INF),
    ('大運河', ['junk'], EA, -INF, INF), ('稲', ['rice-village'], ALL, -INF, INF), ('米', ['rice-village'], EA + JP + SEA + SA, -INF, 1850),
    # 仏教・ヒンドゥー・イスラーム
    ('ストゥーパ', ['stupa'], ALL, -INF, INF), ('仏塔', ['stupa', 'pagoda'], ALL, -INF, INF), ('アショーカ', ['stupa'], ALL, -INF, INF), ('ボロブドゥール', ['stupa'], ALL, -INF, INF),
    ('仏教', ['pagoda'], EA + JP, -INF, INF), ('仏教', ['stupa'], ALL, -INF, INF), ('仏', ['pagoda'], EA + JP, -INF, 1700), ('寺', ['pagoda'], EA + JP, -INF, INF), ('寺', ['hindu-temple', 'stupa'], SA + SEA, -INF, INF),
    ('僧', ['pagoda'], EA + JP, -INF, INF), ('僧', ['stupa'], SA + SEA + CA, -INF, INF),
    ('ヒンドゥー', ['hindu-temple'], ALL, -INF, INF), ('アンコール', ['hindu-temple'], ALL, -INF, INF), ('ヴィシュヌ', ['hindu-temple'], ALL, -INF, INF), ('シヴァ', ['hindu-temple'], ALL, -INF, INF),
    ('グプタ', ['hindu-temple', 'stupa'], ALL, -INF, INF), ('バラモン', ['hindu-temple'], ALL, -INF, INF),
    ('モスク', ['mosque'], ALL, -INF, INF), ('イスラーム', ['mosque'], ISLAM, -INF, INF), ('ムスリム', ['mosque'], ISLAM, -INF, INF), ('カリフ', ['mosque'], ALL, -INF, INF),
    ('スルタン', ['mosque'], ALL, -INF, INF), ('メッカ', ['mosque', 'caravan'], ALL, -INF, INF), ('ウマイヤ', ['mosque'], ALL, -INF, INF), ('アッバース', ['mosque'], ALL, -INF, INF),
    ('バグダード', ['mosque'], ALL, -INF, INF), ('オスマン', ['mosque'], ALL, -INF, 1923), ('サファヴィー', ['mosque'], ALL, -INF, INF), ('ムガル', ['mosque'], ALL, -INF, INF),
    ('ティムール', ['mosque'], ALL, -INF, INF), ('トンブクトゥ', ['mud-mosque'], ALL, -INF, INF), ('ソンガイ', ['mud-mosque'], ALL, -INF, INF), ('マリ', ['mud-mosque'], AF, -INF, INF),
    ('ガーナ', ['mud-mosque', 'caravan'], AF, -INF, 1900), ('サハラ', ['caravan', 'oasis'], ALL, -INF, INF), ('岩塩', ['caravan'], ALL, -INF, INF),
    # 交易・遊牧
    ('隊商', ['caravan'], ALL, -INF, INF), ('らくだ', ['caravan'], ALL, -INF, INF), ('ラクダ', ['caravan'], ALL, -INF, INF), ('シルクロード', ['caravan', 'oasis'], ALL, -INF, INF),
    ('絹', ['caravan'], W + CA, -INF, INF), ('オアシス', ['oasis'], ALL, -INF, INF), ('サマルカンド', ['oasis', 'mosque'], ALL, -INF, INF), ('ソグド', ['caravan', 'oasis'], ALL, -INF, INF),
    ('砂漠', ['oasis', 'caravan'], ALL, -INF, INF), ('遊牧', ['yurt-steppe', 'horse-riders'], ALL, -INF, INF), ('騎馬', ['horse-riders', 'yurt-steppe'], ALL, -INF, INF),
    ('モンゴル', ['yurt-steppe', 'horse-riders'], ALL, -INF, INF), ('チンギス', ['yurt-steppe', 'horse-riders'], ALL, -INF, INF), ('草原', ['yurt-steppe'], ALL, -INF, INF),
    ('突厥', ['yurt-steppe', 'horse-riders'], ALL, -INF, INF), ('スキタイ', ['horse-riders'], ALL, -INF, INF), ('ウイグル', ['yurt-steppe'], ALL, -INF, INF), ('フン', ['horse-riders'], EU + CA, -INF, 600),
    ('鮮卑', ['yurt-steppe'], ALL, -INF, INF), ('駅伝', ['horse-riders'], ALL, -INF, INF),
    # 中世ヨーロッパ
    ('ヴァイキング', ['viking-ship'], ALL, -INF, INF), ('ノルマン', ['viking-ship', 'castle-stone'], ALL, -INF, INF), ('ノルウェー', ['viking-ship'], ALL, -INF, 1200), ('デーン', ['viking-ship'], ALL, -INF, INF), ('北欧', ['viking-ship'], ALL, -INF, 1200), ('アイスランド', ['viking-ship'], ALL, -INF, 1200), ('グリーンランド', ['viking-ship'], ALL, -INF, 1500), ('ヴィンランド', ['viking-ship'], ALL, -INF, INF),
    ('教皇', ['cathedral'], ALL, -INF, INF), ('カトリック', ['cathedral'], ALL, -INF, INF), ('教会', ['cathedral'], ALL, -INF, INF), ('聖堂', ['cathedral'], ALL, -INF, INF),
    ('修道院', ['cathedral'], ALL, -INF, INF), ('キリスト教', ['cathedral'], ALL, 300, INF), ('司教', ['cathedral'], ALL, -INF, INF), ('ゴシック', ['cathedral'], ALL, -INF, INF), ('十字軍', ['castle-stone', 'cathedral'], ALL, -INF, INF),
    ('騎士', ['castle-stone'], ALL, -INF, INF), ('封建', ['castle-stone'], ALL, -INF, INF), ('荘園', ['castle-stone', 'rice-village'], ALL, -INF, INF), ('諸侯', ['castle-stone'], EU, -INF, INF),
    ('城', ['japan-castle'], JP, -INF, INF), ('城', ['castle-stone'], EU + W, -INF, INF),
    ('ハンザ', ['harbor'], ALL, -INF, INF), ('ヴェネツィア', ['galley', 'harbor'], ALL, -INF, 1700), ('ジェノヴァ', ['galley', 'harbor'], ALL, -INF, 1700),
    ('大学', ['cathedral', 'printing-press'], EU, -INF, 1800), ('羅針盤', ['compass'], ALL, -INF, INF), ('火薬', ['cannon'], ALL, -INF, INF),
    ('印刷', ['printing-press'], ALL, -INF, INF), ('活版', ['printing-press'], ALL, -INF, INF), ('グーテンベルク', ['printing-press'], ALL, -INF, INF), ('宗教改革', ['printing-press', 'cathedral'], ALL, -INF, INF),
    ('ルター', ['printing-press'], ALL, -INF, INF), ('聖書', ['printing-press'], ALL, -INF, INF), ('新聞', ['printing-press'], ALL, -INF, INF),
    ('ルネサンス', ['cathedral', 'globe'], ALL, -INF, INF),
    # 大航海時代〜近世
    ('大航海', ['sailing-ship'], ALL, -INF, INF), ('航海', ['sailing-ship', 'compass'], ALL, -INF, INF), ('コロンブス', ['sailing-ship'], ALL, -INF, INF), ('マゼラン', ['sailing-ship', 'globe'], ALL, -INF, INF),
    ('ガマ', ['sailing-ship'], ALL, -INF, INF), ('帆船', ['sailing-ship'], ALL, -INF, INF), ('東インド会社', ['sailing-ship', 'harbor'], ALL, -INF, INF), ('喜望峰', ['sailing-ship'], ALL, -INF, INF),
    ('世界一周', ['globe', 'sailing-ship'], ALL, -INF, INF), ('地動説', ['globe'], ALL, -INF, INF), ('天文', ['globe'], ALL, -INF, INF), ('地図', ['globe', 'compass'], ALL, -INF, INF),
    ('科学', ['globe'], ALL, 1500, INF), ('ニュートン', ['globe'], ALL, -INF, INF), ('ガリレイ', ['globe'], ALL, -INF, INF), ('啓蒙', ['printing-press', 'globe'], ALL, -INF, INF), ('百科全書', ['printing-press'], ALL, -INF, INF),
    ('絶対王政', ['palace-baroque'], ALL, -INF, INF), ('ヴェルサイユ', ['palace-baroque', 'hall-meeting'], ALL, -INF, INF), ('王政', ['palace-baroque'], EU, 1600, INF), ('ハプスブルク', ['palace-baroque'], ALL, 1600, INF),
    ('オランダ', ['windmill', 'sailing-ship'], EU, 1500, 1800), ('干拓', ['windmill'], ALL, -INF, INF), ('風車', ['windmill'], ALL, -INF, INF),
    ('銀', ['inca-wall', 'sailing-ship'], AM, 1500, 1800), ('インカ', ['inca-wall'], ALL, -INF, INF), ('アンデス', ['inca-wall'], ALL, -INF, INF), ('クスコ', ['inca-wall'], ALL, -INF, INF),
    ('マヤ', ['maya-pyramid'], ALL, -INF, INF), ('アステカ', ['maya-pyramid'], ALL, -INF, INF), ('テオティワカン', ['maya-pyramid'], ALL, -INF, INF), ('オルメカ', ['maya-pyramid'], ALL, -INF, INF), ('テノチティトラン', ['maya-pyramid'], ALL, -INF, INF),
    ('植民', ['sailing-ship', 'harbor'], AM + AF + SEA + SA, 1500, 1850), ('砂糖', ['sailing-ship', 'harbor'], ALL, 1500, 1850), ('香辛料', ['sailing-ship', 'market'], ALL, -INF, INF), ('胡椒', ['harbor', 'market'], ALL, -INF, INF),
    ('議会', ['parliament'], ALL, -INF, INF), ('憲法', ['parliament'], ALL, -INF, INF), ('独立宣言', ['parliament', 'hall-meeting'], ALL, -INF, INF), ('国会', ['parliament'], ALL, -INF, INF),
    ('共和', ['parliament'], ALL, 1650, INF), ('選挙', ['parliament'], ALL, 1650, INF), ('大統領', ['parliament'], ALL, -INF, INF), ('首相', ['parliament'], ALL, -INF, INF), ('内閣', ['parliament'], ALL, -INF, INF),
    ('民主', ['parliament'], ALL, 1700, INF), ('独立', ['parliament'], ALL, 1770, INF), ('革命', ['parliament'], ALL, 1650, INF), ('人権', ['parliament'], ALL, -INF, INF),
    ('条約', ['hall-meeting'], ALL, 1600, INF), ('会議', ['hall-meeting'], ALL, 1600, INF), ('講和', ['hall-meeting'], ALL, 1600, INF), ('同盟', ['hall-meeting'], ALL, 1600, INF),
    ('国際連合', ['hall-meeting'], ALL, -INF, INF), ('国連', ['hall-meeting'], ALL, -INF, INF), ('国際連盟', ['hall-meeting'], ALL, -INF, INF), ('首脳', ['hall-meeting'], ALL, -INF, INF), ('宣言', ['hall-meeting'], ALL, 1700, INF),
    # 近代
    ('産業革命', ['factory'], ALL, -INF, INF), ('工場', ['factory'], ALL, -INF, INF), ('工業', ['factory'], ALL, -INF, INF), ('紡績', ['factory'], ALL, -INF, INF), ('製糸', ['factory'], ALL, -INF, INF),
    ('綿', ['factory'], ALL, 1770, INF), ('蒸気機関', ['factory', 'steam-train'], ALL, -INF, INF), ('製鉄', ['factory'], ALL, 1770, INF), ('石炭', ['factory', 'steam-train'], ALL, -INF, INF), ('労働', ['factory'], ALL, 1800, INF),
    ('鉄道', ['steam-train'], ALL, -INF, INF), ('機関車', ['steam-train'], ALL, -INF, INF), ('汽車', ['steam-train'], ALL, -INF, INF), ('新幹線', ['bridge'], ALL, -INF, INF),
    ('蒸気船', ['steamship'], ALL, -INF, INF), ('汽船', ['steamship'], ALL, -INF, INF), ('運河', ['steamship', 'harbor'], ALL, 1800, INF), ('スエズ', ['steamship'], ALL, -INF, INF), ('パナマ', ['steamship'], ALL, -INF, INF),
    ('黒船', ['steamship'], ALL, -INF, INF), ('ペリー', ['steamship'], ALL, -INF, INF), ('開国', ['steamship', 'harbor'], ALL, 1800, INF), ('開港', ['steamship', 'harbor'], ALL, 1800, INF),
    ('万国博覧会', ['iron-tower'], ALL, -INF, INF), ('博覧会', ['iron-tower'], ALL, -INF, INF), ('電信', ['iron-tower'], ALL, -INF, INF), ('電波', ['iron-tower'], ALL, -INF, INF), ('ラジオ', ['iron-tower'], ALL, -INF, INF), ('テレビ', ['iron-tower'], ALL, -INF, INF),
    ('橋', ['bridge'], ALL, 1860, INF), ('ニューヨーク', ['skyscraper', 'bridge'], ALL, 1890, INF), ('大恐慌', ['skyscraper'], ALL, -INF, INF), ('株', ['skyscraper'], ALL, 1890, INF), ('恐慌', ['skyscraper', 'factory'], ALL, 1890, INF),
    ('ガス灯', ['western-town'], ALL, -INF, INF), ('文明開化', ['western-town'], ALL, -INF, INF), ('れんが', ['western-town'], ALL, 1850, INF), ('明治', ['western-town', 'parliament'], JP, -INF, INF),
    ('移民', ['tent-camp', 'steamship'], ALL, -INF, INF), ('難民', ['tent-camp'], ALL, -INF, INF), ('開拓', ['tent-camp'], ALL, -INF, INF), ('ゴールドラッシュ', ['tent-camp'], ALL, -INF, INF), ('西部', ['tent-camp'], AM, -INF, INF),
    ('アルプス', ['snow-pass'], ALL, -INF, INF), ('ヒマラヤ', ['snow-pass'], ALL, -INF, INF), ('峠', ['snow-pass'], ALL, -INF, INF), ('山越え', ['snow-pass'], ALL, -INF, INF), ('チベット', ['snow-pass'], ALL, -INF, INF), ('探検', ['tent-camp'], ALL, -INF, INF), ('岬', ['sailing-ship'], ALL, 1400, 1900), ('南極', ['snow-pass'], ALL, -INF, INF),
    # 20世紀
    ('飛行機', ['airplane'], ALL, -INF, INF), ('宇宙飛行', ['space'], ALL, -INF, INF), ('リンドバーグ', ['airplane'], ALL, -INF, INF), ('ライト兄弟', ['airplane'], ALL, -INF, INF), ('飛行船', ['airplane'], ALL, -INF, INF), ('飛行', ['airplane'], ALL, 1900, INF), ('航空', ['airplane'], ALL, 1900, INF), ('空港', ['airplane'], ALL, -INF, INF),
    ('ロケット', ['rocket'], ALL, -INF, INF), ('人工衛星', ['space'], ALL, -INF, INF), ('宇宙', ['space', 'rocket'], ALL, 1950, INF), ('月面', ['space'], ALL, -INF, INF), ('アポロ', ['rocket', 'space'], ALL, -INF, INF), ('スプートニク', ['space'], ALL, -INF, INF),
    ('高度経済成長', ['port-modern', 'skyscraper'], ALL, -INF, INF), ('石油', ['port-modern'], ALL, 1950, INF), ('貿易摩擦', ['port-modern'], ALL, -INF, INF), ('コンテナ', ['port-modern'], ALL, -INF, INF), ('自動車', ['factory'], ALL, -INF, INF),
    ('オリンピック', ['skyscraper'], ALL, 1950, INF), ('インターネット', ['skyscraper'], ALL, -INF, INF), ('コンピュータ', ['skyscraper'], ALL, -INF, INF), ('ベルリンの壁', ['wall-stone'], ALL, -INF, INF),
    # 日本
    ('縄文', ['jomon-village'], ALL, -INF, INF), ('貝塚', ['jomon-village'], ALL, -INF, INF), ('竪穴', ['jomon-village'], ALL, -INF, INF), ('土偶', ['jomon-village'], ALL, -INF, INF), ('三内丸山', ['jomon-village'], ALL, -INF, INF),
    ('弥生', ['rice-village'], ALL, -INF, INF), ('稲作', ['rice-village'], ALL, -INF, INF), ('水田', ['rice-village'], ALL, -INF, INF), ('環濠', ['rice-village'], ALL, -INF, INF), ('吉野ヶ里', ['rice-village'], ALL, -INF, INF),
    ('古墳', ['kofun'], ALL, -INF, INF), ('埴輪', ['kofun'], ALL, -INF, INF), ('前方後円', ['kofun'], ALL, -INF, INF), ('大王', ['kofun'], JP, -INF, INF),
    ('神社', ['torii'], ALL, -INF, INF), ('神宮', ['torii'], ALL, -INF, INF), ('鳥居', ['torii'], ALL, -INF, INF), ('伊勢', ['torii'], ALL, -INF, INF), ('出雲', ['torii'], ALL, -INF, INF), ('神道', ['torii'], ALL, -INF, INF),
    ('法隆寺', ['pagoda'], ALL, -INF, INF), ('大仏', ['pagoda'], ALL, -INF, INF), ('遣唐使', ['china-gate', 'junk'], ALL, -INF, INF), ('遣隋使', ['china-gate'], ALL, -INF, INF),
    ('平城京', ['china-gate'], ALL, -INF, INF), ('平安京', ['china-gate'], ALL, -INF, INF), ('藤原京', ['china-gate'], ALL, -INF, INF), ('律令', ['china-gate'], JP, -INF, INF), ('朝廷', ['china-gate', 'torii'], JP, -INF, 1200),
    ('和歌', ['scroll'], ALL, -INF, INF), ('物語', ['scroll'], JP, -INF, INF), ('日記', ['scroll'], JP, -INF, INF), ('かな文字', ['scroll'], JP, -INF, 1300), ('仮名', ['scroll'], JP, -INF, 1300), ('絵巻', ['scroll'], ALL, -INF, INF),
    ('鎌倉', ['torii'], JP, -INF, INF), ('武士', ['torii', 'japan-castle'], JP, -INF, INF), ('幕府', ['japan-castle', 'torii'], JP, -INF, INF), ('執権', ['torii'], JP, -INF, INF),
    ('戦国', ['japan-castle'], JP, -INF, INF), ('大名', ['japan-castle'], JP, -INF, INF), ('天守', ['japan-castle'], ALL, -INF, INF), ('信長', ['japan-castle'], ALL, -INF, INF), ('秀吉', ['japan-castle'], ALL, -INF, INF), ('家康', ['japan-castle'], ALL, -INF, INF),
    ('江戸', ['edo-town'], JP, -INF, INF), ('町人', ['edo-town'], ALL, -INF, INF), ('歌舞伎', ['edo-town'], ALL, -INF, INF), ('浮世絵', ['edo-town'], ALL, -INF, INF), ('元禄', ['edo-town'], ALL, -INF, INF), ('寺子屋', ['edo-town'], ALL, -INF, INF),
    ('鎖国', ['harbor', 'sailing-ship'], JP, -INF, INF), ('出島', ['harbor', 'sailing-ship'], ALL, -INF, INF), ('長崎', ['harbor', 'sailing-ship'], JP, -INF, 1860), ('南蛮', ['sailing-ship'], ALL, -INF, INF), ('朱印船', ['junk'], ALL, -INF, INF),
    ('一揆', ['rice-village'], JP, -INF, INF), ('飢饉', ['rice-village'], ALL, -INF, INF), ('年貢', ['rice-village'], ALL, -INF, INF), ('検地', ['rice-village'], ALL, -INF, INF), ('農民', ['rice-village'], EA + JP + SEA, -INF, INF),
    ('港', ['harbor'], ALL, -INF, INF), ('貿易', ['harbor', 'market'], ALL, -INF, INF), ('交易', ['harbor', 'market', 'caravan'], ALL, -INF, INF), ('商人', ['market', 'harbor'], ALL, -INF, INF),
    ('市場', ['market'], ALL, -INF, INF), ('バザール', ['market'], ALL, -INF, INF), ('貨幣', ['market'], ALL, -INF, INF), ('通貨', ['market'], ALL, -INF, INF), ('商業', ['market'], ALL, -INF, INF), ('定期市', ['market'], ALL, -INF, INF),
    ('都', ['china-gate'], EA + JP, -INF, 1200), ('首都', ['parliament'], ALL, 1700, INF),
]

# 地域×時代の既定（先のものほど優先。使われた回数が少ないものから選ぶ）
D = {
    'kodai': {
        'west-asia': ['ziggurat', 'wall-mudbrick', 'clay-tablet', 'reed-boat', 'market'], 'europe': ['greek-temple', 'stone-circle', 'galley', 'harbor'],
        'east-asia': ['wall-mudbrick', 'china-gate', 'rice-village', 'great-wall'], 'south-asia': ['wall-mudbrick', 'stupa', 'rice-village', 'market'],
        'southeast-asia': ['rice-village', 'harbor'], 'central-asia': ['yurt-steppe', 'oasis', 'horse-riders'], 'africa': ['pyramid', 'reed-boat', 'oasis'],
        'americas': ['maya-pyramid', 'market', 'stone-circle'], 'japan': ['jomon-village', 'rice-village'],
    },
    'c01-06': {
        'europe': ['aqueduct', 'colosseum', 'wall-stone', 'harbor'], 'west-asia': ['wall-mudbrick', 'caravan', 'oasis', 'market'],
        'east-asia': ['china-gate', 'great-wall', 'scroll', 'pagoda', 'rice-village'], 'south-asia': ['stupa', 'hindu-temple', 'market'],
        'southeast-asia': ['harbor', 'hindu-temple', 'rice-village'], 'central-asia': ['oasis', 'caravan', 'yurt-steppe'], 'africa': ['oasis', 'market', 'harbor'],
        'americas': ['maya-pyramid', 'market'], 'japan': ['kofun', 'rice-village', 'torii'],
    },
    'c07-12': {
        'europe': ['castle-stone', 'cathedral', 'wall-stone', 'market'], 'west-asia': ['mosque', 'market', 'caravan', 'scroll'],
        'east-asia': ['china-gate', 'pagoda', 'scroll', 'junk', 'rice-village'], 'south-asia': ['hindu-temple', 'stupa', 'market'],
        'southeast-asia': ['hindu-temple', 'stupa', 'harbor', 'rice-village'], 'central-asia': ['mosque', 'oasis', 'caravan', 'yurt-steppe'],
        'africa': ['mud-mosque', 'caravan', 'harbor', 'market'], 'americas': ['maya-pyramid', 'market'], 'japan': ['pagoda', 'torii', 'china-gate', 'scroll', 'rice-village'],
    },
    'c13-15': {
        'europe': ['cathedral', 'castle-stone', 'wall-stone', 'market', 'harbor'], 'west-asia': ['mosque', 'market', 'caravan', 'wall-mudbrick'],
        'east-asia': ['china-gate', 'junk', 'great-wall', 'scroll'], 'south-asia': ['mosque', 'hindu-temple', 'market'],
        'southeast-asia': ['harbor', 'junk', 'hindu-temple', 'market'], 'central-asia': ['yurt-steppe', 'mosque', 'caravan', 'oasis'],
        'africa': ['mud-mosque', 'caravan', 'harbor'], 'americas': ['maya-pyramid', 'inca-wall', 'market'], 'japan': ['torii', 'pagoda', 'rice-village', 'harbor', 'scroll'],
    },
    'c16-18': {
        'europe': ['palace-baroque', 'harbor', 'cathedral', 'globe', 'windmill', 'hall-meeting', 'printing-press'], 'west-asia': ['mosque', 'market', 'caravan'],
        'east-asia': ['china-gate', 'junk', 'scroll', 'harbor'], 'south-asia': ['mosque', 'harbor', 'market'], 'southeast-asia': ['harbor', 'sailing-ship', 'market'],
        'central-asia': ['mosque', 'yurt-steppe', 'caravan'], 'africa': ['harbor', 'sailing-ship', 'mud-mosque'], 'americas': ['harbor', 'sailing-ship', 'cathedral', 'inca-wall', 'parliament'],
        'japan': ['japan-castle', 'edo-town', 'rice-village', 'harbor'],
    },
    'c19': {
        'europe': ['factory', 'parliament', 'steam-train', 'western-town', 'bridge', 'iron-tower', 'hall-meeting'], 'west-asia': ['mosque', 'steamship', 'market'],
        'east-asia': ['harbor', 'steamship', 'china-gate', 'junk'], 'south-asia': ['steam-train', 'harbor', 'market'], 'southeast-asia': ['harbor', 'steamship', 'rice-village'],
        'central-asia': ['snow-pass', 'caravan', 'yurt-steppe'], 'africa': ['harbor', 'steamship', 'tent-camp', 'steam-train'], 'americas': ['steam-train', 'parliament', 'tent-camp', 'harbor'],
        'japan': ['edo-town', 'western-town', 'steamship', 'steam-train', 'parliament', 'factory'],
    },
    'c20': {
        'europe': ['hall-meeting', 'parliament', 'western-town', 'factory', 'bridge', 'skyscraper'], 'west-asia': ['mosque', 'port-modern', 'oasis', 'parliament'],
        'east-asia': ['parliament', 'factory', 'port-modern', 'hall-meeting'], 'south-asia': ['parliament', 'steam-train', 'market'],
        'southeast-asia': ['port-modern', 'rice-village', 'parliament'], 'central-asia': ['yurt-steppe', 'factory', 'snow-pass'], 'africa': ['parliament', 'port-modern', 'market'],
        'americas': ['skyscraper', 'bridge', 'factory', 'parliament'], 'japan': ['factory', 'parliament', 'skyscraper', 'port-modern', 'steam-train'],
    },
}
KWS = {k[0] for k in K}
FALLBACK = ['harbor', 'parliament', 'wall-stone', 'market', 'rice-village', 'oasis', 'snow-pass']


def year_ok(sid, y):
    lo, hi = SCENE_YEARS[sid]
    return lo <= y <= hi


def seg_text(s):
    lines = ' '.join(l.get('text', '') for l in s.get('lines', []))
    place = s.get('place') or {}
    place = place.get('name', '') if isinstance(place, dict) else str(place)
    title = s.get('title', '') if s.get('kind') in ('special', 'bulletin') else ''
    return s.get('telop', '') + ' ' + title, place, lines, s.get('note', '')


def candidates(s, region, y):
    """キーワードの点数順の候補（地域・年で絞った後）"""
    telop, place, body, note = seg_text(s)
    score, order = Counter(), {}
    fields = [(telop, 3), (place, 2), (body, 1), (note, 0.5)]
    # その欄で、もっと長いキーワードの一部として出ているだけの語は数えない（「革命」と「産業革命」など）
    hit = [{kw for kw in KWS if kw in f} for f, _ in fields]
    hit = [{kw for kw in h if not any(kw != o and kw in o for o in h)} for h in hit]
    for i, (kw, ids, regs, lo, hi) in enumerate(K):
        if regs and region not in regs:
            continue
        if not (lo <= y <= hi):
            continue
        pts = sum(w for (f, w), h in zip(fields, hit) if kw in h)
        if not pts:
            continue
        for j, sid in enumerate(ids):
            if not year_ok(sid, y):
                continue
            score[sid] += pts * (1 if j == 0 else 0.6)
            order.setdefault(sid, i + j * 0.1)
    return sorted(score, key=lambda k: (-score[k], order[k]))


def is_grim(s):
    telop, place, body, note = seg_text(s)
    t = telop + ' ' + body
    return any(w in t for w in WAR)


def main():
    segs = []
    for era in ERAS:
        d = json.load(open(os.path.join(ROOT, 'data', 'episodes', era + '.json'), encoding='utf-8'))
        for no, ep in d['episodes'].items():
            for si, s in enumerate(ep['segments']):
                if s.get('kind') in KINDS:
                    segs.append((era, no, ep, si, s))
    total = len(segs)
    cap = int(total * 0.10)
    used = Counter()
    items, prev, how = {}, {}, Counter()
    for era, no, ep, si, s in segs:
        y = ep.get('year', 0)
        region = s.get('region') or ('japan' if s.get('kind') == 'japan' else 'europe')
        grim = is_grim(s)
        ok = lambda sid: year_ok(sid, y) and (not grim or sid in CALM) and sid != prev.get(no) and used[sid] < cap
        pick = next((sid for sid in candidates(s, region, y) if ok(sid)), None)
        if pick:
            how['キーワード'] += 1
        else:
            base = D[era].get(region, [])
            pool = [sid for sid in base if ok(sid)] or [sid for sid in FALLBACK if ok(sid)]
            if not pool:
                pool = [sid for sid in base + FALLBACK if year_ok(sid, y) and (not grim or sid in CALM)] or ['harbor']
            # 先の候補ほど選ばれやすく、使われた回数が多いものは避ける
            rank = lambda k: base.index(k) if k in base else len(base) + FALLBACK.index(k)
            pick = min(pool, key=lambda k: (used[k] + 6 * rank(k), rank(k)))
            how['地域×時代の既定'] += 1
        if grim:
            how['戦争・災害など（穏やかな場面）'] += 1
        used[pick] += 1
        prev[no] = pick
        items[f'{no}-{si}'] = pick
    out = {
        'note': 'ニュースの区切り（top・local・japan・special・bulletin）ごとの場面の絵。キーは「回-segments の位置（0から）」、値は js/scenes.js の場面のID。tools/scenes.py で作る。',
        'items': items,
    }
    with open(os.path.join(ROOT, 'data', 'scenes.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
        f.write('\n')
    print(f'対象の区切り: {total}（上限 1場面 {cap}）')
    for k, v in how.items():
        print(f'  {k}: {v}')
    print(f'使われた場面: {len(used)} / {len(SCENE_YEARS)}')
    for sid, n in used.most_common():
        print(f'  {sid:16s} {n:4d}  {n / total * 100:4.1f}%')
    unused = sorted(set(SCENE_YEARS) - set(used))
    if unused:
        print('使われなかった場面:', ', '.join(unused))


if __name__ == '__main__':
    main()
