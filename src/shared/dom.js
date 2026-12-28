const I18N = /*__I18N__*/ {};
const tr=(h,k)=>I18N[(h?.language||'en').slice(0,2)]?.[k]||I18N.en[k]||k;
const node=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
