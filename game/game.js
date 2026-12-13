'use strict';
/* ============================================================
   《东周列国志 · 天下》 游戏主程序
   ============================================================ */

const SAVE_KEY = 'dzlzz.save.v1';
const MAP_W = 1000, MAP_H = 1200;
/* 舆图内容盒：将列国分布拉伸为竖幅，铺满手机屏 */
const CX = 516, CY = 601, CW = 640, CH = 920;
const TXS = 0.74, TYS = 1.15;
function tx(x){ return 500 + (x - 500) * TXS; }
function ty(y){ return 600 + (y - 480) * TYS; }

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = n => { n = Math.round(n); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
const MONTHS = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
const DIFF_COLOR = {'强':'#9c2b20','中':'#8a6a2f','弱':'#4c7460','小':'#6a6255','危':'#7a3f8a'};

let G = null;              // 游戏局面
let UI = { tab:'map', panel:null, city:null, attack:null };
let pendingEvent = null;
let mapCanvas = null, mctx = null;
let mapW = 0, mapH = 0, baseScale = 1;
const view = { zoom:1, px:0, py:0 };
const pointers = new Map();
let dragInfo = null, pinchInfo = null, lastTap = 0, lastPinch = 0;

/* ---------------- 基础访问 ---------------- */
function stateCities(g, s){ return Object.values(g.cities).filter(c => c.owner === s); }
function ownCities(g){ return stateCities(g, g.player); }
function gensIn(g, cityId){ return g.generals.filter(x => x.alive && !x.captive && x.city === cityId); }
function genById(g, id){ return g.generals.find(x => x.id === id); }
function adjacent(g, id){
  const out = [];
  EDGES.forEach(e => { if(e[0] === id) out.push(e[1]); else if(e[1] === id) out.push(e[0]); });
  return out;
}
function isAlly(g, a, b){
  return g.allies.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
}
function setAlly(g, a, b, on){
  g.allies = g.allies.filter(p => !((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)));
  if(on) g.allies.push([a, b]);
}
function relGet(g, a, b){
  if(a === b) return 100;
  const k = [a, b].sort().join('|');
  return g.rel[k] || 0;
}
function relSet(g, a, b, v){
  if(a === b) return;
  const k = [a, b].sort().join('|');
  g.rel[k] = clamp(Math.round(v), -100, 100);
}
function addRel(g, s, v){ relSet(g, g.player, s, relGet(g, g.player, s) + v); }
function cityCap(c){ return Math.round(c.pop * 260 + c.wall * 20); }
function stateGold(g, s){ return stateCities(g, s).reduce((a, c) => a + c.gold, 0); }
function stateFood(g, s){ return stateCities(g, s).reduce((a, c) => a + c.food, 0); }
function stateTroops(g, s){ return stateCities(g, s).reduce((a, c) => a + c.troops, 0); }
function capitalOf(g, s){
  const st = STATES[s];
  if(g.cities[st.capital] && g.cities[st.capital].owner === s) return g.cities[st.capital];
  return stateCities(g, s)[0];
}
function log(g, text, type){
  g.log.push({ t: g.turn, text: text, type: type || 'info' });
  if(g.log.length > 220) g.log.shift();
}
function skillOf(x){ return SKILLS[x.skill] || {}; }
function multOf(gens, key, enemyState){
  let m = 1;
  (gens || []).forEach(x => {
    const sk = skillOf(x);
    if(!sk[key]) return;
    if(sk.vs && sk.vs !== enemyState) return;
    m += sk[key] - 1;
  });
  return Math.min(2.4, m);
}
function numOf(gens, key){
  let n = 0;
  (gens || []).forEach(x => { const sk = skillOf(x); if(sk[key]) n += sk[key]; });
  return n;
}

/* ---------------- 开局 ---------------- */
function newGame(playerId){
  const cities = {};
  CITY_DEFS.forEach(d => {
    cities[d.id] = {
      id: d.id, name: d.name, x: d.x, y: d.y, label: d.label, note: d.note,
      owner: d.state, pop: d.pop, farm: d.farm, com: d.com, wall: d.wall,
      order: 82, troops: d.troops, gold: d.gold, food: d.food
    };
  });
  const generals = GENERAL_DEFS.map((d, i) => {
    const x = Object.assign({}, d);
    x.id = 'g' + i;
    x.owner = d.state;
    x.city = d.city;
    x.loyalty = clamp(80 + ri(0, 20), 1, 100);
    x.alive = true;
    x.captive = false;
    x.captiveBy = null;
    x.ruler = (d.name === STATES[d.state].ruler);
    const sk = SKILLS[d.skill];
    if(sk && sk.loyal === true) x.loyalty = 100;
    else if(sk && sk.loyal < 0) x.loyalty = 30 + ri(0, 20);
    return x;
  });
  const g = {
    player: playerId, turn: 1, bc: 632, prestige: 10, hegemon: null,
    cities: cities, generals: generals, rel: {}, allies: [], log: [],
    over: false, win: false, stats: { battles: 0, wins: 0, captured: 0 },
    flags: {}
  };
  // 初始列国情谊
  relSet(g, 'jin', 'chu', -35);
  relSet(g, 'wu', 'chu', -45);
  relSet(g, 'wu', 'yue', -55);
  relSet(g, 'qi', 'lu', -15);
  relSet(g, 'zheng', 'song', -25);
  relSet(g, 'jin', 'qin', 15);
  relSet(g, 'zhou', 'zheng', -10);
  relSet(g, 'chu', 'cai', -20);
  relSet(g, 'jin', 'wei', 10);
  relSet(g, 'lu', 'ju', -10);
  relSet(g, 'qi', 'ju', -10);
  relSet(g, 'yan', 'qi', 0);
  relSet(g, 'qin', 'rong', 0);
  log(g, '周室东迁，王纲解纽。诸侯并峙，天下无主。', 'era');
  log(g, '【' + STATES[playerId].full + '】' + STATES[playerId].ruler + '承业而兴，志在匡扶社稷，混一宇内。', 'era');
  return g;
}

/* ---------------- 收入与生产 ---------------- */
function produce(g){
  Object.values(g.cities).forEach(c => {
    const gens = gensIn(g, c.id);
    const gm = multOf(gens, 'econGold'), fm = multOf(gens, 'econFood');
    c.gold += Math.round(c.pop * c.com / 18 * gm);
    c.food += Math.round(c.pop * c.farm / 7 * fm);
    c.food -= Math.round(c.troops * 0.022);
    if(c.food < 0){
      c.food = 0;
      c.troops = Math.max(500, Math.round(c.troops * 0.97));
      c.order = Math.max(0, c.order - 2);
    }
    if(c.order < 60) c.order = Math.min(100, c.order + 1);
    c.pop = Math.min(99, Math.round((c.pop + 0.04) * 100) / 100);
    c.troops = Math.min(c.troops, cityCap(c) + 2000);
    c.gold = Math.min(99999, c.gold);
    c.food = Math.min(99999, c.food);
  });
  if(g.hegemon && stateCities(g, g.hegemon).length) g.prestige += 1;
}

/* ---------------- 战斗 ---------------- */
function powerOf(troops, gens, multKey, enemyState, order, extra, duelBonus){
  const avgLead = gens.length ? gens.reduce((a, x) => a + x.lead, 0) / gens.length : 45;
  let m = 1 + avgLead / 130;
  m *= multOf(gens, multKey, enemyState);
  m *= (0.78 + order / 260);
  m *= (1 + (duelBonus || 0));
  m *= (1 + (extra || 0));
  return troops * m * rnd(0.9, 1.1);
}

function battle(g, fromId, toId, atkTroops, atkGenIds, opts){
  opts = opts || {};
  const from = g.cities[fromId], to = g.cities[toId];
  if(!from || !to) return null;
  const atkState = from.owner, defState = to.owner;
  if(atkState === defState) return null;
  const atkName = STATES[atkState].name, defName = STATES[defState].name;
  const lines = [];
  let atkGens = atkGenIds.map(id => genById(g, id)).filter(x => x && x.alive && !x.captive && x.city === fromId);
  if(!atkGens.length) atkGens = gensIn(g, fromId).slice(0, 3);
  let defGens = gensIn(g, toId).slice(0, 3);

  atkTroops = Math.min(atkTroops, from.troops);
  from.troops -= atkTroops;

  // 援军
  let reinforce = 0;
  if(!opts.noReinforce){
    adjacent(g, toId).forEach(cid => {
      const rc = g.cities[cid];
      if(rc.owner === defState && rc.troops > 8000 && Math.random() < 0.35){
        const send = Math.min(Math.round(rc.troops * 0.22), 4000);
        rc.troops -= send;
        reinforce += send;
        lines.push('【援军】' + defName + '遣将自' + rc.name + '赴援，得兵 ' + fmt(send) + '。');
      }
    });
  }
  let defTroops = to.troops + reinforce;

  lines.push('【点兵】' + atkName + '将 ' + (atkGens.map(x => x.name).join('、') || '偏师') +
    ' 率兵 ' + fmt(atkTroops) + '，攻 ' + defName + '之' + to.name + '。');
  if(defGens.length) lines.push('【守城】' + defName + '守将 ' + defGens.map(x => x.name).join('、') +
    ' 婴城固守，城中兵 ' + fmt(defTroops) + '。');
  else lines.push('【守城】城中无将，仅以兵卒 ' + fmt(defTroops) + ' 闭门拒守。');

  // 单挑
  let duelA = 0, duelD = 0;
  if(atkGens.length && defGens.length && Math.random() < 0.45){
    const a = atkGens.slice().sort((x, y) => y.war - x.war)[0];
    const d = defGens.slice().sort((x, y) => y.war - x.war)[0];
    const av = a.war + (skillOf(a).duel || 0) + rnd(0, 18);
    const dv = d.war + (skillOf(d).duel || 0) + rnd(0, 18);
    if(Math.abs(av - dv) >= 6){
      if(av > dv){
        lines.push('【单挑】' + a.name + ' 纵马挺枪，与 ' + d.name + ' 大战数十合，' + d.name + ' 力怯败走！' + atkName + '军士气大振。');
        duelA = 0.12;
        atkGens = atkGens.filter(x => x !== a); atkGens.push(a);
        if(Math.random() < 0.35) defGens = defGens.filter(x => x !== d);
      } else {
        lines.push('【单挑】' + d.name + ' 大喝一声，' + a.name + ' 遮拦不住，拨马便走。' + defName + '军欢声雷动。');
        duelD = 0.12;
        if(Math.random() < 0.35) atkGens = atkGens.filter(x => x !== a);
      }
    } else {
      lines.push('【单挑】' + a.name + ' 与 ' + d.name + ' 两马相交，战五十余合不分胜负。');
    }
  }

  let atkLossTotal = 0, defLossTotal = 0;
  const rounds = ['一','二','三','四'];
  for(let r = 0; r < 4 && atkTroops > 0 && defTroops > 0; r++){
    const ap = powerOf(atkTroops, atkGens, 'atk', defState, from.order, 0, duelA);
    const dp = powerOf(defTroops, defGens, 'def', atkState, to.order, to.wall / 220, duelD);
    const aLoss = Math.min(atkTroops, Math.round(dp * 0.10 * rnd(0.85, 1.15)));
    const dLoss = Math.min(defTroops, Math.round(ap * 0.09 * rnd(0.85, 1.15)));
    atkTroops -= aLoss; defTroops -= dLoss;
    atkLossTotal += aLoss; defLossTotal += dLoss;
    lines.push('【第' + rounds[r] + '阵】' + atkName + '军折 ' + fmt(aLoss) + '，' + defName + '军折 ' + fmt(dLoss) + '。');
  }

  let attackerWon = false;
  if(defTroops <= 0) attackerWon = true;
  else if(atkTroops <= 0) attackerWon = false;
  else attackerWon = false;

  const res = {
    fromId: fromId, toId: toId, atkState: atkState, defState: defState,
    cityName: to.name, attackerWon: attackerWon, lines: lines,
    atkLoss: atkLossTotal, defLoss: defLossTotal,
    atkInitial: atkTroops + atkLossTotal, defInitial: defTroops + defLossTotal,
    captured: false, eliminated: false, captives: []
  };
  g.stats.battles++;
  if(atkState === g.player && attackerWon) g.stats.wins++;

  if(attackerWon){
    const survivors = Math.max(300, Math.round(atkTroops * 0.9));
    // 守将或擒或走
    const stayGens = gensIn(g, toId).slice();
    stayGens.forEach(dg => {
      const rr = Math.random();
      if(rr < 0.5){
        dg.captive = true; dg.captiveBy = atkState; dg.city = null;
        res.captives.push(dg.name);
        lines.push('【擒将】' + dg.name + ' 力尽被擒。');
      } else if(rr < 0.9){
        const ref = nearestOwnCity(g, defState, toId);
        if(ref){ dg.city = ref; lines.push('【突围】' + dg.name + ' 突围而出，奔' + g.cities[ref].name + '。'); }
        else {
          dg.captive = true; dg.captiveBy = atkState; dg.city = null;
          res.captives.push(dg.name);
          lines.push('【擒将】' + dg.name + ' 无路可走，为 ' + atkName + '军所擒。');
        }
      } else {
        dg.alive = false;
        lines.push('【战殁】' + dg.name + ' 死战不退，殁于阵中。');
      }
    });
    // 攻城
    const plunderGold = Math.round(to.gold * 0.3);
    const plunderFood = Math.round(to.food * 0.3);
    to.gold -= plunderGold; to.food -= plunderFood;
    if(g.cities[fromId] && g.cities[fromId].owner === atkState){
      g.cities[fromId].gold += plunderGold;
      g.cities[fromId].food += plunderFood;
    }
    to.owner = atkState;
    to.troops = Math.max(1200, survivors);
    to.order = 30;
    to.wall = Math.max(20, Math.round(to.wall * 0.8));
    atkGens.forEach(x => { x.city = toId; x.loyalty = Math.min(100, x.loyalty + 3); });
    res.attackerWon = true;
    res.captured = true;
    lines.push('【克城】' + atkName + '军克' + to.name + '，获金 ' + fmt(plunderGold) + '、粮 ' + fmt(plunderFood) + '。');
    if(g.player === atkState) g.prestige += 10;
    else if(g.player === defState) g.prestige = Math.max(0, g.prestige - 6);
    // 灭国
    if(stateCities(g, defState).length === 0){
      res.eliminated = true;
      g.generals.forEach(x => {
        if(x.alive && !x.captive && x.owner === defState){
          x.captive = true; x.captiveBy = atkState; x.city = null;
          res.captives.push(x.name);
        }
      });
      lines.push('【灭国】' + STATES[defState].full + ' 社稷倾覆，宗庙不存。');
      log(g, '【灭国】' + atkName + '灭' + defName + '。', 'war');
    }
  } else {
    const back = Math.round(atkTroops * 0.85);
    from.troops += back;
    to.troops = defTroops;
    res.atkRemain = back;
    lines.push('【收兵】' + atkName + '军攻城不下，收兵而还，余众 ' + fmt(back) + '。');
    if(g.player === atkState) g.prestige = Math.max(0, g.prestige - 3);
    else if(g.player === defState) g.prestige += 4;
  }

  // 关系变化
  relSet(g, atkState, defState, relGet(g, atkState, defState) - 25);
  if(isAlly(g, atkState, defState)) setAlly(g, atkState, defState, false);

  const summary = res.attackerWon
    ? (atkName + '取' + defName + '之' + to.name)
    : (defName + '守' + to.name + '，' + atkName + '师退');
  log(g, summary + '（折兵 ' + fmt(atkLossTotal) + '：' + fmt(defLossTotal) + '）', 'war');
  return res;
}

function nearestOwnCity(g, state, fromId){
  const start = g.cities[fromId];
  if(!start) return null;
  const seen = {}; seen[fromId] = true;
  const q = [fromId];
  while(q.length){
    const cur = q.shift();
    if(g.cities[cur].owner === state) return cur;
    adjacent(g, cur).forEach(n => { if(!seen[n]){ seen[n] = true; q.push(n); } });
  }
  return null;
}

/* ---------------- AI ---------------- */
function aiTurn(g){
  const notes = [];
  const order = Object.keys(STATES).filter(s => s !== g.player && stateCities(g, s).length);
  for(let i = order.length - 1; i > 0; i--){ const j = ri(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
  order.forEach(s => {
    const cities = stateCities(g, s);
    if(!cities.length) return;
    // 内政
    cities.forEach(c => {
      const cap = cityCap(c);
      if(c.troops < cap * 0.72 && c.gold > 700 && c.food > 4000 && Math.random() < 0.55){
        const n = Math.min(cap - c.troops, ri(1000, 2600));
        const costG = Math.round(n * 0.2), costF = Math.round(n * 0.5);
        if(c.gold >= costG && c.food >= costF && n > 300){
          c.gold -= costG; c.food -= costF; c.troops += n;
          c.order = Math.max(20, c.order - 3);
        }
      }
      if(c.gold > 900 && Math.random() < 0.55){
        const cost = 240;
        c.gold -= cost;
        const k = ri(0, 3);
        if(k === 0) c.farm = Math.min(100, c.farm + 5);
        else if(k === 1) c.com = Math.min(100, c.com + 5);
        else if(k === 2) c.wall = Math.min(100, c.wall + 6);
        else c.order = Math.min(100, c.order + 6);
      }
    });
    // 招降在押之将
    const caps = g.generals.filter(x => x.captive && x.captiveBy === s);
    if(caps.length && Math.random() < 0.7){
      const x = caps.sort((a, b) => (b.lead + b.war) - (a.lead + a.war))[0];
      const cost = Math.round((x.lead + x.war + x.int + x.pol) * 2.0);
      const home = cities.sort((a, b) => b.gold - a.gold)[0];
      if(home && home.gold >= cost && Math.random() < 0.6){
        home.gold -= cost;
        x.owner = s; x.captive = false; x.captiveBy = null; x.city = home.id; x.loyalty = 60;
      }
    }
    // 军事
    if(g.turn < 4) return;
    let best = null;
    cities.forEach(c => {
      if(c.troops < 4200) return;
      const gens = gensIn(g, c.id).slice(0, 3);
      if(!gens.length) return;
      adjacent(g, c.id).forEach(tid => {
        const t = g.cities[tid];
        if(t.owner === s || isAlly(g, s, t.owner)) return;
        const ratio = c.troops / (t.troops * (1 + t.wall / 200) + 800);
        if(ratio > 1.25 && (!best || ratio > best.ratio)) best = { from: c, target: t, ratio: ratio, gens: gens };
      });
    });
    if(best){
      let chance = clamp(0.12 + (best.ratio - 1) * 0.28, 0.12, 0.68);
      if(best.target.owner === g.player) chance *= 0.85;
      if(Math.random() > chance) return;
      const send = Math.round(best.from.troops * 0.8);
      const res = battle(g, best.from.id, best.target.id, send, best.gens.map(x => x.id), { ai: true });
      if(res){
        if(res.eliminated) notes.push({ text: STATES[s].name + '灭' + STATES[res.defState].name + '，取其地。', major: true });
        else if(res.captured) notes.push({ text: STATES[s].name + '取' + STATES[res.defState].name + '之' + res.cityName + '。', major: false });
        if(res.atkState === g.player || res.defState === g.player){
          notes.push({ text: (res.attackerWon
            ? (STATES[res.atkState].full + '袭取我' + res.cityName + '！')
            : ('我' + res.cityName + '守军击退' + STATES[res.atkState].full + '，歼敌 ' + fmt(res.defLoss) + '。')), major: true });
        }
      }
    }
  });
  return notes.slice(0, 8);
}

/* ---------------- 玩家行动 ---------------- */
function dev(cityId, kind){
  if(['farm','com','wall','order'].indexOf(kind) < 0) return;
  const c = G.cities[cityId];
  if(!c || c.owner !== G.player) return;
  const gens = gensIn(G, cityId);
  const dv = multOf(gens, 'dev');
  const cost = kind === 'wall' ? 350 : (kind === 'order' ? 150 : 250);
  if(c.gold < cost){ toast('府库不足，需金 ' + cost); return; }
  c.gold -= cost;
  if(kind === 'farm') c.farm = Math.min(100, Math.round(c.farm + 5 * dv));
  else if(kind === 'com') c.com = Math.min(100, Math.round(c.com + 5 * dv));
  else if(kind === 'wall') c.wall = Math.min(100, Math.round(c.wall + 6 * dv));
  else if(kind === 'order'){
    const om = multOf(gens, 'order');
    c.order = Math.min(100, Math.round(c.order + 8 * om));
  }
  toast(c.name + ' ' + ({farm:'开垦田畴',com:'通商惠工',wall:'修缮城郭',order:'抚恤百姓'}[kind]) + '，民心稍安。');
  log(G, '【内政】' + c.name + '行' + ({farm:'开垦',com:'通商',wall:'修城',order:'安民'}[kind]) + '之政。');
  saveGame(); renderAll();
}

function recruit(cityId, n){
  const c = G.cities[cityId];
  if(!c || c.owner !== G.player) return;
  const cap = cityCap(c);
  if(c.troops >= cap){ toast('兵额已满，再征恐民不堪命。'); return; }
  n = Math.min(n, cap - c.troops);
  const rg = multOf(gensIn(G, cityId), 'recruit');
  n = Math.round(n * rg);
  const costG = Math.round(n * 0.2), costF = Math.round(n * 0.5);
  if(c.gold < costG || c.food < costF){ toast('金粮不足，无法征兵。'); return; }
  c.gold -= costG; c.food -= costF; c.troops += n;
  c.order = Math.max(15, c.order - Math.round(3 + n / 800));
  c.pop = Math.max(8, c.pop - n / 8000);
  toast(c.name + '征得新兵 ' + fmt(n) + '。');
  log(G, '【征兵】' + c.name + '征兵 ' + fmt(n) + '。');
  saveGame(); renderAll();
}

function rewardGeneral(gid){
  const x = genById(G, gid);
  if(!x || x.owner !== G.player) return;
  const c = G.cities[x.city];
  if(!c || c.gold < 300){ toast('府库不足。'); return; }
  c.gold -= 300;
  x.loyalty = Math.min(100, x.loyalty + 12);
  toast(x.name + '拜受赏赐，忠诚 +12。');
  log(G, '【赏赐】赐' + x.name + '金帛，忠诚稍增。');
  saveGame(); renderAll();
}

function moveGeneral(gid, destId){
  const x = genById(G, gid);
  const c = G.cities[destId];
  if(!x || !c || x.owner !== G.player || c.owner !== G.player) return;
  x.city = destId;
  toast(x.name + '调往' + c.name + '。');
  closeModal(); renderAll();
  openGeneral(gid);
}

function plot(originId, targetId, kind){
  const c = G.cities[originId], t = G.cities[targetId];
  if(!c || !t || c.owner !== G.player || t.owner === G.player) return;
  if(adjacent(G, originId).indexOf(targetId) < 0){ toast('鞭长莫及。'); return; }
  const costs = { li:'350', yao:'250', fen:'450', zhao:'600' };
  const cost = parseInt(costs[kind], 10);
  if(c.gold < cost){ toast('金不足 ' + cost + '。'); return; }
  const myGens = gensIn(G, originId).sort((a, b) => b.int - a.int);
  const enGens = gensIn(G, targetId).sort((a, b) => b.int - a.int);
  const myInt = myGens.length ? myGens[0].int : 50;
  const enInt = enGens.length ? enGens[0].int : 45;
  const pm = multOf(myGens, 'plot');
  const chance = clamp(0.38 + (myInt - enInt) / 180 + (pm - 1) * 0.5, 0.12, 0.92);
  c.gold -= cost;
  const ok = Math.random() < chance;
  if(kind === 'li'){
    if(ok && enGens.length){
      const dg = pick(enGens);
      dg.loyalty = Math.max(5, dg.loyalty - 20);
      toast('离间成功：' + dg.name + '忠诚大减。');
      log(G, '【计略】' + c.name + '遣间入' + t.name + '，离间' + dg.name + '。');
    } else { toast('计策不成，反被识破。'); log(G, '【计略】离间' + t.name + '不成。'); }
  } else if(kind === 'yao'){
    if(ok){ t.order = Math.max(5, t.order - 14); toast('谣言四起，' + t.name + '民心大乱。'); }
    else toast('谣言不攻自破。');
  } else if(kind === 'fen'){
    if(ok){ const burn = Math.round(t.food * 0.3); t.food -= burn; toast('火起粮仓，焚敌粮 ' + fmt(burn) + '。'); }
    else toast('细作被擒，火计不成。');
  } else if(kind === 'zhao'){
    const cands = enGens.filter(x => x.loyalty < 70);
    if(ok && cands.length){
      const dg = pick(cands);
      const dest = pick(ownCities(G));
      dg.owner = G.player; dg.city = dest.id; dg.loyalty = 55;
      toast(dg.name + '弃暗投明，来归我麾下！');
      log(G, '【招揽】' + dg.name + '自' + t.name + '来降。', 'good');
    } else toast('敌将不从。');
  }
  closeModal(); saveGame(); renderAll();
  if(UI.panel === 'city') renderCityPanel(UI.city);
}

/* ---------------- 回合结束 ---------------- */
function doEndTurn(){
  if(!G || G.over) return;
  closePanel();
  produce(G);
  const notes = aiTurn(G);
  G.turn++;
  checkEnd();
  saveGame();
  renderAll();
  const major = notes.filter(n => n.major);
  if(major.length) showSummary(major);
  else if(notes.length && G.turn % 4 === 0) showSummary(notes.slice(0, 5));
  if(!G.over) maybeEvent();
  if(!notes.length) toast('岁月流转，又是一月。');
}

function checkEnd(){
  if(Object.values(G.cities).every(c => c.owner === G.player)){
    G.over = true; G.win = true;
    log(G, '【一统】天下一统，诸侯归心。', 'good');
    showGameOver(true);
  } else if(stateCities(G, G.player).length === 0){
    G.over = true; G.win = false;
    log(G, '【亡国】宗庙倾覆，社稷不存。', 'bad');
    showGameOver(false);
  }
}

/* ---------------- 事件 ---------------- */
function maybeEvent(){
  if(Math.random() > 0.24) return;
  const ev = pick(EVENTS);
  if(pendingEvent) return;
  openEvent(ev);
}
function openEvent(ev){
  if($('#modal').classList.contains('show')){ pendingEvent = ev; return; }
  openModal(
    '<div class="event-seal">史</div>' +
    '<h2 class="modal-title">' + ev.title + '</h2>' +
    '<p class="event-text">' + ev.text + '</p>' +
    '<div class="event-opts">' +
    ev.opts.map((o, i) => '<button class="btn opt" data-ev="' + i + '">' + o.label + '</button>').join('') +
    '</div>'
  );
  $$('#modalCard [data-ev]').forEach(b => {
    b.onclick = () => {
      const opt = ev.opts[parseInt(b.dataset.ev, 10)];
      const msg = opt.effect(G);
      log(G, '【' + ev.title + '】' + opt.label + '。' + msg, 'event');
      closeModal();
      toast(msg);
      saveGame(); renderAll();
    };
  });
}

/* ---------------- 存档 ---------------- */
function saveGame(){
  if(!G) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch(e){}
}
function hasSave(){
  try { return !!localStorage.getItem(SAVE_KEY); } catch(e){ return false; }
}
function loadGame(){
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if(!s) return false;
    const g = JSON.parse(s);
    if(!g || !g.cities || !g.generals) return false;
    G = g;
    return true;
  } catch(e){ return false; }
}

/* ---------------- 通用 UI ---------------- */
let toastTimer = null;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}
function openModal(html, cls){
  const card = $('#modalCard');
  card.innerHTML = html;
  card.className = 'modal-card' + (cls ? ' ' + cls : '');
  const m = $('#modal');
  m.classList.remove('hidden');
  requestAnimationFrame(() => m.classList.add('show'));
  card.scrollTop = 0;
}
function closeModal(){
  const m = $('#modal');
  m.classList.remove('show');
  setTimeout(() => { if(!m.classList.contains('show')) m.classList.add('hidden'); }, 180);
  if(pendingEvent){
    const ev = pendingEvent; pendingEvent = null;
    setTimeout(() => openEvent(ev), 400);
  }
}
function closePanel(){
  $('#panel').classList.remove('open');
  UI.panel = null; UI.city = null;
  $$('#tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.id === 'map'));
}
function showSummary(notes){
  openModal(
    '<h2 class="modal-title">列国动向</h2>' +
    '<p class="modal-sub">斥候自四方归报</p>' +
    '<ul class="summary">' + notes.map(n => '<li>' + (typeof n === 'string' ? n : n.text) + '</li>').join('') + '</ul>' +
    '<button class="btn primary wide" data-a="closemodal">知悉</button>'
  );
}
function showHelp(){
  openModal(
    '<h2 class="modal-title">战略要略</h2>' +
    '<p class="modal-sub">东周列国志 · 天下</p>' +
    '<ul class="summary">' +
      '<li>点选城池，行开垦、通商、修城、安民、征兵之政。</li>' +
      '<li>出征须先择邻国城池，遣将统兵；兵多将寡则不能成军。</li>' +
      '<li>城池须留守卒五百，出征兵粮自城中支取。</li>' +
      '<li>计略可离间、谣言、焚粮、招揽，智者用之可抵万军。</li>' +
      '<li>外交可赠金、结盟、朝贡周室、会盟诸侯，以声望号令天下。</li>' +
      '<li>目标：尽取天下二十八城，混一宇内。</li>' +
    '</ul>' +
    '<button class="btn wide primary" data-a="closemodal">知 悉</button>'
  );
}
function showGameOver(win){
  const st = STATES[G.player];
  const html = '<div class="over-seal">' + (win ? '统' : '亡') + '</div>' +
    '<h1 class="over-title">' + (win ? '天下一统' : '社稷倾覆') + '</h1>' +
    '<p class="over-text">' + (win
      ? '周室之衰，天下无主。君以' + st.full + '之众，东征西讨，南抚北讨，终使列国归心，四海一统。'
      : '大厦将倾，非一木可支。' + st.full + '宗庙为墟，社稷不存，唯余青史数行。') + '</p>' +
    '<p class="over-stat">历时 ' + G.turn + ' 月 · 会战 ' + G.stats.battles + ' 次 · 声望 ' + G.prestige + '</p>' +
    '<button class="btn primary wide" data-a="newgame">再开一局</button>';
  const ov = $('#overlay');
  ov.innerHTML = '<div class="over-card">' + html + '</div>';
  ov.classList.remove('hidden');
  requestAnimationFrame(() => ov.classList.add('show'));
}

/* ---------------- 城池面板 ---------------- */
function renderCityPanel(id){
  const c = G.cities[id];
  if(!c) return;
  UI.city = id;
  const st = STATES[c.owner];
  const mine = c.owner === G.player;
  const gens = gensIn(G, id);
  const adjEnemies = adjacent(G, id).map(cid => G.cities[cid]).filter(x => x.owner !== G.player);
  const adjOwn = adjacent(G, id).map(cid => G.cities[cid]).filter(x => x.owner === G.player);

  const bars = [
    ['民心', c.order, '#9c6b2f'],
    ['农田', c.farm, '#6b7f3a'],
    ['商业', c.com, '#3f7684'],
    ['城防', c.wall, '#7b5a4a']
  ].map(b => '<div class="bar"><span>' + b[0] + '</span><div class="track"><i style="width:' + clamp(b[1],0,100) + '%;background:' + b[2] + '"></i></div><b>' + Math.round(b[1]) + '</b></div>').join('');

  let acts = '';
  if(mine){
    acts = '<div class="act-grid">' +
      actBtn('dev','farm','开垦','250金', c.gold < 250) +
      actBtn('dev','com','通商','250金', c.gold < 250) +
      actBtn('dev','wall','修城','350金', c.gold < 350) +
      actBtn('dev','order','安民','150金', c.gold < 150) +
      actBtn('recruit','1000','征兵','200金·500粮', c.gold < 200 || c.food < 500 || c.troops >= cityCap(c)) +
      actBtn('recruit','3000','大征','600金·1,500粮', c.gold < 600 || c.food < 1500 || c.troops >= cityCap(c)) +
      '<button class="act" data-a="sortie" data-id="' + id + '" ' + (adjEnemies.length?'':'disabled') + '><b>出征</b><small>' + (adjEnemies.length?'择邻而伐':'四境无警') + '</small></button>' +
      '<button class="act" data-a="plotopen" data-id="' + id + '" ' + (adjEnemies.length?'':'disabled') + '><b>计略</b><small>' + (adjEnemies.length?'离间·火计':'无邻可图') + '</small></button>' +
      '</div>';
  } else {
    acts = '<div class="act-grid">' +
      '<button class="act" data-a="attackopen" data-id="' + id + '" ' + (adjOwn.length?'':'disabled') + '><b>攻取</b><small>' + (adjOwn.length?'发兵攻城':'无邻接我城') + '</small></button>' +
      (adjOwn.length ? '<button class="act" data-a="plottype" data-id="' + id + '"><b>计略</b><small>遣间·焚粮</small></button>' : '') +
      '</div>';
  }

  const html =
    '<div class="sheet-head">' +
      '<span class="crest" style="background:' + st.color + '">' + st.name + '</span>' +
      '<div class="sheet-title"><h2>' + c.name + '</h2><div class="sub">' + st.full + ' · ' + c.note + '</div></div>' +
      '<button class="x" data-a="closepanel">✕</button>' +
    '</div>' +
    '<div class="stat-grid">' +
      '<div><span>人口</span><b>' + Math.round(c.pop) + ' 万</b></div>' +
      '<div><span>驻军</span><b>' + fmt(c.troops) + '</b></div>' +
      '<div><span>府金</span><b>' + fmt(c.gold) + '</b></div>' +
      '<div><span>粮秣</span><b>' + fmt(c.food) + '</b></div>' +
      '<div><span>兵额</span><b>' + fmt(cityCap(c)) + '</b></div>' +
      '<div><span>守将</span><b>' + (gens.length ? gens.length + ' 员' : '无') + '</b></div>' +
    '</div>' +
    '<div class="bars">' + bars + '</div>' +
    '<div class="gen-chips">' + (gens.length ? gens.map(x =>
      '<button class="chip" data-a="general" data-id="' + x.id + '"><i style="background:' + st.color + '"></i>' + x.name +
      '<small>统' + x.lead + ' 武' + x.war + ' 智' + x.int + '</small></button>').join('') : '<span class="muted">城中无将</span>') + '</div>' +
    acts +
    '<div class="panel-hint">' + (mine ? '兵额随人口与城防增长；出征须留守卒。' : '敌情虚实，斥候所报。') + '</div>';

  $('#panel').innerHTML = html;
  $('#panel').classList.add('open');
  $('#panel').scrollTop = 0;
  UI.panel = 'city';
}
function actBtn(a, v, label, cost, disabled){
  return '<button class="act" data-a="' + a + '" data-v="' + v + '" data-id="' + UI.city + '" ' + (disabled?'disabled':'') + '><b>' + label + '</b><small>' + cost + '</small></button>';
}

/* ---------------- 内政 / 武将 / 外交 / 纪事 ---------------- */
function renderInternal(){
  const cities = ownCities(G).slice().sort((a, b) => b.troops - a.troops);
  const html = '<div class="sheet-head"><div class="sheet-title"><h2>内政</h2><div class="sub">库府 ' + fmt(stateGold(G, G.player)) + ' 金 · ' + fmt(stateFood(G, G.player)) + ' 粮 · 兵 ' + fmt(stateTroops(G, G.player)) + '</div></div><button class="x" data-a="closepanel">✕</button></div>' +
    '<div class="city-list">' + cities.map(c => {
      const st = STATES[c.owner];
      return '<button class="city-row" data-a="city" data-id="' + c.id + '">' +
        '<span class="crest sm" style="background:' + st.color + '">' + st.name + '</span>' +
        '<span class="cr-main"><b>' + c.name + '</b><small>兵 ' + fmt(c.troops) + ' / ' + fmt(cityCap(c)) + ' · 金 ' + fmt(c.gold) + ' · 粮 ' + fmt(c.food) + '</small></span>' +
        '<span class="cr-bars"><i style="width:' + c.order + '%"></i><i style="width:' + c.farm + '%"></i><i style="width:' + c.com + '%"></i><i style="width:' + c.wall + '%"></i></span>' +
        '<span class="chev">›</span></button>';
    }).join('') + '</div>' +
    '<p class="panel-hint">民心 · 农田 · 商业 · 城防</p>';
  $('#panel').innerHTML = html;
  $('#panel').classList.add('open');
  $('#panel').scrollTop = 0;
  UI.panel = 'internal';
}

function loyaltyColor(v){ return v >= 80 ? '#4c7460' : (v >= 50 ? '#8a6a2f' : '#9c2b20'); }
function renderGenerals(){
  const mine = G.generals.filter(x => x.alive && !x.captive && x.owner === G.player);
  const held = G.generals.filter(x => x.alive && x.captive && x.captiveBy === G.player);
  const lost = G.generals.filter(x => x.alive && x.captive && x.owner === G.player && x.captiveBy !== G.player);
  const byCity = {};
  mine.forEach(x => { (byCity[x.city] = byCity[x.city] || []).push(x); });

  let html = '<div class="sheet-head"><div class="sheet-title"><h2>武将</h2><div class="sub">麾下 ' + mine.length + ' 员 · 在押 ' + held.length + ' 员</div></div><button class="x" data-a="closepanel">✕</button></div>';
  Object.keys(byCity).forEach(cid => {
    const c = G.cities[cid];
    if(!c) return;
    html += '<div class="group-label">' + c.name + '</div><div class="gen-list">' +
      byCity[cid].map(x => genRow(x, '')).join('') + '</div>';
  });
  if(held.length){
    html += '<div class="group-label">在押俘虏</div><div class="gen-list">' +
      held.map(x => genRow(x, '俘')).join('') + '</div>';
  }
  if(lost.length){
    html += '<div class="group-label">身陷敌营</div><div class="gen-list">' +
      lost.map(x => genRow(x, '囚')).join('') + '</div>';
  }
  $('#panel').innerHTML = html;
  $('#panel').classList.add('open');
  $('#panel').scrollTop = 0;
  UI.panel = 'generals';
}
function genRow(x, tag){
  const st = STATES[x.owner];
  return '<button class="gen-row" data-a="general" data-id="' + x.id + '">' +
    '<span class="crest sm" style="background:' + st.color + '">' + st.name + '</span>' +
    '<span class="gr-main"><b>' + x.name + (x.ruler ? ' <em>君</em>' : '') + (tag ? ' <em class="tag">' + tag + '</em>' : '') + '</b>' +
    '<small>统 ' + x.lead + ' · 武 ' + x.war + ' · 智 ' + x.int + ' · 政 ' + x.pol + '</small></span>' +
    '<span class="gr-skill">' + x.skill + '<small style="color:' + loyaltyColor(x.loyalty) + '">忠 ' + Math.round(x.loyalty) + '</small></span>' +
    '</button>';
}
function renderDiplomacy(){
  const alive = Object.keys(STATES).filter(s => s !== G.player && stateCities(G, s).length)
    .sort((a, b) => stateCities(G, b).length - stateCities(G, a).length);
  let html = '<div class="sheet-head"><div class="sheet-title"><h2>外交</h2><div class="sub">声望 ' + G.prestige + ' · ' + (G.hegemon === G.player ? '霸主' : (G.hegemon ? STATES[G.hegemon].name + '为霸主' : '天下无霸')) + '</div></div><button class="x" data-a="closepanel">✕</button></div>';
  html += '<div class="dip-top">' +
    '<button class="btn small" data-a="tribute">朝贡周室 <small>400金 · 声望+6</small></button>' +
    '<button class="btn small ' + (G.prestige >= 40 ? 'primary' : '') + '" data-a="hegemon" ' + (G.prestige >= 40 ? '' : 'disabled') + '>会盟诸侯 <small>2000金 · 声望40</small></button>' +
    '</div>';
  html += '<div class="dip-list">';
  alive.forEach(s => {
    const st = STATES[s];
    const rel = relGet(G, G.player, s);
    const ally = isAlly(G, G.player, s);
    const w = (rel + 100) / 2;
    html += '<div class="dip-row">' +
      '<div class="dip-head"><span class="crest sm" style="background:' + st.color + '">' + st.name + '</span>' +
      '<span class="dr-name"><b>' + st.full + '</b><small>' + stateCities(G, s).length + ' 城 · 兵 ' + fmt(stateTroops(G, s)) + '</small></span>' +
      '<span class="rel ' + (rel >= 50 ? 'good' : rel <= -30 ? 'bad' : '') + '">' + (rel > 0 ? '+' : '') + rel + (ally ? ' · 盟' : '') + '</span></div>' +
      '<div class="relbar"><i class="' + (ally ? 'ally' : '') + '" style="width:' + w + '%"></i></div>' +
      '<div class="dip-btns">' +
        '<button class="btn mini" data-a="gift" data-id="' + s + '">赠金 500</button>' +
        (ally ? '<button class="btn mini" data-a="breakally" data-id="' + s + '">断盟</button>'
              : '<button class="btn mini" data-a="ally" data-id="' + s + '" ' + (rel >= 60 ? '' : 'disabled') + '>结盟</button>') +
      '</div></div>';
  });
  html += '</div>';
  $('#panel').innerHTML = html;
  $('#panel').classList.add('open');
  $('#panel').scrollTop = 0;
  UI.panel = 'diplomacy';
}

function renderLog(){
  const rank = Object.keys(STATES).filter(s => stateCities(G, s).length)
    .map(s => ({ s: s, n: stateCities(G, s).length, t: stateTroops(G, s) }))
    .sort((a, b) => b.n - a.n || b.t - a.t).slice(0, 8);
  let html = '<div class="sheet-head"><div class="sheet-title"><h2>纪事</h2><div class="sub">第 ' + G.turn + ' 月 · 声望 ' + G.prestige + ' · 会战 ' + G.stats.battles + ' 次</div></div><button class="x" data-a="closepanel">✕</button></div>';
  html += '<div class="rank">' + rank.map((r, i) =>
    '<div class="rank-row"><span class="rk">' + (i + 1) + '</span><span class="crest sm" style="background:' + STATES[r.s].color + '">' + STATES[r.s].name + '</span>' +
    '<span class="rk-name">' + STATES[r.s].full + '</span><span class="rk-num">' + r.n + ' 城</span></div>').join('') + '</div>';
  html += '<div class="log-btns"><button class="btn mini" data-a="help">要略</button><button class="btn mini" data-a="save">存档</button><button class="btn mini" data-a="load">读档</button><button class="btn mini danger" data-a="newgame">重开</button></div>';
  html += '<div class="log-list">' + G.log.slice().reverse().map(e => {
    const cls = e.type === 'war' ? 'war' : e.type === 'good' ? 'good' : e.type === 'bad' ? 'bad' : e.type === 'era' ? 'era' : e.type === 'event' ? 'event' : '';
    return '<div class="log-row ' + cls + '">' + e.text + '</div>';
  }).join('') + '</div>';
  $('#panel').innerHTML = html;
  $('#panel').classList.add('open');
  $('#panel').scrollTop = 0;
  UI.panel = 'log';
}

/* ---------------- 武将详情 ---------------- */
function openGeneral(gid){
  const x = genById(G, gid);
  if(!x) return;
  const st = STATES[x.owner] || { name:'?', color:'#666', full:'在野' };
  const sk = skillOf(x);
  const city = x.city ? G.cities[x.city] : null;
  const mine = x.owner === G.player && !x.captive;
  const heldByMe = x.captive && x.captiveBy === G.player;
  const iCaptive = x.captive && x.owner === G.player && x.captiveBy !== G.player;
  const cost = Math.round((x.lead + x.war + x.int + x.pol) * 2.0);
  const myGens = ownCities(G).reduce((a, c) => a.concat(gensIn(G, c.id)), []);
  const chance = clamp(0.2 + (100 - x.loyalty) / 130 + (multOf(myGens, 'recruit') - 1) * 0.4, 0.05, 0.95);

  let btns = '';
  if(mine){
    btns = '<button class="btn" data-a="reward" data-id="' + x.id + '">赏赐 300金</button>' +
      '<button class="btn" data-a="move" data-id="' + x.id + '">调 动</button>';
  } else if(heldByMe){
    btns = '<button class="btn primary" data-a="recruitgen" data-id="' + x.id + '">招降 ' + fmt(cost) + '金 · ' + Math.round(chance * 100) + '%</button>' +
      '<button class="btn" data-a="release" data-id="' + x.id + '">释 放</button>';
  } else if(iCaptive){
    btns = '<button class="btn" data-a="ransom" data-id="' + x.id + '">赎还 ' + fmt(cost * 2) + '金</button>';
  }

  openModal(
    '<div class="gen-head"><span class="crest" style="background:' + st.color + '">' + (st.name || '?') + '</span>' +
    '<div><h2 class="modal-title">' + x.name + (x.ruler ? ' <em class="tag">君</em>' : '') + '</h2>' +
    '<p class="modal-sub">' + (st.full || '在野') + (city ? ' · ' + city.name : (x.captive ? ' · 在押' : '')) + '</p></div></div>' +
    '<div class="stat4">' +
      statBox('统率', x.lead) + statBox('武力', x.war) + statBox('智力', x.int) + statBox('政治', x.pol) +
    '</div>' +
    '<div class="skill-box"><b>' + x.skill + '</b><span>' + (sk.desc || '') + '</span></div>' +
    '<div class="gen-meta"><span>忠诚 <b style="color:' + loyaltyColor(x.loyalty) + '">' + Math.round(x.loyalty) + '</b></span>' +
      '<span>部队上限 <b>' + fmt(x.lead * 100) + '</b></span></div>' +
    '<p class="bio">' + x.bio + '</p>' +
    (btns ? '<div class="modal-btns">' + btns + '</div>' : '') +
    '<button class="btn wide ghost" data-a="closemodal">关 闭</button>'
  );
}
function statBox(label, v){
  const c = v >= 90 ? '#9c2b20' : v >= 75 ? '#8a6a2f' : v >= 55 ? '#4c7460' : '#6a6255';
  return '<div class="statbox"><span>' + label + '</span><b style="color:' + c + '">' + v + '</b></div>';
}

/* ---------------- 出征 ---------------- */
function openSortie(sourceId){
  const src = G.cities[sourceId];
  if(!src || src.owner !== G.player) return;
  const targets = adjacent(G, sourceId).map(id => G.cities[id]).filter(c => c.owner !== G.player);
  if(!targets.length){ toast('四境无警，无邻可伐。'); return; }
  openModal(
    '<h2 class="modal-title">择邻而伐</h2><p class="modal-sub">' + src.name + ' 可用之兵 ' + fmt(src.troops) + '</p>' +
    '<div class="target-list">' + targets.map(t => {
      const st = STATES[t.owner];
      return '<button class="target-row" data-t="' + t.id + '">' +
        '<span class="crest sm" style="background:' + st.color + '">' + st.name + '</span>' +
        '<span class="tr-main"><b>' + t.name + '</b><small>守军 ' + fmt(t.troops) + ' · 城防 ' + Math.round(t.wall) + ' · 民心 ' + Math.round(t.order) + '</small></span>' +
        '<span class="tr-go">出征 ›</span></button>';
    }).join('') + '</div>' +
    '<button class="btn wide ghost" data-a="closemodal">罢 兵</button>'
  );
  $$('#modalCard [data-t]').forEach(b => b.onclick = () => openAttack(b.dataset.t, sourceId));
}

function openAttack(targetId, sourceId){
  const target = G.cities[targetId];
  if(!target || target.owner === G.player) return;
  let sources = adjacent(G, targetId).map(id => G.cities[id]).filter(c => c.owner === G.player && c.troops > 1200);
  if(!sources.length){ toast('无邻接我城可发兵。'); return; }
  let src = sourceId ? G.cities[sourceId] : sources.sort((a, b) => b.troops - a.troops)[0];
  if(sources.indexOf(src) < 0) src = sources[0];
  if(isAlly(G, G.player, target.owner)){ toast('同盟之国，不可加兵。请先断盟。'); return; }

  UI.attack = { target: targetId, source: src.id, troops: Math.max(1000, Math.round(src.troops * 0.6)), gens: gensIn(G, src.id).slice(0, 3).map(x => x.id) };
  renderAttackModal();
}

function renderAttackModal(){
  const a = UI.attack;
  if(!a) return;
  const target = G.cities[a.target], src = G.cities[a.source];
  const sources = adjacent(G, a.target).map(id => G.cities[id]).filter(c => c.owner === G.player && c.troops > 1200);
  const stT = STATES[target.owner], stS = STATES[src.owner];
  const tgens = gensIn(G, target.id);
  const myGens = gensIn(G, src.id);
  const maxTroops = Math.max(1000, src.troops - 500);
  a.troops = clamp(a.troops, 1000, maxTroops);
  const cap = a.gens.reduce((s, id) => { const x = genById(G, id); return s + (x ? x.lead * 100 : 0); }, 0);

  const html =
    '<div class="attack-head">' +
      '<div><h2 class="modal-title">出 征</h2><p class="modal-sub">' + stS.full + ' → ' + stT.full + ' · ' + target.name + '</p></div>' +
      '<button class="x" data-a="closemodal">✕</button></div>' +
    '<div class="intel">' +
      '<div class="intel-col"><span class="crest sm" style="background:' + stT.color + '">' + stT.name + '</span><b>' + target.name + '</b>' +
        '<small>守军 ' + fmt(target.troops) + '</small><small>城防 ' + Math.round(target.wall) + ' · 民心 ' + Math.round(target.order) + '</small>' +
        '<small>守将 ' + (tgens.length ? tgens.map(x => x.name).join('、') : '无') + '</small></div>' +
      '<div class="intel-vs">VS</div>' +
      '<div class="intel-col"><span class="crest sm" style="background:' + stS.color + '">' + stS.name + '</span><b>' + src.name + '</b>' +
        '<small>可用 ' + fmt(src.troops) + '</small><small>民心 ' + Math.round(src.order) + '</small>' +
        '<small>统兵上限 ' + fmt(cap) + '</small></div>' +
    '</div>' +
    (sources.length > 1 ? '<div class="field"><label>发兵之城</label><div class="src-row">' + sources.map(c =>
      '<button class="chip ' + (c.id === src.id ? 'on' : '') + '" data-src="' + c.id + '">' + c.name + '<small>' + fmt(c.troops) + '</small></button>').join('') + '</div></div>' : '') +
    '<div class="field"><label>发兵之数 <b id="atkNum">' + fmt(a.troops) + '</b></label>' +
      '<input id="atkRange" type="range" min="1000" max="' + maxTroops + '" step="500" value="' + a.troops + '">' +
      '<div class="range-meta"><span>留守 500</span><span id="capWarn" class="' + (a.troops > cap ? 'bad' : '') + '">统兵 ' + fmt(cap) + '</span></div></div>' +
    '<div class="field"><label>遣将（至多三员）</label><div class="gen-select">' +
      myGens.map(x => '<label class="gsel ' + (a.gens.indexOf(x.id) >= 0 ? 'on' : '') + '"><input type="checkbox" data-g="' + x.id + '" ' + (a.gens.indexOf(x.id) >= 0 ? 'checked' : '') + '>' +
        '<span><b>' + x.name + '</b><small>统' + x.lead + ' 武' + x.war + ' 智' + x.int + ' · ' + x.skill + '</small></span></label>').join('') +
    '</div></div>' +
    '<div class="modal-btns"><button class="btn wide ghost" data-a="closemodal">按兵不动</button>' +
      '<button class="btn wide primary" id="goBattle">擂鼓出征</button></div>';

  openModal(html, 'attack-modal');
  const range = $('#atkRange');
  if(range){
    range.oninput = () => {
      a.troops = parseInt(range.value, 10);
      $('#atkNum').textContent = fmt(a.troops);
      const c2 = a.gens.reduce((s, id) => { const x = genById(G, id); return s + (x ? x.lead * 100 : 0); }, 0);
      const w = $('#capWarn');
      w.textContent = '统兵 ' + fmt(c2);
      w.className = a.troops > c2 ? 'bad' : '';
    };
  }
  $$('#modalCard [data-src]').forEach(b => b.onclick = () => { UI.attack.source = b.dataset.src; renderAttackModal(); });
  $$('#modalCard [data-g]').forEach(cb => {
    cb.onchange = () => {
      const id = cb.dataset.g;
      if(cb.checked){
        if(a.gens.length >= 3){ cb.checked = false; toast('至多遣三将。'); return; }
        a.gens.push(id);
      } else {
        a.gens = a.gens.filter(x => x !== id);
      }
      renderAttackModal();
    };
  });
  const go = $('#goBattle');
  if(go) go.onclick = () => {
    if(!a.gens.length){ toast('至少遣一员大将统兵。'); return; }
    const src2 = G.cities[a.source];
    if(a.troops > src2.troops - 500){ toast('城中须留守卒。'); return; }
    const cap2 = a.gens.reduce((s, id) => { const x = genById(G, id); return s + (x ? x.lead * 100 : 0); }, 0);
    if(a.troops > cap2){ toast('兵多将寡，超出统兵之限。'); return; }
    const res = battle(G, a.source, a.target, a.troops, a.gens, {});
    closeModal();
    if(res) showBattleReport(res);
    checkEnd();
    saveGame(); renderAll();
  };
}

function showBattleReport(res){
  const target = G.cities[res.toId];
  const stT = STATES[res.defState];
  const title = res.attackerWon ? '克 ' + res.cityName : '攻 ' + res.cityName + ' 不克';
  const body = res.lines.map((l, i) => '<p class="bline" style="animation-delay:' + (i * 0.07) + 's">' + l + '</p>').join('');
  openModal(
    '<div class="battle-banner ' + (res.attackerWon ? 'win' : 'lose') + '">' +
      '<div class="bb-title">' + title + '</div>' +
      '<div class="bb-sub">折兵 ' + fmt(res.atkLoss) + ' · 歼敌 ' + fmt(res.defLoss) + (res.captured ? ' · 克城' : '') + '</div>' +
    '</div>' +
    '<div class="battle-lines">' + body + '</div>' +
    (res.captives.length ? '<p class="cap-note">俘获：' + res.captives.join('、') + '</p>' : '') +
    '<button class="btn wide primary" data-a="closemodal">收兵回营</button>', 'battle-modal'
  );
}

/* ---------------- 计略 ---------------- */
function openPlotTargets(sourceId){
  const src = G.cities[sourceId];
  if(!src || src.owner !== G.player) return;
  const targets = adjacent(G, sourceId).map(id => G.cities[id]).filter(c => c.owner !== G.player);
  if(!targets.length){ toast('邻邦无事，无用计之地。'); return; }
  openModal(
    '<h2 class="modal-title">遣 间</h2><p class="modal-sub">自 ' + src.name + ' 行计，择一邻国城池</p>' +
    '<div class="target-list">' + targets.map(t => {
      const st = STATES[t.owner];
      return '<button class="target-row" data-pt="' + t.id + '">' +
        '<span class="crest sm" style="background:' + st.color + '">' + st.name + '</span>' +
        '<span class="tr-main"><b>' + t.name + '</b><small>守军 ' + fmt(t.troops) + ' · 民心 ' + Math.round(t.order) + ' · 守将 ' + gensIn(G, t.id).length + ' 员</small></span>' +
        '<span class="tr-go">行计 ›</span></button>';
    }).join('') + '</div>' +
    '<button class="btn wide ghost" data-a="closemodal">罢 计</button>'
  );
  $$('#modalCard [data-pt]').forEach(b => b.onclick = () => {
    UI.attack = { target: b.dataset.pt, source: sourceId };
    openPlotModal();
  });
}
function openPlotTypes(targetId){
  const target = G.cities[targetId];
  const sources = adjacent(G, targetId).map(id => G.cities[id]).filter(c => c.owner === G.player && c.troops > 0);
  if(!sources.length){ toast('无邻接我城可用计。'); return; }
  const src = sources.sort((a, b) => b.gold - a.gold)[0];
  UI.attack = { target: targetId, source: src.id };
  openPlotModal();
}
function openPlotModal(){
  const a = UI.attack;
  const src = G.cities[a.source], target = G.cities[a.target];
  const myInt = (gensIn(G, a.source).sort((x, y) => y.int - x.int)[0] || { int:50 }).int;
  const enInt = (gensIn(G, a.target).sort((x, y) => y.int - x.int)[0] || { int:45 }).int;
  const chance = Math.round(clamp(0.38 + (myInt - enInt) / 180, 0.12, 0.92) * 100);
  const types = [
    ['li', '离 间', '使敌将忠诚大减', 350],
    ['yao', '谣 言', '敌城民心-14', 250],
    ['fen', '焚 粮', '焚敌粮秣三成', 450],
    ['zhao', '招 揽', '诱敌将倒戈来投', 600]
  ];
  openModal(
    '<h2 class="modal-title">计 略</h2>' +
    '<p class="modal-sub">自 ' + src.name + ' 图 ' + target.name + ' · 我方智谋 ' + myInt + ' 对 敌方 ' + enInt + ' · 成算 ' + chance + '%</p>' +
    '<div class="plot-list">' + types.map(t =>
      '<button class="plot-row" data-p="' + t[0] + '" ' + (src.gold < t[3] ? 'disabled' : '') + '>' +
      '<b>' + t[1] + '</b><small>' + t[2] + '</small><span>' + t[3] + ' 金</span></button>').join('') + '</div>' +
    '<button class="btn wide ghost" data-a="closemodal">罢 计</button>'
  );
  $$('#modalCard [data-p]').forEach(b => b.onclick = () => plot(a.source, a.target, b.dataset.p));
}

/* ---------------- 外交动作 ---------------- */
function giftTo(s){
  const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
  if(!c || c.gold < 500){ toast('府库不足 500 金。'); return; }
  c.gold -= 500;
  const dip = multOf(gensIn(G, c.id), 'dip');
  addRel(G, s, Math.round(12 * dip) + 5);
  toast('遣使赠' + STATES[s].name + '金帛，邦交渐睦。');
  log(G, '【外交】遣使聘' + STATES[s].full + '，赠金五百。');
  saveGame(); renderDiplomacy(); renderHUD();
}
function makeAlly(s){
  const rel = relGet(G, G.player, s);
  if(rel < 60){ toast('邦交未睦，不足以结盟。'); return; }
  const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
  if(!c || c.gold < 800){ toast('府库不足 800 金。'); return; }
  c.gold -= 800;
  setAlly(G, G.player, s, true);
  relSet(G, G.player, s, rel + 15);
  toast('与' + STATES[s].full + '歃血为盟。');
  log(G, '【外交】与' + STATES[s].full + '结盟。', 'good');
  saveGame(); renderDiplomacy();
}
function breakAlly(s){
  setAlly(G, G.player, s, false);
  relSet(G, G.player, s, relGet(G, G.player, s) - 30);
  toast('与' + STATES[s].full + '断绝盟好。');
  log(G, '【外交】与' + STATES[s].full + '绝盟。', 'war');
  saveGame(); renderDiplomacy();
}
function tribute(){
  const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
  if(!c || c.gold < 400){ toast('府库不足 400 金。'); return; }
  c.gold -= 400;
  G.prestige += 6;
  addRel(G, 'zhou', 15);
  toast('朝贡周王，天子嘉之。声望+6。');
  log(G, '【尊王】朝贡周室，天子赐胙。', 'good');
  saveGame(); renderDiplomacy(); renderHUD();
}
function callHegemon(){
  if(G.prestige < 40){ toast('声望不足，诸侯不至。'); return; }
  const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
  if(!c || c.gold < 2000){ toast('府库不足 2000 金。'); return; }
  c.gold -= 2000;
  G.prestige -= 40;
  G.hegemon = G.player;
  Object.keys(STATES).forEach(s => {
    if(s === G.player || !stateCities(G, s).length) return;
    relSet(G, G.player, s, relGet(G, G.player, s) + 20);
  });
  ownCities(G).forEach(x => x.order = Math.min(100, x.order + 10));
  G.prestige += 8;
  toast('会盟诸侯，歃血为盟，君为霸主！');
  log(G, '【会盟】' + STATES[G.player].full + '会诸侯于' + c.name + '，遂为霸主。', 'good');
  openModal(
    '<div class="event-seal">霸</div><h2 class="modal-title">会盟诸侯</h2>' +
    '<p class="event-text">筑坛于' + c.name + '，列国使者毕至。歃血为盟，曰：“凡我同盟，毋相侵伐，同心辅周。”众推' + STATES[G.player].ruler + '为盟主。</p>' +
    '<p class="event-text">列国亲善+20，各城民心+10。</p>' +
    '<button class="btn wide primary" data-a="closemodal">受 盟</button>'
  );
  saveGame(); renderAll();
}

/* ---------------- 动作路由 ---------------- */
const ACTIONS = {
  start(){ showSelect(); },
  backtitle(){ showTitle(); },
  choose(id){
    const st = STATES[id];
    if(!st) return;
    G = newGame(id);
    UI = { tab:'map', panel:null, city:null, attack:null };
    $('#screen-select').classList.add('hidden');
    $('#screen-game').classList.remove('hidden');
    $('#overlay').classList.add('hidden');
    $('#overlay').classList.remove('show');
    view.zoom = 1; view.px = 0; view.py = 0;
    resizeMap();
    renderAll();
    closePanel();
    $$('#tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.id === 'map'));
    toast(st.full + ' · ' + st.ruler + ' 开局');
    saveGame();
    setTimeout(showHelp, 500);
  },
  continueGame(){
    if(!loadGame()){ toast('未有存档。'); return; }
    UI = { tab:'map', panel:null, city:null, attack:null };
    $('#screen-title').classList.add('hidden');
    $('#screen-select').classList.add('hidden');
    $('#screen-game').classList.remove('hidden');
    view.zoom = 1; view.px = 0; view.py = 0;
    resizeMap();
    renderAll();
    closePanel();
    toast('续读旧档，' + STATES[G.player].full + '再图中兴。');
    if(G.over) showGameOver(G.win);
  },
  newgame(){
    closeModal();
    $('#overlay').classList.add('hidden');
    $('#overlay').classList.remove('show');
    $('#screen-game').classList.add('hidden');
    showSelect();
  },
  tab(id){
    if(id === 'map'){ closePanel(); return; }
    $$('#tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.id === id));
    if(id === 'internal') renderInternal();
    else if(id === 'generals') renderGenerals();
    else if(id === 'diplomacy') renderDiplomacy();
    else if(id === 'log') renderLog();
  },
  city(id){ openCity(id); },
  closepanel(){ closePanel(); },
  closemodal(){ closeModal(); },
  dev(id, v){ if(['farm','com','wall','order'].indexOf(v) < 0) return; dev(UI.city || id, v); },
  recruit(id, v){ recruit(UI.city || id, parseInt(v, 10)); },
  general(id){ openGeneral(id); },
  sortie(id){ openSortie(id); },
  attackopen(id){ openAttack(id); },
  plotopen(id){ openPlotTargets(id); },
  plottype(id){ openPlotTypes(id); },
  gift(id){ giftTo(id); },
  ally(id){ makeAlly(id); },
  breakally(id){ breakAlly(id); },
  tribute(){ tribute(); },
  hegemon(){ callHegemon(); },
  reward(id){ rewardGeneral(id); },
  move(id){
    const x = genById(G, id);
    if(!x) return;
    const cities = ownCities(G);
    openModal('<h2 class="modal-title">调 动</h2><p class="modal-sub">' + x.name + ' 现驻 ' + (G.cities[x.city] ? G.cities[x.city].name : '—') + '</p>' +
      '<div class="target-list">' + cities.map(c =>
        '<button class="target-row" data-dest="' + c.id + '" ' + (c.id === x.city ? 'disabled' : '') + '>' +
        '<span class="crest sm" style="background:' + STATES[c.owner].color + '">' + STATES[c.owner].name + '</span>' +
        '<span class="tr-main"><b>' + c.name + '</b><small>兵 ' + fmt(c.troops) + ' · 将 ' + gensIn(G, c.id).length + ' 员</small></span>' +
        '<span class="tr-go">' + (c.id === x.city ? '现驻' : '调往 ›') + '</span></button>').join('') + '</div>' +
      '<button class="btn wide ghost" data-a="closemodal">取消</button>');
    $$('#modalCard [data-dest]').forEach(b => b.onclick = () => moveGeneral(id, b.dataset.dest));
  },
  recruitgen(id){
    const x = genById(G, id);
    if(!x) return;
    const cost = Math.round((x.lead + x.war + x.int + x.pol) * 2.0);
    const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
    if(!c || c.gold < cost){ toast('金不足 ' + fmt(cost) + '。'); return; }
    const chance = clamp(0.2 + (100 - x.loyalty) / 130 + (multOf(gensIn(G, c.id), 'recruit') - 1) * 0.4, 0.05, 0.95);
    c.gold -= cost;
    if(Math.random() < chance){
      x.owner = G.player; x.captive = false; x.captiveBy = null; x.city = c.id; x.loyalty = 55;
      toast(x.name + '拜服，愿效犬马之劳！');
      log(G, '【招降】' + x.name + '归降。', 'good');
      closeModal(); saveGame(); renderAll(); renderGenerals();
      openGeneral(x.id);
    } else {
      x.loyalty = Math.min(100, x.loyalty + 10);
      toast(x.name + '宁死不降，反增其志。');
      saveGame(); renderAll(); renderGenerals();
    }
  },
  release(id){
    const x = genById(G, id);
    if(!x) return;
    x.captive = false; x.captiveBy = null;
    const home = stateCities(G, x.owner)[0];
    x.city = home ? home.id : null;
    addRel(G, G.player, x.owner, 8);
    G.prestige += 2;
    toast('释放' + x.name + '，诸侯称义。声望+2。');
    log(G, '【仁德】释' + x.name + '归国。', 'good');
    closeModal(); saveGame(); renderAll(); renderGenerals();
  },
  ransom(id){
    const x = genById(G, id);
    if(!x) return;
    const cost = Math.round((x.lead + x.war + x.int + x.pol) * 4.0);
    const c = stateCities(G, G.player).sort((a, b) => b.gold - a.gold)[0];
    if(!c || c.gold < cost){ toast('金不足 ' + fmt(cost) + '。'); return; }
    c.gold -= cost;
    x.captive = false; x.captiveBy = null; x.owner = G.player; x.city = c.id; x.loyalty = 70;
    toast('以金帛赎回' + x.name + '，复归麾下。');
    log(G, '【赎将】以金赎归' + x.name + '。');
    closeModal(); saveGame(); renderAll(); renderGenerals();
    openGeneral(id);
  },
  help(){ showHelp(); },
  save(){ saveGame(); toast('已存档。'); },
  load(){
    if(loadGame()){ closeModal(); closePanel(); renderAll(); toast('读档完毕。'); }
    else toast('暂无存档。');
  },
  endTurn(){ doEndTurn(); },
  zoomIn(){ zoomCenter(1.25); },
  zoomOut(){ zoomCenter(0.8); },
  recenter(){ view.zoom = 1; view.px = 0; view.py = 0; drawMap(); }
};

$('#modal').addEventListener('click', ev => {
  if(ev.target.id === 'modal') closeModal();
});

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]');
  if(!el) return;
  const a = el.dataset.a;
  const fn = ACTIONS[a];
  if(!fn) return;
  ev.preventDefault();
  fn(el.dataset.id, el.dataset.v, el);
});

/* ---------------- 绘制 ---------------- */
function resizeMap(){
  mapCanvas = $('#map');
  if(!mapCanvas) return;
  const wrap = $('#mapWrap');
  const r = wrap.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  mapW = Math.max(1, r.width); mapH = Math.max(1, r.height);
  mapCanvas.width = Math.round(mapW * dpr);
  mapCanvas.height = Math.round(mapH * dpr);
  mapCanvas.style.width = mapW + 'px';
  mapCanvas.style.height = mapH + 'px';
  mctx = mapCanvas.getContext('2d');
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  baseScale = Math.min(mapW / CW, mapH / CH);
  clampPan();
  drawMap();
}
function toScreen(wx, wy){
  const k = baseScale * view.zoom;
  return [mapW / 2 + (wx - CX) * k + view.px, mapH / 2 + (wy - CY) * k + view.py];
}
function toScreenCity(c){ return toScreen(tx(c.x), ty(c.y)); }
function fromScreen(sx, sy){
  const k = baseScale * view.zoom;
  return [(sx - mapW / 2 - view.px) / k + CX, (sy - mapH / 2 - view.py) / k + CY];
}
function clampPan(){
  const k = baseScale * view.zoom;
  const mx = Math.max(0, (CW * k - mapW) / 2 + 40);
  const my = Math.max(0, (CH * k - mapH) / 2 + 40);
  view.px = clamp(view.px, -mx, mx);
  view.py = clamp(view.py, -my, my);
}
function zoomCenter(f){
  const nz = clamp(view.zoom * f, 1, 2.8);
  if(nz === view.zoom) return;
  zoomAt(mapW / 2, mapH / 2, nz);
  drawMap();
}
function zoomAt(sx, sy, nz){
  nz = clamp(nz, 1, 2.8);
  const kOld = baseScale * view.zoom;
  const wx = (sx - mapW / 2 - view.px) / kOld + CX;
  const wy = (sy - mapH / 2 - view.py) / kOld + CY;
  const kNew = baseScale * nz;
  view.zoom = nz;
  view.px = sx - mapW / 2 - (wx - CX) * kNew;
  view.py = sy - mapH / 2 - (wy - CY) * kNew;
  clampPan();
}

function drawMap(){
  if(!mctx || !G) return;
  mctx.clearRect(0, 0, mapW, mapH);
  const k = baseScale * view.zoom;
  const px = (x, y) => toScreen(tx(x), ty(y));

  // 山川
  mctx.save();
  mctx.strokeStyle = 'rgba(96,132,148,0.45)';
  mctx.lineWidth = Math.max(1.5, 5 * k);
  mctx.lineCap = 'round';
  const rivers = [
    [[70,300],[210,340],[350,395],[480,408],[610,400],[720,350],[820,305]],
    [[110,470],[210,450],[300,442],[390,455]],
    [[370,955],[500,895],[630,845],[750,800],[850,765],[940,742]]
  ];
  rivers.forEach(pts => {
    mctx.beginPath();
    pts.forEach((p, i) => { const s = px(p[0], p[1]); if(i === 0) mctx.moveTo(s[0], s[1]); else mctx.lineTo(s[0], s[1]); });
    mctx.stroke();
  });
  // 山
  mctx.fillStyle = 'rgba(118,104,78,0.30)';
  [[250,255],[300,355],[175,520],[545,215],[865,155]].forEach(m => {
    const s = px(m[0], m[1]);
    const w = 26 * k, h = 20 * k;
    mctx.beginPath(); mctx.moveTo(s[0] - w, s[1]); mctx.lineTo(s[0], s[1] - h); mctx.lineTo(s[0] + w, s[1]); mctx.closePath(); mctx.fill();
    const s2 = px(m[0] + 16, m[1] + 6);
    mctx.beginPath(); mctx.moveTo(s2[0] - w * 0.6, s2[1]); mctx.lineTo(s2[0], s2[1] - h * 0.65); mctx.lineTo(s2[0] + w * 0.6, s2[1]); mctx.closePath(); mctx.fill();
  });
  mctx.restore();

  // 连线
  EDGES.forEach(e => {
    const a = G.cities[e[0]], b = G.cities[e[1]];
    if(!a || !b) return;
    const sa = px(a.x, a.y), sb = px(b.x, b.y);
    const same = a.owner === b.owner;
    const sel = UI.city && (UI.city === a.id || UI.city === b.id);
    mctx.beginPath();
    mctx.moveTo(sa[0], sa[1]);
    mctx.lineTo(sb[0], sb[1]);
    if(same){
      mctx.strokeStyle = hexA(STATES[a.owner].color, sel ? 0.65 : 0.28);
      mctx.lineWidth = sel ? 2.2 : 1.4;
      mctx.setLineDash([]);
    } else {
      mctx.strokeStyle = sel ? 'rgba(60,44,26,0.55)' : 'rgba(60,44,26,0.20)';
      mctx.lineWidth = sel ? 1.8 : 1;
      mctx.setLineDash([4, 4]);
    }
    mctx.stroke();
    mctx.setLineDash([]);
  });

  // 城池
  const cities = Object.values(G.cities);
  cities.forEach(c => {
    const s = px(c.x, c.y);
    const st = STATES[c.owner];
    const isSel = UI.city === c.id;
    const isPlayer = c.owner === G.player;
    const r = (7.5 + c.pop * 0.075) * (0.92 + 0.18 * view.zoom);
    // 光晕
    if(isPlayer){
      mctx.beginPath(); mctx.arc(s[0], s[1], r + 4, 0, Math.PI * 2);
      mctx.fillStyle = hexA(st.color, 0.14); mctx.fill();
    }
    if(isSel){
      mctx.beginPath(); mctx.arc(s[0], s[1], r + 7, 0, Math.PI * 2);
      mctx.strokeStyle = '#b08a3e'; mctx.lineWidth = 2.2; mctx.stroke();
      mctx.beginPath(); mctx.arc(s[0], s[1], r + 11, 0, Math.PI * 2);
      mctx.strokeStyle = 'rgba(176,138,62,0.4)'; mctx.lineWidth = 1; mctx.stroke();
    }
    mctx.beginPath(); mctx.arc(s[0], s[1], r, 0, Math.PI * 2);
    mctx.fillStyle = st.color; mctx.fill();
    mctx.lineWidth = 1.6; mctx.strokeStyle = '#f6ecd5'; mctx.stroke();
    // 都城标记
    if(STATES[c.owner].capital === c.id){
      mctx.beginPath(); mctx.arc(s[0], s[1], r * 0.36, 0, Math.PI * 2);
      mctx.fillStyle = '#f6ecd5'; mctx.fill();
      mctx.beginPath(); mctx.arc(s[0], s[1], r * 0.16, 0, Math.PI * 2);
      mctx.fillStyle = st.color; mctx.fill();
    }
    // 城名
    const lp = labelPos(s[0], s[1], r, c.label || 'up');
    mctx.font = '600 12px "Noto Serif CJK SC","Songti SC",serif';
    mctx.textAlign = lp[2]; mctx.textBaseline = lp[3];
    mctx.lineWidth = 3.2; mctx.strokeStyle = 'rgba(246,236,213,0.94)';
    mctx.strokeText(c.name, lp[0], lp[1]);
    mctx.fillStyle = isSel ? '#8e2419' : '#2b2114';
    mctx.fillText(c.name, lp[0], lp[1]);
    // 兵力（放大时）
    if(view.zoom >= 1.65){
      mctx.font = '500 9px "Noto Serif CJK SC",serif';
      mctx.textAlign = 'center'; mctx.textBaseline = 'top';
      mctx.lineWidth = 2.6; mctx.strokeStyle = 'rgba(246,236,213,0.9)';
      const ty = s[1] + r + (c.label === 'down' ? 14 : 3);
      mctx.strokeText(fmt(c.troops), s[0], ty);
      mctx.fillStyle = 'rgba(43,33,20,0.78)';
      mctx.fillText(fmt(c.troops), s[0], ty);
    }
  });

  // 指北
  mctx.save();
  mctx.translate(mapW - 34, 34);
  mctx.fillStyle = 'rgba(43,33,20,0.5)';
  mctx.font = '600 12px serif'; mctx.textAlign = 'center';
  mctx.fillText('北', 0, -8);
  mctx.beginPath(); mctx.moveTo(0, 0); mctx.lineTo(-5, 10); mctx.lineTo(0, 7); mctx.lineTo(5, 10); mctx.closePath(); mctx.fill();
  mctx.restore();
}
function hexA(hex, a){
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
function labelPos(sx, sy, r, label){
  if(label === 'down') return [sx, sy + r + 13, 'center', 'bottom'];
  if(label === 'left') return [sx - r - 6, sy + 4, 'right', 'middle'];
  if(label === 'right') return [sx + r + 6, sy + 4, 'left', 'middle'];
  return [sx, sy - r - 6, 'center', 'bottom'];
}

/* ---------------- 地图交互 ---------------- */
function initMapEvents(){
  const cv = $('#map');
  cv.addEventListener('pointerdown', e => {
    if(!G) return;
    cv.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: Date.now(), moved: false });
    if(pointers.size === 1){
      dragInfo = { startX: e.clientX, startY: e.clientY, px: view.px, py: view.py, moved: false };
    } else if(pointers.size === 2){
      const pts = Array.from(pointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const rect = cv.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      lastPinch = Date.now();
      pinchInfo = { d: d, zoom: view.zoom, px: view.px, py: view.py, midX: midX, midY: midY,
        wx: (midX - mapW / 2 - view.px) / (baseScale * view.zoom) + CX,
        wy: (midY - mapH / 2 - view.py) / (baseScale * view.zoom) + CY };
      dragInfo = null;
    }
  });
  cv.addEventListener('pointermove', e => {
    if(!pointers.has(e.pointerId)) return;
    const p = pointers.get(e.pointerId);
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if(Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) > 7) p.moved = true;
    p.x = e.clientX; p.y = e.clientY;
    if(pointers.size === 2 && pinchInfo){
      const pts = Array.from(pointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if(pinchInfo.d > 10){
        const nz = clamp(pinchInfo.zoom * d / pinchInfo.d, 1, 2.8);
        const kNew = baseScale * nz;
        view.zoom = nz;
        view.px = pinchInfo.midX - mapW / 2 - (pinchInfo.wx - CX) * kNew;
        view.py = pinchInfo.midY - mapH / 2 - (pinchInfo.wy - CY) * kNew;
        clampPan();
        drawMap();
      }
    } else if(pointers.size === 1 && dragInfo){
      if(p.duration === undefined) p.duration = 0;
      if(p.moved){
        view.px = dragInfo.px + (e.clientX - dragInfo.startX);
        view.py = dragInfo.py + (e.clientY - dragInfo.startY);
        clampPan();
        drawMap();
      }
    }
  });
  const up = e => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if(pointers.size < 2) pinchInfo = null;
    if(pointers.size === 1){
      const rest = Array.from(pointers.values())[0];
      dragInfo = { startX: rest.x, startY: rest.y, px: view.px, py: view.py, moved: true };
    }
    if(pointers.size === 0) dragInfo = null;
    if(p && !p.moved && Date.now() - p.t < 500 && pointers.size === 0 && Date.now() - lastPinch > 300){
      const rect = cv.getBoundingClientRect();
      handleMapTap(e.clientX - rect.left, e.clientY - rect.top);
    }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinchInfo = null; dragInfo = null; });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = cv.getBoundingClientRect();
    zoomAt(e.clientX - rect.left, e.clientY - rect.top, view.zoom * (e.deltaY < 0 ? 1.12 : 0.9));
    drawMap();
  }, { passive:false });
  cv.addEventListener('dblclick', e => {
    const rect = cv.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if(view.zoom > 2.1){ view.zoom = 1; view.px = 0; view.py = 0; }
    else zoomAt(x, y, 2.1);
    drawMap();
  });
}

