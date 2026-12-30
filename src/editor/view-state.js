/* Preserve editor position across rebuilds, including HA dialog scroll roots. */
installMethods(FlexButtonEditor, {
  viewContext(){
    return this.scope==='outer'?'outer':(this.editingTemplate?'template:':'button:')+(this.editingTemplate||this.selectedButton||'');
  },
  viewParent(n){return n.assignedSlot||n.parentElement||n.getRootNode()?.host||null;},
  viewNodeKey(n,root){
    const path=[];
    const token=e=>[e.localName,e.dataset?.editorKey||'',e.dataset?.section||'',e.dataset?.elementGroup||'',e.dataset?.sortId||'',e.dataset?.innerGridSettings||'',e.dataset?.buttonId||'',e.dataset?.elementId||''].join('|');
    while(n&&n!==root){
      const p=n.parentElement;if(!p)return null;
      const key=token(n),siblings=[...p.children].filter(e=>token(e)===key);
      path.unshift([key,siblings.indexOf(n)]);n=p;
    }
    return n===root?JSON.stringify(path):null;
  },
  withEditorAnchor(element,fn){
    const previous=this._editorAnchor;this._editorAnchor=element;
    try{return fn();}finally{this._editorAnchor=previous;}
  },
  captureOpenSections(){
    for(const d of this.shadowRoot.querySelectorAll('.fb-panel details[data-section]:not([hidden])')){
      if(d.closest('[hidden]'))continue;
      if(d.open)this._opened.add(d.dataset.section);else this._opened.delete(d.dataset.section);
    }
  },
  captureEditorView(){
    const root=this.shadowRoot.querySelector('.fb-panel');
    if(!root||!this.isConnected||this._renderedViewContext!==this.viewContext())return null;
    const doc=this.ownerDocument,win=doc.defaultView;if(!win)return null;
    const candidate=this._editorAnchor||this.shadowRoot.activeElement||this._lastEditorAnchor;
    const anchor=candidate&&root.contains(candidate)?candidate:null;
    const anchorKey=anchor?this.viewNodeKey(anchor,root):null;
    const scrolls=[],seen=new Set();
    const add=n=>{
      if(!n||seen.has(n))return;seen.add(n);
      const style=win.getComputedStyle(n),isDocument=n===doc.scrollingElement;
      if(isDocument||n.scrollTop||n.scrollLeft||/auto|scroll|overlay/.test(style.overflowY+' '+style.overflowX)){
        const bounds=isDocument?{top:0,bottom:win.innerHeight}:n.getBoundingClientRect();
        scrolls.push({node:n,top:n.scrollTop,left:n.scrollLeft,isDocument,
          internal:root.contains(n)?this.viewNodeKey(n,root):null,
          viewportTop:bounds.top+(isDocument?0:n.clientTop),viewportBottom:bounds.bottom});
      }
    };
    for(let n=anchor?this.viewParent(anchor):this;n;n=this.viewParent(n))add(n);
    add(doc.scrollingElement);
    const rect=anchor?.getBoundingClientRect();
    const visible=rect&&rect.height>0&&rect.bottom>0&&rect.top<win.innerHeight&&
      scrolls.every(s=>rect.bottom>s.viewportTop&&rect.top<s.viewportBottom);
    const anchorScroll=visible?scrolls.find(s=>s.node.scrollHeight>s.node.clientHeight+1||s.isDocument):null;
    const nested=new Map();
    for(const d of root.querySelectorAll('details')){
      if(d.dataset.section==='element_settings'||d.closest('[hidden]'))continue;
      const key=this.viewNodeKey(d,root);if(key)nested.set(key,d.open);
    }
    return {win,context:this.viewContext(),scrolls,anchorKey,anchorScroll,
      anchorOffset:anchorScroll?rect.top-anchorScroll.viewportTop:null,nested};
  },
  restoreEditorView(state,root){
    if(!state||state.context!==this.viewContext())return;
    const {win}=state;
    const byKey=new Map();
    for(const n of root.querySelectorAll('*')){
      if(n.localName!=='details'&&!n.matches('input,select,textarea,button,[data-element-id],[data-button-id],ha-entity-picker,ha-area-picker,ha-icon-picker,ha-selector')&&!state.scrolls.some(s=>s.internal))continue;
      const key=this.viewNodeKey(n,root);if(key)byKey.set(key,n);
    }
    for(const [key,open] of state.nested){const d=byKey.get(key);if(d?.localName==='details')d.open=open;}
    const anchor=state.anchorKey?byKey.get(state.anchorKey):null;
    const resolved=s=>s.internal?byKey.get(s.internal):s.node;
    const setScroll=(n,top,left)=>{
      if(!n?.isConnected)return;
      if(Math.abs(n.scrollTop-top)<.5&&Math.abs(n.scrollLeft-left)<.5)return;
      try{n.scrollTo({top,left,behavior:'instant'});}catch(_){n.scrollTop=top;n.scrollLeft=left;}
    };
    const restore=()=>{
      for(const s of [...state.scrolls].reverse())setScroll(resolved(s),s.top,s.left);
      const s=state.anchorScroll,n=s&&resolved(s);
      if(anchor?.isConnected&&anchor.getClientRects().length&&n?.isConnected){
        const top=s.isDocument?0:n.getBoundingClientRect().top+n.clientTop;
        const delta=anchor.getBoundingClientRect().top-top-state.anchorOffset;
        if(Math.abs(delta)>1)setScroll(n,n.scrollTop+delta,n.scrollLeft);
      }
    };
    restore();
    // Allow one layout-settling correction, but not after new user input.
    const controller=new AbortController();this._editorScrollRestore=controller;
    for(const event of ['pointerdown','touchstart','wheel','keydown'])win.addEventListener(event,()=>controller.abort(),{capture:true,passive:true,signal:controller.signal});
    let frames=0;
    const finish=()=>{controller.abort();if(this._editorScrollRestore===controller)this._editorScrollRestore=null;};
    const settle=()=>{if(controller.signal.aborted||!this.isConnected||!root.isConnected||this._renderedViewContext!==state.context){finish();return;}restore();if(++frames<2)win.requestAnimationFrame(settle);else finish();};
    win.requestAnimationFrame(settle);
  }
});
