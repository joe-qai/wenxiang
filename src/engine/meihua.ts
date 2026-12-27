// 确定性梅花易数引擎（时间 / 报数 / 数字起卦 · 本互变 · 体用五类 · 可复核 trace）
import { SOURCES } from '../data/sources';
/** 梅花易数推演规则的来源登记 id（见 data/sources.ts）。 */
export const ENGINE_SOURCE_ID = SOURCES.engine.id;
export interface Tri { n: string; s: string; nat: string; wy: string; lines: number[] }
export interface HexInfo { no: number; name: string; guaCi: string; gist: string }
export interface HexFull extends HexInfo { upper: number; lower: number; lines: number[] }
export interface TiYong { ti: number; yong: number; tiName: string; yongName: string; tiWx: string; yongWx: string; rel: string; movingInLower: boolean }
export interface CastMeta { method: string; when?: string; lunar?: string; yearBranch?: string; month?: string; day?: string; hourBranch?: string; a?: number; b?: number }
export interface CastResult {
  engineVersion: string; ben: HexFull; hu: HexFull; bian: HexFull; moving: number; tiYong: TiYong;
  lines: number[]; bianLines: number[]; meta: CastMeta; trace: string[]; topic?: string; matter?: string;
}

/* ============ 问象交互原型 · 数据与确定性引擎 ============ */
export const ENGINE_VERSION = '0.2.0';

export const TRI: Record<number, Tri> = {
  1:{n:'乾',s:'☰',nat:'天',wy:'金',lines:[1,1,1]},
  2:{n:'兑',s:'☱',nat:'泽',wy:'金',lines:[1,1,0]},
  3:{n:'离',s:'☲',nat:'火',wy:'火',lines:[1,0,1]},
  4:{n:'震',s:'☳',nat:'雷',wy:'木',lines:[1,0,0]},
  5:{n:'巽',s:'☴',nat:'风',wy:'木',lines:[0,1,1]},
  6:{n:'坎',s:'☵',nat:'水',wy:'水',lines:[0,1,0]},
  7:{n:'艮',s:'☶',nat:'山',wy:'土',lines:[0,0,1]},
  8:{n:'坤',s:'☷',nat:'地',wy:'土',lines:[0,0,0]}
};
const TRI_BY_NAME: Record<string, number> = {}; Object.keys(TRI).forEach((k) => { TRI_BY_NAME[TRI[Number(k)].n] = Number(k); });

