/* FlexButtonCard – alarms. */
installMethods(FlexButtonCard, {
  renderAlarmMessage(n,entry,b){const {alarm:a,position,features}=entry;n.hidden=false;n.replaceChildren();placeNode(n,position);n.dataset.alarmId=a.id||'';n.style.zIndex=String(alarmLayer(a));n.classList.toggle('alarm-pulse',a.effect==='pulse');n.classList.toggle('alarm-large',a.show==='icon_big');n.style.setProperty('--alarm-color',a.color||'var(--error-color,#e34c4c)');if(features.includes('icon')){const i=node('ha-icon');i.setAttribute('icon',a.icon||'mdi:alert');n.append(i);}if(features.includes('text'))n.append(document.createTextNode(alarmText(this._hass,a)));if(b&&(a.tap_action||a.double_tap_action||a.hold_action)&&!n.dataset.bound){n.dataset.bound='1';n.style.pointerEvents='auto';this.bind(n,b,a);}},
  applyAlarm(n,a){if(!n)return;n.style.setProperty('--alarm-color',a.color||'var(--error-color,#e34c4c)');n.classList.add('alarm-active');if(a.effect==='pulse')n.classList.add('alarm-pulse');}
});
