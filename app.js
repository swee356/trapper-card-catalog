const cards = globalThis.trapperCards;
const cardsById = new Map(cards.map(card=>[card.id, card]));
const tooltips = globalThis.trapperTooltips;
const keywordDescriptions = {
  zh:{Sly:'从手牌中被弃掉时，自动免费打出这张牌。', Exhaust:'打出后，在本场战斗中移除这张牌。', Retain:'回合结束时，这张牌不会被弃掉。', Innate:'每场战斗开始时，这张牌都会出现在你的起始手牌中。', Ethereal:'回合结束时，如果这张牌仍在手牌中，将其消耗。'},
  ja:{Sly:'手札から捨てられたとき、自動的に使用される。', Exhaust:'使用すると、その戦闘中はデッキから取り除かれる。', Retain:'ターン終了時に手札から捨てられない。', Innate:'戦闘開始時の手札に入る。', Ethereal:'ターン終了時に手札にあると廃棄される。'},
  en:{Sly:'When discarded from your hand, play this card automatically.', Exhaust:'When played, remove this card for the rest of combat.', Retain:'This card stays in your hand at the end of your turn.', Innate:'This card starts combat in your opening hand.', Ethereal:'If this card is in your hand at the end of your turn, Exhaust it.'}
};
const order = ['Basic','Common','Uncommon','Rare','Multiplayer','Ancient','Token'];
const locales = {
  zh:{title:'卡牌图鉴', page:'陷阱师卡牌图鉴', subtitle:'按稀有度浏览陷阱师的所有卡牌。', upgrade:'显示升级后的卡牌', back:'返回顶部', lang:'显示语言', nav:'稀有度', energy:'费用', Basic:'初始', Common:'普通', Uncommon:'罕见', Rare:'稀有', Multiplayer:'多人模式专属', Ancient:'先古', Token:'衍生牌', Sly:'奇巧', Attack:'攻击', Skill:'技能', Power:'能力', Exhaust:'消耗', Retain:'保留', Innate:'固有', Ethereal:'虚无', details:'效果详情', count:n=>n+'张'},
  ja:{details:'効果の詳細', title:'カード図鑑', page:'トラッパー カード図鑑', subtitle:'トラッパーの全カードをレアリティ別に探す。', upgrade:'強化後を表示', back:'ページ上部へ', lang:'表示言語', nav:'レアリティ', energy:'コスト', count:n=>n+'枚',
    Basic:'スターター', Common:'コモン', Uncommon:'アンコモン', Rare:'レア', Multiplayer:'マルチ専用', Ancient:'エンシェント', Token:'生成カード',
    Sly:'スライ', Attack:'アタック', Skill:'スキル', Power:'パワー', Exhaust:'廃棄', Retain:'保留', Innate:'天賦', Ethereal:'エセリアル'},
  en:{details:'Effect details', title:'Card Catalog', page:'Trapper Card Catalog', subtitle:'Browse every Trapper card by rarity.', upgrade:'Show upgraded cards', back:'Back to top', lang:'Language', nav:'Rarity', energy:'Cost', count:n=>n+(n===1?' card':' cards'),
    Basic:'Starter', Common:'Common', Uncommon:'Uncommon', Rare:'Rare', Multiplayer:'Multiplayer only', Ancient:'Ancient', Token:'Generated cards',
    Sly:'Sly', Attack:'Attack', Skill:'Skill', Power:'Power', Exhaust:'Exhaust', Retain:'Retain', Innate:'Innate', Ethereal:'Ethereal'}
};
const byId = id=>document.getElementById(id);
let language = 'ja';
try {
  const saved = localStorage.getItem('trapper-language');
  if (Object.hasOwn(locales,saved)) language=saved;
} catch {}
const escape = text=>text.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const format = text=>escape(text).replace(/\[(gold|green|b)\]([\s\S]*?)\[\/\1\]/g,(_,tag,content)=>tag==='b' ? '<strong>'+content+'</strong>' : '<span class="'+tag+'">'+content+'</span>');
const catalog = byId('catalog');
let activeCard, pinned, closeTimer;

function renderTips(card, showUpgrade, keywords, ui) {
  const entries=(tooltips.related[card.id] ?? []).map(tip=>{
    if (typeof tip==='string') return tooltips.details[language][tip];
    const related=cardsById.get(tip.card);
    const copy=related.strings[language];
    const upgraded=tip.followUpgrade && showUpgrade && related.canUpgrade;
    return {
      title:copy.title+(upgraded?'+':''),
      description:upgraded?copy.upgraded:copy.normal,
      image:related.image
    };
  });
  for (const keyword of keywords) {
    const description=keywordDescriptions[language][keyword];
    if (description) entries.push({title:ui[keyword], description});
  }
  if (!entries.length) return '';
  const label=ui.details;
  return `<button type="button" class="tip-toggle" aria-controls="tips-${card.id}" aria-expanded="false">${label}</button>
    <aside class="card-tips" id="tips-${card.id}" aria-label="${label}" tabindex="0" hidden>
    ${entries.map(({title,description,image})=>`<div class="tip-entry">
      ${image?`<img loading="lazy" alt="" src="art/${image}">`:''}
      <div><h4>${escape(title)}</h4><p>${format(description)}</p></div>
    </div>`).join('')}</aside>`;
}

function closeTips() {
  clearTimeout(closeTimer);
  if (!activeCard) return;
  activeCard.querySelector('.card-tips').hidden=true;
  activeCard.querySelector('.tip-toggle').setAttribute('aria-expanded','false');
  activeCard=null;
  pinned=false;
}