function handleMapTap(x, y){
  if(!G) return;
  let best = null, bd = 1e9;
  Object.values(G.cities).forEach(c => {
    const s = toScreen(tx(c.x), ty(c.y));
    const d = Math.hypot(s[0] - x, s[1] - y);
    const r = 18 + c.pop * 0.08;
    if(d < r && d < bd){ bd = d; best = c; }
  });
  if(best){
    $$('#tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.id === 'map'));
    openCity(best.id);
  } else {
    closePanel();
  }
}

function openCity(id){
  if(!G || !G.cities[id]) return;
  renderCityPanel(id);
  drawMap();
  const c = G.cities[id];
  const sheets = { city: c };
  UI.panel = 'city';
}

/* ---------------- 主界面渲染 ---------------- */
function yearText(){
  const y = 20 + Math.floor((G.turn - 1) / 12);
  return '周襄王' + y + '年';
}
function bcText(){
  const y = 632 - Math.floor((G.turn - 1) / 12);
  return '前' + y + '年';
}
function renderHUD(){
  if(!G) return;
  const st = STATES[G.player];
  const mine = ownCities(G);
  $('#hudCrest').textContent = st.name;
  $('#hudCrest').style.background = st.color;
  $('#hudTitle').textContent = st.full;
  $('#hudDate').textContent = yearText() + ' ' + MONTHS[(G.turn - 1) % 12] + ' · ' + bcText();
  $('#hudGold').textContent = fmt(mine.reduce((a, c) => a + c.gold, 0));
  $('#hudFood').textContent = fmt(mine.reduce((a, c) => a + c.food, 0));
  $('#hudCities').textContent = mine.length + '/' + Object.keys(G.cities).length;
  $('#hudPrestige').textContent = G.prestige;
}
function renderAll(){
  if(!G) return;
  renderHUD();
  drawMap();
  if(UI.panel === 'city' && UI.city) renderCityPanel(UI.city);
  else if(UI.panel === 'internal') renderInternal();
  else if(UI.panel === 'generals') renderGenerals();
  else if(UI.panel === 'diplomacy') renderDiplomacy();
  else if(UI.panel === 'log') renderLog();
}

/* ---------------- 标题与选择 ---------------- */
function showTitle(){
  $('#screen-game').classList.add('hidden');
  $('#screen-select').classList.add('hidden');
  $('#screen-title').classList.remove('hidden');
  const cont = hasSave();
  $('#screen-title').innerHTML =
    '<div class="title-wrap">' +
      '<div class="title-orn"></div>' +
      '<div class="title-seal">周</div>' +
      '<h1 class="title-main">东周列国志</h1>' +
      '<div class="title-sub">天 下</div>' +
      '<p class="title-poem">周室东迁，王纲解纽<br>五霸迭兴，干戈日寻<br>合久必分，分久必合</p>' +
      '<div class="title-btns">' +
        '<button class="btn big primary" data-a="start">开 局</button>' +
        '<button class="btn big" data-a="continueGame" ' + (cont ? '' : 'disabled') + '>继 续</button>' +
      '</div>' +
      '<p class="title-foot">人物 · 城池 · 典故 悉本《东周列国志》</p>' +
      '<p class="title-ver">诸侯并起 · 天下待一</p>' +
    '</div>';
}
function showSelect(){
  $('#screen-title').classList.add('hidden');
  $('#screen-game').classList.add('hidden');
  $('#screen-select').classList.remove('hidden');
  const order = ['jin','chu','qi','qin','wu','yue','zheng','song','lu','wei','yan','zhou'];
  $('#screen-select').innerHTML =
    '<div class="select-head">' +
      '<button class="btn small ghost" data-a="backtitle">‹ 返回</button>' +
      '<h2>择一国而图霸业</h2>' +
      '<p>周室衰微，天下无主。择列国之一，修内政、联与国、伐不臣，终成一统。</p>' +
    '</div>' +
    '<div class="state-grid">' + order.map(id => {
      const st = STATES[id];
      const cs = CITY_DEFS.filter(c => c.state === id);
      const troops = cs.reduce((a, c) => a + c.troops, 0);
      return '<button class="state-card" data-a="choose" data-id="' + id + '">' +
        '<span class="sc-bar" style="background:' + st.color + '"></span>' +
        '<span class="sc-head"><b>' + st.name + '</b><i class="diff" style="background:' + DIFF_COLOR[st.diff] + '">' + st.diff + '</i></span>' +
        '<span class="sc-meta">都 ' + G_CITY_NAME(st.capital) + ' · ' + cs.length + ' 城 · 兵 ' + fmt(troops) + '</span>' +
        '<span class="sc-desc">' + st.desc + '</span>' +
        '<span class="sc-go">开局 ›</span>' +
      '</button>';
    }).join('') + '</div>' +
    '<p class="select-foot">强邻环伺，弱国亦有可为。人物与地名皆本《东周列国志》。</p>';
}
function G_CITY_NAME(id){
  const c = CITY_DEFS.find(x => x.id === id);
  return c ? c.name : id;
}

/* ---------------- 启动 ---------------- */
function boot(){
  showTitle();
  mapCanvas = $('#map');
  initMapEvents();
  window.addEventListener('resize', () => { resizeMap(); });
  document.addEventListener('visibilitychange', () => { if(!document.hidden && G) saveGame(); });
  // 阻止移动端长按选择/缩放
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
}
document.addEventListener('DOMContentLoaded', boot);
