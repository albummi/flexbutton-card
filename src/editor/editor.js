class FlexButtonEditor extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.selectedButton=null;this.selectedElement=null;this.scope='outer';this.editorTab='elements';this.editingTemplate=null;this.undoStack=[];this.redoStack=[];this._opened=new Set(['overall_layout','visual_editor','preview']);this.previewGrid=true;}
  setConfig(c){if(this.config&&JSON.stringify(normalizeEditorConfig(c))===JSON.stringify(this.config))return;this.config=normalizeEditorConfig(c);this._layoutDraft=null;this._layoutDirty=false;this.undoStack=[];this.redoStack=[];this.render();}
  set hass(h){const old=this._hass?.language;this._hass=h;if(old!==h?.language)this.render();else{if(this.preview)this.preview.hass=h;if(this.layoutPreview)this.layoutPreview.hass=h;}this.refreshRasterVisibility();}
  t(key){return tr(this._hass,key);}
  emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:structuredClone(this.config)},bubbles:true,composed:true}));}
  change(fn){if(this._layoutDirty&&!window.confirm(this.t('layout_discard_confirm')))return;this.captureOpenSections();const before=structuredClone(this.config);this.undoStack.push(before);if(this.undoStack.length>50)this.undoStack.shift();this.redoStack=[];fn();const dirty=this._layoutDirty;this._layoutDraft=null;this._layoutDirty=false;if(dirty||!this.refreshEditorChange(before))this.render();this.emit();}
  history(undo){const from=undo?this.undoStack:this.redoStack,to=undo?this.redoStack:this.undoStack;if(!from.length)return;to.push(structuredClone(this.config));this.config=from.pop();this._layoutDraft=null;this._layoutDirty=false;this.render();this.emit();}
  selected(){if(this.editingTemplate){const template=(this.config.templates||[]).find(t=>t.id===this.editingTemplate);if(template)return template;this.editingTemplate=null;}const a=this.config.buttons;let b=a.find(b=>b.id===this.selectedButton);if(!b){b=a[0];this.selectedButton=b?.id||null;}return b;}
}
