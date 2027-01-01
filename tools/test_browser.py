"""Mock browser regression checks; these are not real Home Assistant tests."""
from playwright.sync_api import sync_playwright
from run import serve
def main():
    with serve() as url,sync_playwright() as p:
        browser=p.chromium.launch()
        for width in (900,768,390):
            page=browser.new_page(viewport={"width":width,"height":850},has_touch=width<500,is_mobile=width<500)
            errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(url);page.wait_for_function("window.ready")
            card=page.locator("flexbutton-card")
            assert card.locator(".tile").count()==4
            page.evaluate("""() => {
                const ed=document.createElement('flexbutton-card-editor');ed.hass=window.mockHass;ed.setConfig({buttons:[{id:'choice',elements:[{id:'sub',type:'text'}]}]});document.body.append(ed);
                ed.openVisualButton('choice');ed._opened.add('actions');ed.render();window._cardChoiceEditor=ed;
            }""")
            assert page.evaluate("""() => [...window._cardChoiceEditor.shadowRoot.querySelectorAll('select')].some(s=>[...s.options].some(o=>o.value==='card'&&o.textContent==='Card Popup'))""")
            page.evaluate("window._cardChoiceEditor.remove()")

            page.evaluate("""() => {
                window._beforePopup=structuredClone(window.card.config);
                window.loadCardHelpers=async()=>({async createCardElement(cfg){const el=document.createElement('div');el.dataset.cardType=cfg.type;el.setConfig=c=>{el.textContent=c.type};el.setConfig(cfg);return el;}});
                window.card.setConfig({design:{style:'accent',accent:'#6385ff'},buttons:[{id:'popup',tap_action:{action:'card',card:{type:'entities',entities:[]}},elements:[{id:'sub',type:'text',text:'Popup',tap_action:{action:'card',card:{type:'markdown',content:'Test'}},position:{x:1,y:1,w:4,h:3}}]}]});
                window.card.run(window.card.config.buttons[0].tap_action,window.card.config.buttons[0]);
            }""")
            popup=page.locator("dialog.fb-card-popup")
            popup.locator("[data-card-type=entities]").wait_for()
            assert popup.is_visible()
            assert popup.get_attribute("data-design")=="accent"
            assert popup.evaluate("(n)=>getComputedStyle(n).borderTopWidth")=="2px"
            assert page.evaluate("window.card._popupCard.hass===window.card._hass")
            page.evaluate("window.card.hass={...window.card._hass,states:{...window.card._hass.states}}")
            assert page.evaluate("window.card._popupCard.hass===window.card._hass")
            popup.locator("button").click()
            popup.wait_for(state="detached")
            page.evaluate("window.card.run(window.card.config.buttons[0].elements[0].tap_action,window.card.config.buttons[0],window.card.config.buttons[0].elements[0])")
            popup.locator("[data-card-type=markdown]").wait_for()
            page.keyboard.press("Escape")
            popup.wait_for(state="detached")
            page.evaluate("window.card.setConfig(window._beforePopup)")
            # Full-button slider: preview while dragging, exactly one final service call.
            page.evaluate("""() => {
                window._beforeSlider=structuredClone(window.card.config);
                window.card.setConfig({buttons:[{id:'slider',entity:'light.kitchen',light_slider:{enabled:true,direction:'bottom-top'},elements:[]}]});
                window.calls=[];
                const t=window.card.shadowRoot.querySelector('.tile'),r=t.getBoundingClientRect();
                const send=(type,y)=>t.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:42,clientX:r.left+r.width/2,clientY:y}));
                send('pointerdown',r.bottom-2);send('pointermove',r.top+1);
            }""")
            assert int(card.locator(".tile").get_attribute("data-slider-brightness"))>=95
            assert not page.evaluate("window.calls.length")
            page.evaluate("""() => {const t=window.card.shadowRoot.querySelector('.tile'),r=t.getBoundingClientRect();t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerId:42,clientX:r.left+r.width/2,clientY:r.top}));}""")
            assert page.evaluate("window.calls.length")==1
            assert page.evaluate("window.calls[0].slice(0,2)")==["light","turn_on"]
            assert page.evaluate("window.calls[0][2].brightness_pct")==100
            page.evaluate("window.card.setConfig(window._beforeSlider);window.calls=[]")

            page.evaluate("""() => {window._beforeMarquee=structuredClone(window.card.config);const h=window.mockHass;window.card.hass={...h,states:{...h.states,'media_player.marquee':{state:'playing',attributes:{media_title:'A very long title '.repeat(30)}}}};window.card.setConfig({grid:{cols:4,rows:1},buttons:[{id:'marquee',elements:[{id:'title',type:'nowplaying',entity:'media_player.marquee',position:{x:1,y:1,w:2,h:2}}]}]});}""")
            page.wait_for_function("() => !!window.card.shadowRoot.querySelector('.fb-nowplaying.overflow')")
            assert card.locator(".fb-nowplaying-track").evaluate("(n)=>getComputedStyle(n).animationName")=="fb-nowplaying-scroll"
            page.emulate_media(reduced_motion="reduce")
            assert card.locator(".fb-nowplaying-track").evaluate("(n)=>getComputedStyle(n).animationName")=="none"
            page.emulate_media(reduced_motion="no-preference")
            page.evaluate("window.card.hass=window.mockHass;window.card.setConfig(window._beforeMarquee)")

            page.evaluate("""() => {window._beforeAnimation=structuredClone(window.card.config);window.card.setConfig({buttons:[{id:'animation',main:{animation:'spin'},elements:[{id:'pulse',type:'icon',entity:'switch.pump',visibility:'always',animation:'pulse',position:{x:1,y:1,w:3,h:3}},{id:'blink',type:'icon',animation:'blink',position:{x:4,y:1,w:3,h:3}}]}]});}""")
            assert card.locator(".item.fb-state-pulse").count()==1
            assert card.locator(".item.fb-state-blink").count()==1
            assert card.locator(".main.fb-state-spin").count()==1
            assert card.locator(".item.fb-state-pulse").evaluate("(n)=>getComputedStyle(n).animationName")!="none"
            page.emulate_media(reduced_motion="reduce")
            assert card.locator(".item.fb-state-pulse").evaluate("(n)=>getComputedStyle(n).animationName")=="none"
            page.emulate_media(reduced_motion="no-preference")
            page.evaluate("window.card.setConfig(window._beforeAnimation)")

            assert card.locator(".alarm-message").nth(2).inner_text().endswith("Humidity 74%")
            original=page.evaluate("structuredClone(window.card.config)")
            page.evaluate("""() => {
                const cfg=structuredClone(window.card.config);
                const alarm=cfg.buttons[2].alarms[0];
                alarm.show='frame_text_icon';alarm.effect='frame';alarm.frame_width=3;
                alarm.frame_length=25;alarm.frame_glow=true;
                window.card.setConfig(cfg);
            }""")
            page.wait_for_function("() => !!window.card.shadowRoot.querySelector('.fb-alarm-frame.on path[d]')")
            frame=card.locator(".fb-alarm-frame.on").first
            assert frame.locator(".runner").get_attribute("stroke-dasharray")=="25 75"
            assert frame.locator(".runner").evaluate("(n)=>getComputedStyle(n).animationName")=="fb-frame-run"
            page.evaluate("window.card.setConfig({...window.card.config,low_performance_mode:true})")
            page.wait_for_function("() => !!window.card.shadowRoot.querySelector('.fb-alarm-frame.on path[d]')")
            assert card.locator(".fb-alarm-frame.on .runner").first.evaluate("(n)=>getComputedStyle(n).display")=="none"
            page.evaluate("(cfg)=>window.card.setConfig(cfg)",original)
            assert card.locator(".tile").nth(2).evaluate("(n)=>n.classList.contains('alarm-active')")
            assert 0<=card.locator(".tile").nth(0).locator(".main").evaluate("(n)=>Number(n.style.opacity)")<=1
            card.locator(".tile").nth(3).locator(".item button").first.click()
            assert page.evaluate("window.calls")[-1][1]=="turn_on"
            assert len(page.evaluate("window.calls"))==1
            card.locator(".tile").nth(3).locator(".item button").nth(1).click()
            assert card.locator("dialog").is_visible()
            assert len(page.evaluate("window.calls"))==1
            card.locator("dialog button").first.click()
            card.locator("dialog").wait_for(state="detached")
            assert not card.locator("dialog").count()
            page.evaluate("window.mockHass={...window.mockHass,states:{...window.mockHass.states,'sensor.humidity':{state:'40',attributes:{unit_of_measurement:'%'}}}};window.card.hass=window.mockHass")
            assert not card.locator(".tile").nth(2).evaluate("(n)=>n.classList.contains('alarm-active')")
            page.evaluate("""() => {
                const b={id:'single',name:'Single',entity:'switch.pump',shape:'circle',tap_action:{action:'toggle'},position:{x:1,y:1,w:4,h:2},elements:[{id:'text',type:'text',text:'Inherited action',position:{x:3,y:4,w:6,h:3}}]};
                window.calls=[];window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});
            }""")
            tile=card.locator(".tile")
            dimensions=tile.bounding_box()
            assert abs(dimensions["width"]-dimensions["height"])<=1.5,dimensions
            tile.locator(".item").click()
            assert page.evaluate("window.calls")[-1][2]["entity_id"]=="switch.pump"
            assert len(page.evaluate("window.calls"))==1
            page.evaluate("window.card.setConfig({...window.card.config,editor_preview:true});window.calls=[]")
            tile.locator(".item").click()
            assert len(page.evaluate("window.calls"))==0
            page.evaluate("""() => {
                const b={id:'power',name:'Power',position:{x:1,y:1,w:4,h:2},elements:[{id:'p',type:'power',entities:['switch.pump','binary_sensor.window'],confirm:true,position:{x:1,y:1,w:10,h:5}}]};
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});window.calls=[];
            }""")
            card.locator(".item button").first.click()
            assert card.locator("dialog").is_visible()
            assert len(page.evaluate("window.calls"))==0
            card.locator("dialog button").last.click()
            card.locator("dialog").wait_for(state="detached")
            assert len(page.evaluate("window.calls"))==1
            assert page.evaluate("window.calls[0][2].entity_id")==["switch.pump"]
            page.evaluate("""() => {
                const states={...window.mockHass.states,'light.group':{state:'on',attributes:{friendly_name:'Light group',entity_id:['light.living','light.kitchen'],supported_color_modes:['rgb']}}};
                window.mockHass={...window.mockHass,states};window.card.hass=window.mockHass;
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[{id:'g',name:'Group',position:{x:1,y:1,w:4,h:2},elements:[{id:'p',type:'power',entity:'light.group',position:{x:1,y:1,w:10,h:5}}]}]});window.calls=[];
            }""")
            card.locator(".item button").first.click()
            assert page.evaluate("window.calls[0][2].entity_id")==["light.group"]
            card.locator(".item button").nth(1).click()
            group=card.locator("dialog details.fb-group")
            assert group.count()==1 and not group.evaluate("(n)=>n.open")
            group.locator("summary").click()
            assert group.evaluate("(n)=>n.open")
            group.locator(".fb-row button").nth(1).click()
            assert page.evaluate("window.calls.at(-1)[2].entity_id")=="light.living"
            assert len(page.evaluate("window.calls"))==2
            card.locator("dialog button").first.click()
            card.locator("dialog").wait_for(state="detached")
            page.evaluate("""() => {
                const b={id:'rules',name:'Rules',position:{x:1,y:1,w:4,h:2},elements:[{id:'humidity',type:'humidity',entity:'sensor.humidity',visibility:'condition',condition:{trigger:'above',value:55},rules:[{trigger:'above',value:70,animation:'pulse',color:'red'}],position:{x:1,y:1,w:10,h:5}}]};
                window.mockHass={...window.mockHass,states:{...window.mockHass.states,'sensor.humidity':{state:'74',attributes:{unit_of_measurement:'%'}}}};window.card.hass=window.mockHass;
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});window.calls=[];
            }""")
            item=card.locator(".item")
            assert item.is_visible()
            assert item.evaluate("(n)=>n.classList.contains('fb-state-pulse')")
            page.evaluate("window.mockHass={...window.mockHass,states:{...window.mockHass.states,'sensor.humidity':{state:'55',attributes:{unit_of_measurement:'%'}}}};window.card.hass=window.mockHass")
            assert not item.is_visible()
            assert not item.evaluate("(n)=>n.classList.contains('fb-state-pulse')")
            assert len(page.evaluate("window.calls"))==0
            page.evaluate("""() => {
                window.mockHass={...window.mockHass,states:{...window.mockHass.states,'sensor.humidity':{state:'74',attributes:{unit_of_measurement:'%'}}}};window.card.hass=window.mockHass;
                const b={id:'independent',name:'Independent',light_entity:'light.living',main:{entity:'light.kitchen',color:'#ffffff',opacity:.8},background:{entity:'light.living',follow_color:true},position:{x:1,y:1,w:4,h:2},elements:[]};
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b],alarms:[{entity:'sensor.humidity',trigger:'above',value:60,show:'card_text',text:'{sensor.humidity}',position:{x:1,y:1,w:4,h:1}}]});window.calls=[];
            }""")
            assert card.locator(".grid").evaluate("(n)=>n.classList.contains('alarm-active')")
            assert card.locator(".fb-global-alarm").count()==1
            assert abs(float(card.locator(".main").evaluate("(n)=>n.style.opacity"))-.8)<.001
            assert card.locator(".main ha-icon").evaluate("(n)=>n.style.color")=="rgb(255, 255, 255)"
            page.evaluate("window.mockHass={...window.mockHass,states:{...window.mockHass.states,'sensor.humidity':{state:'50',attributes:{}}}};window.card.hass=window.mockHass")
            assert not card.locator(".grid").evaluate("(n)=>n.classList.contains('alarm-active')")
            assert card.locator(".fb-global-alarm").count()==0
            assert len(page.evaluate("window.calls"))==0
            page.evaluate("""() => {
                const b={id:'robot',name:'Robot',position:{x:1,y:1,w:4,h:2},elements:[{id:'vac',type:'vacuum',entity:'vacuum.robot',text_mode:'battery',position:{x:1,y:1,w:10,h:5}}]};
                window.mockHass={...window.mockHass,states:{...window.mockHass.states,'vacuum.robot':{state:'cleaning',attributes:{friendly_name:'Robot',battery_level:75,fan_speed:'quiet',fan_speed_list:['quiet','turbo'],supported_features:8192+4+32}}}};window.card.hass=window.mockHass;
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});window.calls=[];
            }""")
            assert "75%" in card.locator(".item").inner_text()
            card.locator(".item").click()
            dialog=card.locator("dialog")
            assert dialog.is_visible()
            dialog.get_by_role("button",name="Start",exact=True).click()
            assert page.evaluate("window.calls[0].slice(0,2)")==["vacuum","start"]
            dialog.locator("select").select_option("turbo")
            assert page.evaluate("window.calls.at(-1)[2].fan_speed")=="turbo"
            page.evaluate("window.mockHass={...window.mockHass,states:{...window.mockHass.states,'vacuum.robot':{state:'unavailable',attributes:{supported_features:8192+4+32,fan_speed_list:['quiet','turbo']}}}};window.card.hass=window.mockHass")
            assert dialog.locator("select").is_disabled()
            assert len(page.evaluate("window.calls"))==2
            for mode in ("code","hold","slide"):
                page.evaluate("""mode => {
                    window.card.setConfig({grid:{cols:4,rows:2},buttons:[{id:'p',name:'Power',position:{x:1,y:1,w:4,h:2},elements:[{id:'switch',type:'power',entity:'switch.pump',confirm_mode:mode,confirm_code:'0123',confirm_seconds:1,position:{x:1,y:1,w:10,h:5}}]}]});window.calls=[];
                }""",mode)
                power=card.locator(".item button").first
                if mode=="hold":
                    bounds=power.bounding_box()
                    x=bounds["x"]+bounds["width"]/2;y=bounds["y"]+bounds["height"]/2
                    page.mouse.move(x,y);page.mouse.down();page.mouse.up()
                    assert len(page.evaluate("window.calls"))==0
                    page.mouse.down()
                    page.wait_for_function("window.calls.length===1")
                    page.mouse.up()
                elif mode=="code":
                    power.click()
                    dlg=card.locator("dialog")
                    pin=dlg.locator("input[type=password]")
                    pin.fill("0124")
                    assert dlg.locator("button").last.is_disabled()
                    assert len(page.evaluate("window.calls"))==0
                    pin.fill("0123");dlg.locator("button").last.click()
                    dlg.wait_for(state="detached")
                else:
                    power.click()
                    grip=card.locator(".fb-slide-grip")
                    grip.click()
                    assert len(page.evaluate("window.calls"))==0
                    g=grip.bounding_box();track=card.locator(".fb-slide").bounding_box()
                    x=g["x"]+g["width"]/2;y=g["y"]+g["height"]/2
                    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+track["width"]-g["width"]-8,y,steps=10);page.mouse.up()
                    card.locator("dialog").wait_for(state="detached")
                assert len(page.evaluate("window.calls"))==1
                assert page.evaluate("window.calls[0][2].entity_id")==["switch.pump"]
            page.evaluate("""() => {
                const b={id:'submenu',name:'Custom',position:{x:1,y:1,w:4,h:2},entity:'light.living',tap_action:{action:'toggle'},elements:[{id:'element',type:'text',text:'Controls',position:{x:1,y:1,w:10,h:5},submenu:[{entity:'switch.pump',label:'Pump control',action:{action:'toggle'}}]}]};
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});window.calls=[];
            }""")
            trigger=card.locator(".fb-submenu-trigger")
            trigger.click()
            assert trigger.get_attribute("aria-expanded")=="true"
            assert len(page.evaluate("window.calls"))==0
            assert "off" in card.locator(".fb-submenu-value").inner_text()
            page.evaluate("window.mockHass={...window.mockHass,states:{...window.mockHass.states,'switch.pump':{state:'on',attributes:{friendly_name:'Pump'}}}};window.card.hass=window.mockHass")
            assert "on" in card.locator(".fb-submenu-value").inner_text()
            card.locator(".fb-submenu-entry").click()
            card.locator("dialog").wait_for(state="detached")
            assert len(page.evaluate("window.calls"))==1
            assert page.evaluate("window.calls[0][2].entity_id")=="switch.pump"
            assert trigger.get_attribute("aria-expanded")=="false"
            page.evaluate("""() => {
                const b={id:'color',name:'Color',position:{x:1,y:1,w:4,h:2},entity:'switch.pump',tap_action:{action:'toggle'},elements:[{id:'sat',type:'saturation',entities:['light.living','light.kitchen'],position:{x:1,y:1,w:10,h:5}}]};
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b]});window.calls=[];
            }""")
            slider=card.locator(".item input[type=range]")
            slider.evaluate("(n)=>{n.value='45';n.dispatchEvent(new Event('change',{bubbles:true}));}")
            assert len(page.evaluate("window.calls"))==1
            assert page.evaluate("window.calls[0][2].entity_id")==["light.living"]
            assert page.evaluate("window.calls[0][2].hs_color[1]")==45
            assert not errors,errors
            page.close()
        for lang in ("en","de","es","it"):
            page=browser.new_page(viewport={"width":850,"height":900})
            errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(f"{url}?scene=editor&lang={lang}");page.wait_for_function("window.ready")
            ed=page.locator("flexbutton-card-editor")
            assert ed.locator(".fb-cell").count()==24
            assert ed.locator(".fb-box").count()==4
            page.evaluate("window.editor.previewGrid=true;window.editor.scope='inner';window.editor.editorTab='position';window.editor.render()")
            assert ed.locator("flexbutton-card .fb-preview-grid").count()==1
            page.evaluate("window.editor.scope='outer';window.editor.render()")
            box=ed.locator(".fb-box").first
            box.scroll_into_view_if_needed()
            bounds=box.bounding_box()
            cell=ed.locator(".fb-grid").bounding_box()["width"]/6
            before=page.evaluate("window.editor.config.buttons[0].position.x")
            x=bounds["x"]+bounds["width"]/2
            y=bounds["y"]+bounds["height"]/2
            assert 0<y<900 and 0<x<x+cell<850
            page.mouse.move(x,y)
            page.mouse.down();page.mouse.move(x+cell,y,steps=6);page.mouse.up()
            assert page.evaluate("window.editor.config.buttons[0].position.x")==before
            assert page.evaluate("window.editor._layoutDraft.buttons[0].position.x")==before+1
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.undoStack.length")>=1
            assert page.evaluate("window.editor.config.buttons[0].position.x")==before+1
            page.evaluate("window.editor.history(true)")
            assert page.evaluate("window.editor.config.buttons[0].position.x")==before
            page.evaluate("window.editor.scope='inner';window.editor.editorTab='position';window.editor.render()")
            assert ed.locator(".fb-tabs button").count()==0
            assert not ed.locator("details[data-section=layout]").is_visible()
            assert ed.locator("[data-inner-grid-settings]").is_visible()
            assert not ed.locator("details[data-section=card_settings]").is_visible()
            assert ed.locator("details[data-section=elements]").is_visible()
            assert ed.locator("select optgroup").count()==3
            for kind in ("dial","vertical_slider","sparkline","mode_selector","countdown","aggregate"):
                assert ed.locator("select option[value="+kind+"]").count()>=1
            assert ed.locator("details[data-section=batch_tools]").count()==0
            assert ed.locator('details[data-section="preview"]').evaluate("(n)=>n.open")
            for key in ("general","elements","design","alarms"):
                assert not ed.locator('details[data-section="'+key+'"]').evaluate("(n)=>n.open"),key
            ed.locator('details[data-section="elements"] > summary').click()
            assert ed.locator('details[data-section="elements"]').evaluate("(n)=>n.open")
            appearance=ed.locator("details[data-section=design]")
            assert appearance.is_visible()
            if not appearance.evaluate("(n)=>n.open"): appearance.locator(":scope > summary").click()
            assert appearance.evaluate("(n)=>n.open")
            assert ed.locator("details[data-section=elements]").is_visible()
            assert appearance.evaluate("(n)=>n.previousElementSibling.dataset.section")=="elements"
            page.evaluate("""() => {
                const ed=window.editor,b=ed.config.buttons[0];
                b.main={position:{x:3,y:3,w:4,h:3}};
                b.elements[1].visibility='active';
                ed.scope='inner';ed.editorTab='position';ed.selectedElement='main-icon-1';ed.render();
            }""")
            main_box=ed.locator(".fb-main-box")
            assert main_box.count()==1
            main_box.scroll_into_view_if_needed()
            bounds=main_box.bounding_box()
            cell=ed.locator(".fb-grid").bounding_box()["width"]/10
            x=bounds["x"]+bounds["width"]/2
            y=bounds["y"]+bounds["height"]/2
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+cell,y,steps=6);page.mouse.up()
            assert page.evaluate("window.editor.config.buttons[0].main.position.x")==4
            assert page.evaluate("window.editor.config.buttons[0].elements[0].position.x")==2
            page.evaluate("window.editor.hass={...window.mockHass,states:{...window.mockHass.states,'binary_sensor.window':{state:'off',attributes:{device_class:'window'}}}}")
            assert ed.locator(".fb-box.fb-live-hidden").count()==1
            assert not errors,errors
            page.close()
        browser.close()
    print("Mock browser checks passed")
if __name__=="__main__":main()
