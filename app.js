const cards = globalThis.trapperCards;
const order = ['Basic','Common','Uncommon','Rare','Ancient','Token'];
const locales = {
  ja:{title:'カード図鑑', page:'トラッパー カード図鑑', subtitle:'トラッパーの全カードをレアリティ別に探す。', upgrade:'強化後を表示', back:'ページ上部へ', lang:'表示言語', nav:'レアリティ', energy:'コスト', count:n=>n+'枚',
    Basic:'スターター', Common:'コモン', Uncommon:'アンコモン', Rare:'レア', Ancient:'エンシェント', Token:'生成カード',
    Attack:'アタック', Skill:'スキル', Power:'パワー', Exhaust:'廃棄', Retain:'保留', Innate:'天賦', Ethereal:'エセリアル'},
  en:{title:'Card Catalog', page:'Trapper Card Catalog', subtitle:'Browse every Trapper card by rarity.', upgrade:'Show upgraded cards', back:'Back to top', lang:'Language', nav:'Rarity', energy:'Cost', count:n=>n+(n===1?' card':' cards'),
    Basic:'Starter', Common:'Common', Uncommon:'Uncommon', Rare:'Rare', Ancient:'Ancient', Token:'Generated cards',
    Attack:'Attack', Skill:'Skill', Power:'Power', Exhaust:'Exhaust', Retain:'Retain', Innate:'Innate', Ethereal:'Ethereal'}
};
const byId = id=>document.getElementById(id);
let language = 'ja';
try { if (localStorage.getItem('trapper-language') === 'en') language = 'en'; } catch {}
const escape = text=>text.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const format = text=>escape(text).replace(/\[(gold|green|b)\]([\s\S]*?)\[\/\1\]/g,(_,tag,content)=>tag==='b' ? '<strong>'+content+'</strong>' : '<span class="'+tag+'">'+content+'</span>');
function render() {
  const ui=locales[language], upgraded=byId('upgrade').checked;
  const label=(id,value)=>byId(id).textContent=value;
  document.documentElement.lang=language;
  document.title=ui.page;
  label('title',ui.title); label('subtitle',ui.subtitle); label('upgrade-label',ui.upgrade); label('back',ui.back);
  byId('categories').setAttribute('aria-label',ui.nav);
  byId('languages').setAttribute('aria-label',ui.lang);
  document.querySelectorAll('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===language)));
  byId('categories').innerHTML=order.map(rarity=>'<a href="#'+rarity.toLowerCase()+'">'+ui[rarity]+'</a>').join('');
  byId('catalog').innerHTML=order.map(rarity=>{
    const entries=cards.filter(card=>card.rarity===rarity);
    return `<section id="${rarity.toLowerCase()}" data-rarity="${rarity}" class="category" aria-labelledby="heading-${rarity}">
      <h2 id="heading-${rarity}">${ui[rarity]} <span>${ui.count(entries.length)}</span></h2>
      <div class="grid">${entries.map(card=>{
        const copy=card.strings[language];
        const showUpgrade=upgraded && card.canUpgrade;
        const cost=showUpgrade?card.upgradedCost:card.cost;
        const keywords=showUpgrade?card.upgradedKeywords:card.keywords;
        return `<article class="card">
          <div class="portrait ${rarity==='Ancient'?'ancient':''} ${card.id==='BIG_RED_BUTTON'?'zoom':''}">
            <img loading="lazy" decoding="async" alt="" src="art/${card.image}?v=0.2.0">
            <span class="cost" aria-label="${ui.energy} ${cost}">${cost}</span>
          </div>
          <div class="card-body">
            <p class="card-type">${ui[card.type]}</p><h3>${escape(copy.title)}${showUpgrade?'+':''}</h3>
            <p class="effect">${format(showUpgrade?copy.upgraded:copy.normal)}</p>
            ${keywords.length?`<p class="keywords">${keywords.map(key=>'<span class="keyword">'+(ui[key]??key)+'</span>').join('')}</p>`:''}
          </div></article>`;
      }).join('')}</div></section>`;
  }).join('');
}
byId('languages').addEventListener('click',event=>{
  const selected=event.target.closest('[data-lang]')?.dataset.lang;
  if (!locales[selected] || selected===language) return;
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
