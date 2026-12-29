// Detect a second, different resource build without replacing registered elements.
const buildId='/*__BUILD_ID__*/';
const registered=customElements.get('flexbutton-card');
if(registered&&registered.flexbuttonBuild!==buildId&&!document.querySelector('[data-flexbutton-reload]')){
  const lang=(document.documentElement.lang||navigator.language||'en').split('-')[0];
  const words=I18N[lang]||I18N.en;
  const notice=document.createElement('div');notice.dataset.flexbuttonReload='true';notice.setAttribute('role','status');notice.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;z-index:2147483647;padding:12px;border-radius:12px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);box-shadow:0 2px 12px #0004;display:flex;gap:12px;align-items:center;font:14px system-ui';notice.append(document.createTextNode(words.reload_notice));const reload=document.createElement('button');reload.textContent=words.reload_now;reload.onclick=()=>location.reload();notice.append(reload);document.body.append(notice);
}
FlexButtonCard.flexbuttonBuild=buildId;
if(!customElements.get('flexbutton-card'))customElements.define('flexbutton-card',FlexButtonCard);
if(!customElements.get('flexbutton-card-editor'))customElements.define('flexbutton-card-editor',FlexButtonEditor);
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==='flexbutton-card'))window.customCards.push({type:'flexbutton-card',name:'FlexButton',description:'Configurable button grid – development prototype',preview:true});
