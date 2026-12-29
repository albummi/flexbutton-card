/* FlexButtonEditor – render. */
installMethods(FlexButtonEditor, {
  render(){if(!this.config)return;this._editorScrollRestore?.abort();this.captureOpenSections();const viewState=this.captureEditorView();this._honeyObserver?.disconnect();this._layoutObserver?.disconnect();this._previewObserver?.disconnect();this._previewObserver=null;this._rasterMarkers=[];this.layoutPreview=null;this.preview=null;this.shadowRoot.replaceChildren();const st=node('style');st.textContent=css+EDITOR_CSS;const root=node('div','editor fb-panel');this.shadowRoot.append(st,root);root.addEventListener('pointerdown',e=>{this._lastEditorAnchor=e.composedPath().find(n=>n instanceof Element&&n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector'))||null;},{capture:true});const header=node('div','fb-editor-heading'),title=node('strong');title.textContent='FlexButton';header.append(title);const hist=node('div','fb-history');header.append(hist);root.append(header);for(const [key,undo,stack,mdi] of [['undo',true,this.undoStack,'mdi:undo'],['redo',false,this.redoStack,'mdi:redo']]){const btn=this.action(hist,key,()=>this.history(undo),!stack.length);btn.setAttribute('aria-label',this.t(key));btn.title=this.t(key);const icon=node('ha-icon');icon.setAttribute('icon',mdi);btn.replaceChildren(icon);}
    const b=this.selected(),list=this.config.buttons,inner=this.scope==='inner';if(inner)this.editorTab='elements';const innerKey=inner?(this.editingTemplate?'template:':'button:')+(b?.id||''):null;if(innerKey!==this._innerOpenKey){if(inner){if(!this._innerOpenKey)this._outerOpened=new Set(this._opened);this._opened=new Set(['preview']);}else if(this._outerOpened){this._opened=this._outerOpened;this._outerOpened=null;}this._innerOpenKey=innerKey;}
    this.renderNavigation(root,b,list,inner);
    if(!inner){
      const outerG=outerGrid(this.config.grid);
      this.renderOuterLayout(root,null,list,b,outerG);
      this.renderCardSettings(root);
      this.templatePanel(root,b);this.transferPanel(root,b);
      const order=['overall_layout','visual_editor','buttons','card_settings','global_alarms','templates','transfer'];
      for(const key of order){const section=root.querySelector(':scope > details[data-section="'+key+'"]');if(section)root.append(section);}
    }else if(b){
      this.renderSelectedButton(root,b,null,null);
      if(this.editingTemplate||b.template_id)this.templatePanel(root,b);
      if(this.editingTemplate)this.transferPanel(root,b);
      const order=['preview','general','light_settings','elements','design','actions','rules','alarms','button_advanced','templates','transfer'];
      for(const key of order){const section=root.querySelector(':scope > details[data-section="'+key+'"]');if(section)root.append(section);}
    }
    const support=node('div','fb-support');const heart=node('ha-icon');heart.setAttribute('icon','mdi:heart-outline');support.append(heart);
    const copy=node('div','fb-support-copy'),heading=node('strong'),description=node('small');heading.textContent=this.t('support_heading');description.textContent=this.t('support_description');copy.append(heading,description);support.append(copy);
    const links=node('div','fb-support-links');for(const [key,url,mdi] of [['donate','https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4','mdi:coffee-outline'],['support_github','https://github.com/albummi/flexbutton-card','mdi:github']]){const a=node('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const i=node('ha-icon');i.setAttribute('icon',mdi);a.append(i,document.createTextNode(this.t(key)));links.append(a);}support.append(links);root.append(support);
    this._renderedViewContext=this.viewContext();this.restoreEditorView(viewState,root);
  }
});