/* 64 卦：文王卦序 · 上卦+下卦 → [序号, 卦名, 卦辞] */
const HEX_SRC: [string, number, string, string][] = [
['乾乾',1,'乾为天','元，亨，利，贞。'],['坤坤',2,'坤为地','元亨，利牝马之贞。君子有攸往，先迷后得主，利；西南得朋，东北丧朋。安贞吉。'],
['坎震',3,'水雷屯','元亨，利贞。勿用有攸往，利建侯。'],['艮坎',4,'山水蒙','亨。匪我求童蒙，童蒙求我。初筮告，再三渎，渎则不告。利贞。'],
['坎乾',5,'水天需','有孚，光亨，贞吉。利涉大川。'],['乾坎',6,'天水讼','有孚窒惕，中吉，终凶。利见大人，不利涉大川。'],
['坤坎',7,'地水师','贞，丈人吉，无咎。'],['坎坤',8,'水地比','吉。原筮，元永贞，无咎。不宁方来，后夫凶。'],
['巽乾',9,'风天小畜','亨。密云不雨，自我西郊。'],['乾兑',10,'天泽履','履虎尾，不咥人，亨。'],
['坤乾',11,'地天泰','小往大来，吉亨。'],['乾坤',12,'天地否','否之匪人，不利君子贞，大往小来。'],
['乾离',13,'天火同人','同人于野，亨。利涉大川，利君子贞。'],['离乾',14,'火天大有','元亨。'],
['坤艮',15,'地山谦','亨，君子有终。'],['震坤',16,'雷地豫','利建侯行师。'],
['兑震',17,'泽雷随','元亨利贞，无咎。'],['艮巽',18,'山风蛊','元亨，利涉大川。先甲三日，后甲三日。'],
['坤兑',19,'地泽临','元亨利贞。至于八月有凶。'],['巽坤',20,'风地观','盥而不荐，有孚颙若。'],
['离震',21,'火雷噬嗑','亨。利用狱。'],['艮离',22,'山火贲','亨。小利有攸往。'],
['艮坤',23,'山地剥','不利有攸往。'],['坤震',24,'地雷复','亨。出入无疾，朋来无咎。反复其道，七日来复，利有攸往。'],
['乾震',25,'天雷无妄','元亨利贞。其匪正有眚，不利有攸往。'],['艮乾',26,'山天大畜','利贞。不家食吉，利涉大川。'],
['艮震',27,'山雷颐','贞吉。观颐，自求口实。'],['兑巽',28,'泽风大过','栋桡。利有攸往，亨。'],
['坎坎',29,'坎为水','习坎，有孚，维心亨，行有尚。'],['离离',30,'离为火','利贞，亨。畜牝牛，吉。'],
['兑艮',31,'泽山咸','亨，利贞。取女吉。'],['震巽',32,'雷风恒','亨，无咎，利贞。利有攸往。'],
['乾艮',33,'天山遁','亨。小利贞。'],['震乾',34,'雷天大壮','利贞。'],
['离坤',35,'火地晋','康侯用锡马蕃庶，昼日三接。'],['坤离',36,'地火明夷','利艰贞。'],
['巽离',37,'风火家人','利女贞。'],['离兑',38,'火泽睽','小事吉。'],
['坎艮',39,'水山蹇','利西南，不利东北。利见大人，贞吉。'],['震坎',40,'雷水解','利西南。无所往，其来复吉；有攸往，夙吉。'],
['艮兑',41,'山泽损','有孚，元吉，无咎，可贞，利有攸往。曷之用？二簋可用享。'],['巽震',42,'风雷益','利有攸往，利涉大川。'],
['兑乾',43,'泽天夬','扬于王庭，孚号有厉。告自邑，不利即戎，利有攸往。'],['乾巽',44,'天风姤','女壮，勿用取女。'],
['兑坤',45,'泽地萃','亨。王假有庙，利见大人，亨，利贞。用大牲吉，利有攸往。'],['坤巽',46,'地风升','元亨。用见大人，勿恤。南征吉。'],
['兑坎',47,'泽水困','亨。贞大人吉，无咎。有言不信。'],['坎巽',48,'水风井','改邑不改井，无丧无得，往来井井。汔至亦未繘井，羸其瓶，凶。'],
['兑离',49,'泽火革','己日乃孚。元亨利贞，悔亡。'],['离巽',50,'火风鼎','元吉，亨。'],
['震震',51,'震为雷','亨。震来虩虩，笑言哑哑。震惊百里，不丧匕鬯。'],['艮艮',52,'艮为山','艮其背，不获其身；行其庭，不见其人。无咎。'],
['巽艮',53,'风山渐','女归吉，利贞。'],['震兑',54,'雷泽归妹','征凶，无攸利。'],
['震离',55,'雷火丰','亨。王假之，勿忧，宜日中。'],['离艮',56,'火山旅','小亨。旅贞吉。'],
['巽巽',57,'巽为风','小亨。利有攸往，利见大人。'],['兑兑',58,'兑为泽','亨，利贞。'],
['巽坎',59,'风水涣','亨。王假有庙，利涉大川，利贞。'],['坎兑',60,'水泽节','亨。苦节不可贞。'],
['巽兑',61,'风泽中孚','豚鱼吉。利涉大川，利贞。'],['震艮',62,'雷山小过','亨，利贞。可小事，不可大事。飞鸟遗之音，不宜上，宜下，大吉。'],
['坎离',63,'水火既济','亨，小利贞。初吉终乱。'],['离坎',64,'火水未济','亨。小狐汔济，濡其尾，无攸利。']
];

