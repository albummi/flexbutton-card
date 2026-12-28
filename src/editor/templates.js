/* FlexButtonEditor – templates. */
installMethods(FlexButtonEditor, {
  transferPanel(root,b){const d=this.section(root,'transfer');const text=node('textarea');text.setAttribute('aria-label',this.t('transfer'));d.append(text);const status=node('div');status.setAttribute('role','status');d.append(status);const show=fn=>{try{fn();}catch(e){status.textContent=this.t(['import_unresolved_template','grid_full'].includes(e.message)?e.message:'invalid_import');}};
    this.action(d,'export_button',()=>{const v=structuredClone(resolveButton(b,this.config.templates));delete v.template_id;text.value=exportObject('button',v);},!b||!!this.editingTemplate);
    const addImported=v=>{const placement=placeImportedButton(this.config,v);if(!placement)throw Error('grid_full');this.change(()=>{this.config.buttons.push(placement.item);this.config.grid={...this.config.grid,...placement.grid};this.editingTemplate=null;this.selectedButton=placement.item.id;this.selectedElement=null;this.scope='outer';this._opened.add('layout');});};
    this.action(d,'import_button',()=>show(()=>addImported(importObject(text.value,'button'))),this.config.buttons.length>=20||!!this.editingTemplate);
    this.action(d,'import_roompilot',()=>show(()=>{const v=migrateRoomPilot(JSON.parse(text.value));if(v.elements.length>50)throw Error('invalid_import');addImported(v);}),this.config.buttons.length>=20||!!this.editingTemplate);
    if(b?.migration){const msg=node('p','fb-error');msg.textContent=this.t('migration_review')+': '+b.migration.unmapped.join(', ');d.append(msg);}
    this.action(d,'export_template',()=>{text.value=exportObject('template',portableTemplate(b,this.config.templates));},!this.editingTemplate);
    this.action(d,'import_template',()=>show(()=>{const v=portableTemplate(importObject(text.value,'template'));this.change(()=>{const all=this.config.templates||[];v.id=stableId(all,'template');this.config.templates=[...all,v];this.editingTemplate=v.id;this.scope='inner';this.editorTab='elements';this.selectedElement=null;this._opened.add('transfer');this._opened.add('general');});}));
  },
  templatePanel(root,b){const d=this.section(root,'templates');const all=this.config.templates||[];
    this.action(d,'save_template',()=>this.change(()=>{const t=portableTemplate(b,all);t.id=stableId(all,'template');this.config.templates=[...all,t];}),!b||!!this.editingTemplate);
    if(this.editingTemplate)this.action(d,'back_button',()=>{this.editingTemplate=null;this.scope='outer';this.selectedElement=null;this.render();});
    for(const t of all){const row=node('div','fb-row');d.append(row);const text=node('span');text.textContent=(t.name||t.id)+' ('+this.config.buttons.filter(x=>x.template_id===t.id).length+')';row.append(text);
      this.action(row,'edit_template',()=>{this.editingTemplate=t.id;this.scope='inner';this.editorTab='elements';this.selectedElement=null;this._opened.add('general');this._opened.add('transfer');this.render();});
      this.action(row,'link_template',()=>this.change(()=>{const replacement=linkTemplate(b,t,all);this.config.buttons=this.config.buttons.map(x=>x===b?replacement:x);this.selectedElement=null;}),!b||!!this.editingTemplate||b?.template_id===t.id);
      this.action(row,'delete',()=>this.change(()=>{this.config.buttons=this.config.buttons.map(x=>{if(x.template_id!==t.id)return x;const v=structuredClone(resolveButton(x,all));delete v.template_id;return v;});this.config.templates=all.filter(x=>x!==t);if(this.editingTemplate===t.id)this.editingTemplate=null;}));}
    if(b?.template_id){const note=node('p');note.textContent=this.t('template_backup_notice');d.append(note);if(b.template_backup)this.action(d,'restore_backup',()=>this.change(()=>{const v=restoreTemplateBackup(b);this.config.buttons=this.config.buttons.map(x=>x===b?v:x);this.selectedElement=null;}));this.action(d,'detach_template',()=>this.change(()=>{const v=structuredClone(resolveButton(b,all));delete v.template_id;this.config.buttons=this.config.buttons.map(x=>x===b?v:x);}));
      if(!b.elements)this.action(d,'override_elements',()=>this.change(()=>{b.elements=structuredClone(resolveButton(b,all).elements||[]);}));
      if(b.elements)this.action(d,'inherit_elements',()=>{if(window.confirm(this.t('inherit_confirm')))this.change(()=>{delete b.elements;this.selectedElement=null;});});if(b.alarms)this.action(d,'inherit_alarms',()=>{if(window.confirm(this.t('inherit_confirm')))this.change(()=>{delete b.alarms;});});else this.action(d,'override_alarms',()=>this.change(()=>{b.alarms=structuredClone(resolveButton(b,all).alarms||[]);}));}
  }
});