function positionTips() {
  if (!activeCard) return;
  const tip=activeCard.querySelector('.card-tips');
  const card=activeCard.getBoundingClientRect();
  const margin=8;
  const width=document.documentElement.clientWidth;
  const height=window.innerHeight;
  if (card.bottom<0 || card.top>height) {
    closeTips();
    return;
  }
  const fitsRight=card.right+tip.offsetWidth+margin<=width;
  const fitsLeft=card.left-tip.offsetWidth>=margin;
  tip.style.left=(fitsRight?card.right:fitsLeft?card.left-tip.offsetWidth:(width-tip.offsetWidth)/2)+'px';
  const top=fitsRight||fitsLeft?card.top:card.bottom;
  tip.style.top=Math.max(margin,Math.min(top,height-tip.offsetHeight-margin))+'px';
}

function openTips(card, pin=false) {
  clearTimeout(closeTimer);
  if (activeCard===card) {
    pinned ||= pin;
    return;
  }
  closeTips();
  activeCard=card;
  pinned=pin;
  card.querySelector('.card-tips').hidden=false;
  card.querySelector('.tip-toggle').setAttribute('aria-expanded','true');
  positionTips();
}

catalog.addEventListener('pointerover',event=>{
  if (event.pointerType==='touch' || pinned) return;
  const card=event.target.closest('.card');
  if (card?.querySelector('.card-tips')) openTips(card);
});
catalog.addEventListener('pointerout',event=>{
  if (!pinned && activeCard?.contains(event.target) && !activeCard.contains(event.relatedTarget)) {
    closeTimer=setTimeout(closeTips, 160);
  }
});
document.addEventListener('click',event=>{
  const button=event.target.closest('.tip-toggle');
  if (button) {
    const card=button.closest('.card');
    if (pinned && activeCard===card) closeTips();
    else openTips(card,true);
  } else if (!activeCard?.contains(event.target)) {
    closeTips();
  }
});
document.addEventListener('keydown',event=>{
  if (event.key!=='Escape' || !activeCard) return;
  const trigger=activeCard.querySelector('.tip-toggle');
  const returnFocus=activeCard.querySelector('.card-tips').contains(document.activeElement);
  closeTips();
  if (returnFocus) trigger.focus();
});
window.addEventListener('scroll',positionTips,{passive:true});
window.addEventListener('resize',positionTips);

function render() {
  closeTips();
  const ui=locales[language], upgraded=byId('upgrade').checked;
  const label=(id,value)=>byId(id).textContent=value;
  document.documentElement.lang=language==='zh'?'zh-Hans':language;
  document.title=ui.page;
  label('title',ui.title); label('subtitle',ui.subtitle); label('upgrade-label',ui.upgrade); label('back',ui.back);
  byId('categories').setAttribute('aria-label',ui.nav);
  byId('languages').setAttribute('aria-label',ui.lang);
  document.querySelectorAll('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===language)));
  byId('categories').innerHTML=order.map(rarity=>'<a href="#'+rarity.toLowerCase()+'">'+ui[rarity]+'</a>').join('');
  catalog.innerHTML=order.map(rarity=>{
    const entries=cards.filter(card=>rarity==='Multiplayer' ? card.multiplayerOnly : !card.multiplayerOnly && card.rarity===rarity);
    return `<section id="${rarity.toLowerCase()}" data-rarity="${rarity}" class="category" aria-labelledby="heading-${rarity}">
      <h2 id="heading-${rarity}">${ui[rarity]} <span>${ui.count(entries.length)}</span></h2>
      <div class="grid">${entries.map(card=>{
        const copy=card.strings[language];
        const showUpgrade=upgraded && card.canUpgrade;
        const cost=showUpgrade?card.upgradedCost:card.cost;
        const keywords=showUpgrade?card.upgradedKeywords:card.keywords;
        return `<article class="card">
          <div class="portrait ${rarity==='Ancient'?'ancient':''} ${card.id==='BIG_RED_BUTTON'?'zoom':''}">
            <img loading="lazy" decoding="async" alt="" src="art/${card.image}?v=1.0.3">
            <span class="cost" aria-label="${ui.energy} ${cost}">${cost}</span>
          </div>
          <div class="card-body">
            <p class="card-type">${ui[card.type]}${card.multiplayerOnly ? ' · '+ui[card.rarity] : ''}</p><h3>${escape(copy.title)}${showUpgrade?'+':''}</h3>
            <p class="effect">${format(showUpgrade?copy.upgraded:copy.normal)}</p>
            ${keywords.length?`<p class="keywords">${keywords.map(key=>'<span class="keyword">'+(ui[key]??key)+'</span>').join('')}</p>`:''}
            ${renderTips(card, showUpgrade, keywords, ui)}
          </div></article>`;
      }).join('')}</div></section>`;
  }).join('');
}
byId('languages').addEventListener('click',event=>{
  const selected=event.target.closest('[data-lang]')?.dataset.lang;
  if (!Object.hasOwn(locales,selected) || selected===language) return;
  language=selected;
  try { localStorage.setItem('trapper-language', language); } catch {}
  render();
});
byId('upgrade').addEventListener('change',render);
render();

const controls = document.querySelector('.controls-shell');
if (controls && typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--catalog-controls-height', controls.offsetHeight + 'px');
  }).observe(controls);
}