/* 每卦一句中性主题（原创，非古籍原文） */
const GIST: Record<number, string> = {
1:'刚健进取，重在把握节奏、不逞强。',2:'柔顺承载，宜稳守本位、顺势而为。',3:'起步维艰，宜积蓄力量、广结助力。',4:'蒙昧待启，宜虚心求教、循序学习。',5:'等待时机，宜守信蓄力、不急于进。',6:'争讼之象，宜退一步求中和、慎起冲突。',
7:'众力所向，宜纪律分明、师出有名。',8:'亲附比辅，宜择善而从。',9:'小有积蓄，密云不雨，宜先完善细节。',10:'履虎尾而慎行，宜守礼有节、注意分寸。',11:'通达交泰，上下相交，宜趁势沟通。',12:'闭塞不通，宜收敛自守、蓄势待时。',
13:'同心同人，宜开放合作、求同存异。',14:'丰盛富有，宜谦和守中、不骄不溢。',15:'谦卑自守，谦受益，宜低调务实。',16:'和乐振奋，宜顺应人心、顺时而动。',17:'随顺时势，宜择善而随、不盲从。',18:'整弊治乱，宜清理遗留、重整秩序。',
19:'居上临下，宜以宽厚之心待人。',20:'观察省思，宜先看后动、以身作则。',21:'决断去阻，宜明是非、果断处理积弊。',22:'文饰小利，宜重实质而非表象。',23:'剥落之象，宜守静自保、不适进取。',24:'一阳来复，宜及时回头、重新开始。',
25:'无妄为真，宜守正不虚、不妄动。',26:'大有蓄聚，宜厚积薄发、养精蓄锐。',27:'颐养之道，宜慎言行、节饮食、养身心。',28:'栋桡之象，宜非常之事、行非常之勇。',29:'重险相习，宜守诚履险、磨炼心性。',30:'附丽光明，宜柔顺守正、心怀光明。',
31:'感应相通，宜真诚相待、自然相感。',32:'恒久之道，宜持之以恒、不轻易改辙。',33:'适时退避，宜暂避锋芒、以退为进。',34:'阳刚壮盛，宜守正持礼、不恃强。',35:'日出地上，宜循序上进、展示才能。',36:'明入地中，宜艰贞自守、韬光养晦。',
37:'家道之象，宜内外分明、各守其位。',38:'睽违异向，宜小事求同、大处缓图。',39:'行路艰难，宜反省修身、求助贤达。',40:'解除难局，宜趁势解开、既往不咎。',41:'损下益上，宜损有余、补不足。',42:'损上益下，宜施予于人、广结善缘。',
43:'决断除恶，宜光明正大、不留后患。',44:'不期而遇，宜防微杜渐、慎对诱惑。',45:'荟萃聚合，宜诚敬待人、聚而有礼。',46:'积小成高，宜循序渐进、不断提升。',47:'困穷之境，宜守正待时、不怨不尤。',48:'井养不穷，宜修己及人、保持稳定。',
49:'变革更新，宜顺时革新、取信于众。',50:'鼎新之象，宜养贤任能、稳中求新。',51:'震动警醒，宜处变不惊、反躬自省。',52:'止其所止，宜适可而止、心不外驰。',53:'循序渐进，宜按部就班、稳步向前。',54:'归妹之象，宜明分守礼、勿急就章。',
55:'丰盛广大，宜居安思危、日中则昃。',56:'旅居客位，宜谦和谨慎、随遇而安。',57:'顺风入物，宜柔和深入、申明命令。',58:'和悦相处，宜真诚和悦、守正不谄。',59:'涣散重聚，宜凝聚人心、涣散疑虑。',60:'节制有度，宜适可而止、张弛有度。',
61:'中孚至诚，宜以诚感人、言而有信。',62:'小有过越，宜小事可成、大事缓图。',63:'既济已成，宜守成防微、慎终如始。',64:'未济待济，宜审慎前行、留有余地。'
};

/* 64 卦索引：key = 上卦名+下卦名 */
const HEX: Record<string, HexFull> = {};
const HEX_BY_LINES: Record<string, HexFull> = {};
const HEX_BY_NO: Record<number, HexFull> = {};
HEX_SRC.forEach(([k,no,name,ci])=>{
  const upper = TRI_BY_NAME[k[0]], lower = TRI_BY_NAME[k[1]];
  const lines = TRI[lower].lines.concat(TRI[upper].lines);
  HEX[k] = {no, name, upper, lower, lines, guaCi: ci, gist: GIST[no]};
  HEX_BY_LINES[lines.join('')] = HEX[k];
  HEX_BY_NO[no] = HEX[k];
});

