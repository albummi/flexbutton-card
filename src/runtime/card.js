class FlexButtonCard extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.views=[];this.watch=[];this._width=0;this._viewportWidth=window.innerWidth;this._viewportResize=()=>{if(this._sourceConfig?.responsive_profiles?.length){this.refreshAdvanced();}const width=window.innerWidth,old=this._viewportWidth;this._viewportWidth=width;if(this.views.some(v=>v.iv.some(({e})=>viewportVisible(e,width)!==viewportVisible(e,old))))this.update();};this._ro=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width||0;if(width&&width!==this._width){this._width=width;requestAnimationFrame(()=>{if(this.isConnected&&this._width===width)this.reflow();});}}):null;}
  connectedCallback(){this._viewportWidth=window.innerWidth;this._ro?.observe(this);this.syncClock();window.addEventListener('resize',this._viewportResize);}
  disconnectedCallback(){window.removeEventListener('resize',this._viewportResize);this._ro?.disconnect();clearInterval(this._clockTimer);this._clockTimer=null;if(this.dialog?.open)this.dialog.close();}
  setConfig(config){if(!Array.isArray(config.buttons)||!config.buttons.length)throw Error('buttons: at least one required');this._sourceConfig=normalizeEditorConfig(config);this.config=advancedConfig(this._sourceConfig,this._hass,window.innerWidth,window.innerHeight);this._advancedSignature=JSON.stringify(this.config);this._usesClock=clockDependent(this.config);this.syncClock();this.build();if(this._hass)this.update();}
  refreshAdvanced(){const c=this._sourceConfig;if(!c||!(c.responsive_profiles?.length||c.dynamic_buttons?.length||c.buttons.some(b=>b.state_layouts?.length||b.dynamic_elements?.length)))return false;const next=advancedConfig(c,this._hass,window.innerWidth,window.innerHeight),signature=JSON.stringify(next);if(signature===this._advancedSignature)return false;this._advancedSignature=signature;this.config=next;this._usesClock=clockDependent(next);this.syncClock();this.build();if(this._hass)this.update();return true;}
  syncClock(){clearInterval(this._clockTimer);this._clockTimer=null;if(this.isConnected&&this._usesClock)this._clockTimer=setInterval(()=>{if(this.isConnected)this.update();},15000);}
  set hass(h){const old=this._hass;this._hass=h;if(this.refreshAdvanced())return;if(!old||old.entities!==h.entities||old.devices!==h.devices||old.areas!==h.areas||old.language!==h.language||old.locale?.language!==h.locale?.language||old.locale?.number_format!==h.locale?.number_format||this.watch.some(id=>old.states[id]!==h.states[id]))this.update();else this.updateDialog();}
  get hass(){return this._hass;}
  t(k){return tr(this._hass,k);}
  ids(b,e){return entitiesFor(this._hass,b,e);}
  static getStubConfig(){return {gap:2,button_size:{},grid:{cols:4,rows:2},buttons:[{id:'room',name:'Room',icon:'mdi:sofa',position:{x:1,y:1,w:2,h:2},elements:[]}]};}
  static getConfigElement(){return document.createElement('flexbutton-card-editor');}
  getGridOptions(){return {columns:12,rows:'auto',min_columns:3};}
  getLayoutOptions(){return {grid_columns:4,grid_rows:'auto'};}
  getCardSize(){return 3;}
}