/* ===== 确定性梅花易数引擎 ===== */
const SHENG: Record<string, string> = {金:'水',水:'木',木:'火',火:'土',土:'金'};   // 我生者
const KE: Record<string, string> = {木:'土',土:'水',水:'火',火:'金',金:'木'};       // 我克者

export function num8(n: number){ const r = n % 8; return r === 0 ? 8 : r; }
export function num6(n: number){ const r = n % 6; return r === 0 ? 6 : r; }
export function makeHex(upperName: string, lowerName: string): HexFull {
  const up = TRI_BY_NAME[upperName], lo = TRI_BY_NAME[lowerName];
  return { ...HEX[upperName + lowerName], upper: up, lower: lo, lines: TRI[lo].lines.concat(TRI[up].lines) };
}
function hexFromLines(lines: number[]): HexFull {
  const bits = lines.join('');
  const h = HEX_BY_LINES[bits];
  return h ? {...h} : { no:0, name:'未知卦', gist:'', upper:0, lower:0, lines:[], guaCi:'' };
}

/* 体用生克关系：体 = 不含动爻之卦，用 = 含动爻之卦 */
export function tiYongOf(lines: number[], moving: number): TiYong {
  const lowerLines = lines.slice(0,3), upperLines = lines.slice(3,6);
  const movingInLower = moving <= 3;
  const yongLines = movingInLower ? lowerLines : upperLines;
  const tiLines = movingInLower ? upperLines : lowerLines;
  const findTri = (ls: number[]): number => (ls.join('')==='111')?1:(ls.join('')==='110')?2:(ls.join('')==='101')?3:(ls.join('')==='100')?4:(ls.join('')==='011')?5:(ls.join('')==='010')?6:(ls.join('')==='001')?7:8;
  const yong = findTri(yongLines), ti = findTri(tiLines);
  const tiWx = TRI[ti].wy, yongWx = TRI[yong].wy;
  let rel;
  if (tiWx === yongWx) rel = '比和';
  else if (SHENG[yongWx] === tiWx) rel = '用生体';
  else if (SHENG[tiWx] === yongWx) rel = '体生用';
  else if (KE[tiWx] === yongWx) rel = '体克用';
  else rel = '用克体';
  return { ti, yong, tiName:TRI[ti].n, yongName:TRI[yong].n, tiWx, yongWx, rel, movingInLower };
}

function buildCast(lines: number[], moving: number, meta: CastMeta): CastResult {
  const ben = hexFromLines(lines);
  // 互卦：下互 = 2,3,4 爻；上互 = 3,4,5 爻（自下而上计）
  const huLower = lines.slice(1,4), huUpper = lines.slice(2,5);
  const huLines = huLower.concat(huUpper);
  const hu: HexFull = {...HEX_BY_LINES[huLines.join('')]};
  const bianLines = lines.slice();
  bianLines[moving-1] = bianLines[moving-1] ? 0 : 1;
  const bian: HexFull = {...HEX_BY_LINES[bianLines.join('')]};
  const tiYong = tiYongOf(lines, moving);
  return {
    engineVersion: ENGINE_VERSION,
    ben, hu, bian, moving, tiYong,
    lines: lines.slice(), bianLines,
    meta, trace: []
  };
}

/* 公历 → 农历（浏览器 Intl 中国历法；年度范围以运行环境为准） */
const LUNAR_MONTH: Record<string, number> = {'正':1,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'冬':11,'腊':12,'十二':12};
export interface LunarInfo { year: number; month: number; day: number; isLeap: boolean; monthRaw: string }
export function lunarOf(date: Date): LunarInfo {
  const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{year:'numeric',month:'long',day:'numeric'} as Intl.DateTimeFormatOptions).formatToParts(date);
  const get = (t: string) => (parts.find((p) => p.type === t) as { value?: string } | undefined)?.value || '';
  const year = parseInt(get('relatedYear'),10);
  const monthRaw = get('month');
  const isLeap = monthRaw.indexOf('闰') >= 0;
  const mDigits = monthRaw.match(/\d+/);
  let month;
  if (mDigits) month = parseInt(mDigits[0],10);
  else month = LUNAR_MONTH[monthRaw.replace('月','').replace('闰','')] || 1;
  const day = parseInt(get('day'),10);
  return { year, month, day, isLeap, monthRaw };
}
export const BRANCH = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
export function yearBranch(lunarYear: number){ return ((lunarYear - 4) % 12 + 12) % 12 + 1; }      // 子=1…亥=12
export function hourBranch(hour: number){ return Math.floor(((hour + 1) % 24) / 2) + 1; }            // 23–01 子时=1
export function formatDate(dt: Date){
  const p = (n: number) => String(n).padStart(2,'0');
  return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())} ${p(dt.getHours())}:${p(dt.getMinutes())}`;
}
export function castByTime(dt: Date): CastResult {
  const lunar = lunarOf(dt);
  const yb = yearBranch(lunar.year);
  const hb = hourBranch(dt.getHours());
  const upperN = num8(yb + lunar.month + lunar.day);
  const lowerN = num8(yb + lunar.month + lunar.day + hb);
  const moving = num6(yb + lunar.month + lunar.day + hb);
  const lines = TRI[lowerN].lines.concat(TRI[upperN].lines);
  const cast = buildCast(lines, moving, {
    method:'time', when: formatDate(dt),
    lunar: `农历${lunar.year}年${lunar.monthRaw}${lunar.day}日`,
    yearBranch: BRANCH[yb-1] + '年（' + yb + '）',
    month: lunar.month + '月', day: lunar.day + '日',
    hourBranch: BRANCH[hb-1] + '时（' + hb + '）'
  });
  cast.trace = [
    `年支 ${BRANCH[yb-1]}=${yb}，月 ${lunar.month}，日 ${lunar.day}，时支 ${BRANCH[hb-1]}=${hb}`,
    `上卦 =（年支 ${yb} + 月 ${lunar.month} + 日 ${lunar.day}）÷ 8 余 ${upperN} → ${TRI[upperN].n}${TRI[upperN].nat}`,
    `下卦 =（${yb} + ${lunar.month} + ${lunar.day} + ${hb}）÷ 8 余 ${lowerN} → ${TRI[lowerN].n}${TRI[lowerN].nat}`,
    `动爻 =（${yb} + ${lunar.month} + ${lunar.day} + ${hb}）÷ 6 余 ${moving} → 第 ${moving} 爻`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`
  ];
  return cast;
}
export function castByNumbers(a: number, b: number, method: string): CastResult {
  const upperN = num8(a), lowerN = num8(b), moving = num6(a + b);
  const lines = TRI[lowerN].lines.concat(TRI[upperN].lines);
  const cast = buildCast(lines, moving, { method, a, b });
  cast.trace = [
    `上卦数 ${a} ÷ 8 余 ${upperN} → ${TRI[upperN].n}${TRI[upperN].nat}`,
    `下卦数 ${b} ÷ 8 余 ${lowerN} → ${TRI[lowerN].n}${TRI[lowerN].nat}`,
    `动爻 =（${a} + ${b}）÷ 6 余 ${moving} → 第 ${moving} 爻`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`
  ];
  return cast;
}

/** 由「第几卦 + 动爻」还原一次起卦结果（分享二维码深链回看用）。
 *  只依赖卦序与动爻，不含所问之事、话题与起卦输入；互卦、变卦、体用按同一套规则重算。 */
export function castByHexNo(no: number, moving: number): CastResult | null {
  const ben = HEX_BY_NO[no];
  if (!ben || !Number.isInteger(moving) || moving < 1 || moving > 6) return null;
  const cast = buildCast(ben.lines, moving, { method: 'share' });
  cast.topic = '其它';
  cast.trace = [
    `由分享二维码还原：本卦 ${cast.ben.name}（第 ${cast.ben.no} 卦），动第 ${moving} 爻；不含所问之事`,
    `本卦 ${cast.ben.name} → 互卦 ${cast.hu.name} → 变卦 ${cast.bian.name}；体 ${cast.tiYong.tiName}${cast.tiYong.tiWx}，用 ${cast.tiYong.yongName}${cast.tiYong.yongWx}，${cast.tiYong.rel}`
  ];
  return cast;
}

export function hexByLines(lines: number[]): HexFull { return hexFromLines(lines); }
export const HEX_BY_KEY = HEX;
