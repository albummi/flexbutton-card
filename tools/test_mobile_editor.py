"""Verify the actual add-button workflow and grid geometry in Chromium and WebKit."""
from playwright.sync_api import sync_playwright
from run import serve, ROOT

def main():
    with serve() as url,sync_playwright() as p:
        for engine in ("chromium","webkit"):
            browser=getattr(p,engine).launch()
            page=browser.new_page(viewport={"width":390,"height":844},device_scale_factor=3,has_touch=True,is_mobile=True)
            errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(url+"?scene=editor&lang=de&theme=dark");page.wait_for_function("window.ready")
            ed=page.locator("flexbutton-card-editor")
            # Emulate a narrow HA card-config dialog, including large inherited font.
            ed.evaluate("(n)=>{n.style.width='326px';n.style.fontSize='17px';}")
            preset=ed.get_by_label("Startvorlage wählen")
            assert preset.is_visible() and preset.bounding_box()["width"]>=260
            assert preset.evaluate("(n)=>n.options[n.selectedIndex].textContent.length")>0
            assert ed.locator(".fb-button-edit").count()==4
            page.screenshot(path=str(ROOT/"docs/screenshots"/("mobile-editor-"+engine+".png")))
            preset.select_option("room")
            ed.get_by_role("button",name="Button hinzufügen",exact=True).click()
            assert ed.locator(".fb-tabs button").count()==0
            assert ed.locator('details[data-section="preview"]').evaluate("(n)=>n.open")
            for key in ("general","elements","design","alarms"):
                assert not ed.locator('details[data-section="'+key+'"]').evaluate("(n)=>n.open"),key
            ed.locator('details[data-section="elements"] > summary').click()
            assert ed.get_by_role("button",name="← Alle Buttons",exact=True).is_visible()
            assert not ed.locator(".fb-button-manager").count()
            before=page.evaluate("window.editor.config.buttons.length")
            assert before==5
            old=page.evaluate("window.editor.selected().elements.length")
            ed.get_by_label("Elementtyp").select_option("sensor")
            ed.get_by_role("button",name="Element hinzufügen",exact=True).click()
            assert page.evaluate("window.editor.config.buttons.length")==before
            assert page.evaluate("window.editor.selected().elements.length")==old+1
            assert ed.locator("flexbutton-card .tile").count()==1
            # The added element must actually be rendered inside the preview tile.
            assert ed.locator("flexbutton-card .tile .inner .item").count()==old+1
            page.screenshot(path=str(ROOT/"docs/screenshots"/("mobile-button-"+engine+".png")))
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            assert ed.locator(".fb-button-edit").count()==5
            # Reproduce Martin's configuration: two auto lights and one fixed humidity element.
            page.evaluate("""() => {
                const ed=window.editor;ed.scope='inner';ed.editorTab='elements';ed.selectedButton='room';ed.selectedElement=null;ed.previewGrid=true;
                ed.setConfig({grid:{cols:4,rows:2},buttons:[{id:'room',name:'Room',icon:'mdi:sofa',shape:'rounded_hexagon',position:{x:1,y:1,w:2,h:2},elements:[{id:'name',type:'name',position:{x:1,y:9,w:10,h:2}},{id:'element1',type:'light',position:{mode:'auto',w:2,h:1}},{id:'element2',type:'light',position:{mode:'auto',w:2,h:1}},{id:'element3',type:'humidity',position:{x:1,y:1,w:2,h:1}}]}]});window.calls=[];
            }""")
            overlay=ed.locator(".fb-direct-grid")
            assert overlay.is_visible() and overlay.locator(".fb-cell").count()==100
            assert overlay.locator(".fb-box").count()==4
            # Verify overlay matches the actual inner grid, including its inset.
            actual=ed.locator("flexbutton-card .inner").bounding_box()
            grid=overlay.bounding_box()
            assert all(abs(actual[k]-grid[k])<2 for k in ("x","y","width","height")),(actual,grid)
            box=overlay.locator('[data-element-id="element1"]')
            box.scroll_into_view_if_needed()
            box.tap()
            quick=ed.locator(".fb-quick-fields")
            assert quick.locator('input').count()==4
            assert quick.locator('input').nth(0).input_value()=="3"
            assert quick.locator('input').nth(1).input_value()=="1"
            # Move by two columns and three rows, using actual cell sizes.
            box=overlay.locator('[data-element-id="element1"]')
            box.scroll_into_view_if_needed()
            g=overlay.bounding_box();r=box.bounding_box()
            x=r["x"]+r["width"]/2;y=r["y"]+r["height"]/2
            tx=x+2*g["width"]/10;ty=y+3*g["height"]/10
            if engine=="chromium":
                session=page.context.new_cdp_session(page)
                session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]})
                for step in range(1,7):
                    session.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x+(tx-x)*step/6,"y":y+(ty-y)*step/6}]})
                session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                session.detach()
            else:
                page.mouse.move(x,y);page.mouse.down();page.mouse.move(tx,ty,steps=6);page.mouse.up()
            assert page.evaluate("window.editor.selected().elements[1].position")=={"x":5,"y":4,"w":2,"h":1}
            assert quick.locator('input').nth(0).input_value()=="5"
            assert quick.locator('input').nth(1).input_value()=="4"
            # Numeric changes update the same visual overlay and keep the position fixed.
            quick.locator('input').nth(1).fill("6")
            quick.locator('input').nth(1).press("Tab")
            assert page.evaluate("window.editor.selected().elements[1].position.y")==6
            assert overlay.locator('[data-element-id="element1"]').evaluate("(n)=>n.style.gridRowStart")=="6"
            assert page.evaluate("window.editor.config.buttons.length")==1
            assert len(page.evaluate("window.calls"))==0
            page.screenshot(path=str(ROOT/"docs/screenshots"/("direct-position-"+engine+".png")))
            # The selected element has one positioning interface and contextual collapsed settings.
            details=ed.locator('details[data-section="element_settings"]')
            assert details.locator('[data-element-group="general"]').evaluate("(n)=>n.open")
            for key in ("design","actions","submenu","rules","advanced"):
                assert not details.locator('[data-element-group="'+key+'"]').evaluate("(n)=>n.open"),key
            assert details.locator(".fb-fields").count()==0
            assert details.get_by_text("Positionierung",exact=True).count()==0
            assert details.get_by_text("Bild-URL",exact=True).count()==0
            assert details.get_by_text("Nachkommastellen",exact=True).count()==1
            assert not details.get_by_text("Nachkommastellen",exact=True).is_visible()
            # Switching to manual exposes entity selection and keeps the configured position.
            if not details.evaluate("(n)=>n.open"): details.locator(":scope > summary").click()
            general=details.locator('[data-element-group="general"]')
            if not general.evaluate("(n)=>n.open"): general.locator(":scope > summary").click()
            general.get_by_label("Quelle",exact=True).select_option("manual")
            assert general.get_by_label("Entitäten",exact=True).is_visible()
            general.get_by_label("Entitäten",exact=True).fill("light.living")
            general.get_by_label("Entitäten",exact=True).press("Tab")
            assert page.evaluate("window.editor.selected().elements[1].entities")==["light.living"]
            assert page.evaluate("window.editor.selected().elements[1].position.y")==6
            # The name element needs neither entity selection nor numeric formatting.
            ed.get_by_label("Element positionieren").select_option("name")
            assert details.get_by_text("Quelle",exact=True).count()==0
            assert details.get_by_text("Nachkommastellen",exact=True).count()==0
            assert details.get_by_text("Bild-URL",exact=True).count()==0
            assert len(page.evaluate("window.calls"))==0
            page.screenshot(path=str(ROOT/"docs/screenshots"/("context-editor-"+engine+".png")))
            # Honeycomb placement uses its own lattice and preserves the original rectangle.
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            page.evaluate("""() => {const e=window.editor;e.setConfig({outer_layout:'honeycomb',honeycomb_columns:3,honeycomb_gap:0,grid:{cols:4,rows:2},buttons:Array.from({length:7},(_,i)=>({id:'hex'+i,name:'Hex '+i,position:{x:1,y:1,w:2,h:2},elements:[]}))});e.scope='outer';e._opened.add('layout');e.render();}""")
            honey=ed.locator(".fb-honey-editor")
            assert honey.is_visible()
            honey.locator('[data-button-id="hex0"]').click()
            honey.locator('[data-slot="3:3"]').click()
            assert page.evaluate("window.editor.config.buttons[0].honeycomb_position??null")==None
            assert page.evaluate("window.editor._layoutDraft.buttons[0].honeycomb_position")=={"x":3,"y":3}
            assert ed.locator(".fb-layout-preview").count()==1
            ed.get_by_role("button",name="Layout anwenden",exact=True).click()
            assert page.evaluate("window.editor.config.buttons[0].honeycomb_position")=={"x":3,"y":3}
            assert page.evaluate("window.editor.config.buttons[0].position")=={"x":1,"y":1,"w":2,"h":2}
            assert len(page.evaluate("window.calls"))==0
            page.screenshot(path=str(ROOT/"docs/screenshots"/("honeycomb-editor-"+engine+".png")))
            page.evaluate("""() => {const e=window.editor;e.setConfig({grid:{cols:4,rows:2},buttons:Array.from({length:5},(_,i)=>({id:'layout'+i,name:'Layout '+i,shape:'oval',position:{x:1,y:1,w:1,h:1},elements:[]}))});e.scope='outer';e._opened.add('layout');e.render();}""")
            before=page.evaluate("JSON.stringify(window.editor.config)")
            ed.get_by_label("Layout-Vorlage").select_option("mosaic")
            ed.get_by_label("Layout-Vorlage").select_option("rectangular")
            ed.get_by_label("Buttons nebeneinander",exact=True).fill("2")
            ed.get_by_label("Buttons nebeneinander",exact=True).press("Tab")
            assert page.evaluate("JSON.stringify(window.editor.config)")==before
            assert ed.locator(".fb-layout-preview").evaluate("(n)=>n.config.compact_columns")==2
            assert not ed.get_by_label("Kartenlayout",exact=True).count()
            ed.get_by_role("button",name="Layout anwenden",exact=True).click()
            assert page.evaluate("window.editor.config.compact_columns")==2
            before=page.evaluate("JSON.stringify(window.editor.config)")
            ed.get_by_label("Layout-Vorlage").select_option("mosaic")
            assert page.evaluate("JSON.stringify(window.editor.config)")==before
            assert ed.locator(".fb-layout-preview").evaluate("(n)=>n.config.buttons[0].position.w")==2
            ed.get_by_role("button",name="Layout anwenden",exact=True).click()
            assert ed.get_by_label("Layout-Vorlage").input_value()=="mosaic"
            page.evaluate("window.editor.render()")
            assert ed.get_by_label("Layout-Vorlage").input_value()=="mosaic"
            ed.get_by_label("Layout-Vorlage").select_option("rectangular")
            ed.get_by_label("Buttons nebeneinander",exact=True).fill("1")
            ed.get_by_label("Buttons nebeneinander",exact=True).press("Tab")
            assert ed.locator(".fb-layout-preview").evaluate("(n)=>n.config.compact_columns")==1
            ed.locator(".fb-layout-commit").get_by_role("button",name="Abbrechen",exact=True).click()
            assert ed.get_by_label("Layout-Vorlage").input_value()=="mosaic"
            assert page.evaluate("window.editor.config.buttons[0].position.w")==2
            assert ed.locator(".fb-layout-preview .tile.oval").count()==5
            # Resize an oval main button with the visual outer-grid handle.
            page.evaluate("""() => {const e=window.editor;e.setConfig({grid:{cols:4,rows:4},buttons:[{id:'resize',name:'Resize',shape:'oval',position:{x:1,y:1,w:1,h:2},elements:[]}]});e.scope='outer';e.selectedButton='resize';e._opened.add('layout');e.render();}""")
            mainbox=ed.locator(".fb-outer-box")
            handle=mainbox.locator(".fb-handle")
            handle.scroll_into_view_if_needed()
            r=handle.bounding_box();g=ed.locator(".fb-grid").bounding_box()
            x=r["x"]+r["width"]/2;y=r["y"]+r["height"]/2
            tx=x+g["width"]/4;ty=y
            if engine=="chromium":
                session=page.context.new_cdp_session(page)
                session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]})
                for step in range(1,7):
                    session.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x+(tx-x)*step/6,"y":y}]})
                session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                session.detach()
            else:
                page.mouse.move(x,y);page.mouse.down();page.mouse.move(tx,ty,steps=6);page.mouse.up()
            assert page.evaluate("window.editor.config.buttons[0].position")=={"x":1,"y":1,"w":1,"h":2}
            assert page.evaluate("window.editor._layoutDraft.buttons[0].position")=={"x":1,"y":1,"w":2,"h":2}
            ed.get_by_role("button",name="Layout anwenden",exact=True).click()
            assert page.evaluate("window.editor.config.buttons[0].position")=={"x":1,"y":1,"w":2,"h":2}
            page.evaluate("""() => {const e=window.editor;const states={...window.mockHass.states,'climate.test_area':{state:'heat',attributes:{current_temperature:22}},'media_player.test_area':{state:'idle',attributes:{}},'light.test_area':{state:'off',attributes:{}}};const entities={...window.mockHass.entities};for(const id of ['climate.test_area','media_player.test_area','light.test_area'])entities[id]={area_id:'test_area'};window.mockHass={...window.mockHass,states,entities};e.hass=window.mockHass;e.setConfig({grid:{cols:4,rows:2},buttons:[{id:'empty',area:'test_area',shape:'oval',position:{x:1,y:1,w:2,h:2},elements:[]}]});e.scope='inner';e.editorTab='elements';e.selectedButton='empty';e.selectedElement=null;e.render();window.calls=[];}""")
            assert page.evaluate("window.editor.selected().elements.length")==0
            ed.locator('details[data-section="elements"] > summary').click()
            assert ed.get_by_label("Elementtyp").locator("option[value=climate]").count()==1
            ed.get_by_role("button",name="Vorschlag aus Bereich",exact=True).click()
            types=page.evaluate("window.editor.selected().elements.map(e=>e.type)")
            assert "climate" in types and "media" in types and "light" in types
            assert types[:2]==["name","power"]
            assert types.index("nowplaying")<types.index("light")
            assert ed.get_by_role("button",name="Vorschlag aus Bereich",exact=True).is_disabled()
            ed.get_by_label("Standardplätze anzeigen").check()
            assert ed.locator(".fb-standard-slot").count()==20
            assert len(page.evaluate("window.calls"))==0
            page.screenshot(path=str(ROOT/"docs/screenshots"/("area-standard-slots-"+engine+".png")))
            # Every shape uses the entire safe horizontal bands, including the center.
            for shape in ("rectangle","rounded_rectangle","square","rounded_square","hexagon","rounded_hexagon","honeycomb_cell","circle","oval"):
                page.evaluate("""shape=>{const e=window.editor;e.setConfig({grid:{cols:4,rows:2},buttons:[{id:'surface',name:'Surface',shape,position:{x:1,y:1,w:2,h:2},elements:[]}]});e.scope='inner';e.editorTab='elements';e.selectedButton='surface';e.selectedElement=null;e.showStandardSlots=true;e.previewGrid=true;e.render();}""",shape)
                slots=ed.locator(".fb-standard-slot")
                assert slots.count()==20,shape
                occupied=slots.evaluate_all("""nodes=>{const out=[];for(const n of nodes){const [y,x,h,w]=n.style.gridArea.split('/').map(s=>Number(s.trim().replace('span ','')));for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)out.push(i+':'+j);}return out;}""")
                assert len(occupied)==len(set(occupied)),shape
                assert all(k in occupied for k in ("5:5","6:5","5:6","6:6")),shape
                assert page.evaluate("window.editor.selected().elements.length")==0
                ed.locator(".fb-preview-stage").scroll_into_view_if_needed()
                ed.locator(".fb-preview-stage").screenshot(path=str(ROOT/"docs/screenshots"/("full-surface-"+shape+"-"+engine+".png")))
            assert len(page.evaluate("window.calls"))==0
            # Linked templates retain instance placement and expose transfer controls while editing.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.editingTemplate=null;e.selectedButton='one';e.setConfig({grid:{cols:4,rows:2},buttons:[{id:'one',name:'One',position:{x:1,y:1,w:2,h:2},honeycomb_position:{x:2,y:3},elements:[]},{id:'two',name:'Two',position:{x:3,y:1,w:2,h:2},elements:[]}],templates:[{id:'t',name:'Shared',elements:[{id:'label',type:'text',text:'Original',position:{x:4,y:5,w:2,h:1}}]}]});e._opened.add('templates');e._opened.add('transfer');e.render();}""")
            templates=ed.locator('details[data-section="templates"]')
            templates.get_by_role("button",name="Vorlage verknüpfen",exact=True).click()
            assert page.evaluate("window.editor.config.buttons[0].template_id")=="t"
            assert page.evaluate("window.editor.config.buttons[0].honeycomb_position")=={"x":2,"y":3}
            templates.get_by_role("button",name="Vorlage bearbeiten",exact=True).click()
            transfer=ed.locator('details[data-section="transfer"]')
            assert transfer.is_visible()
            if not transfer.evaluate("(n)=>n.open"): transfer.locator(":scope > summary").click()
            transfer.get_by_role("button",name="Vorlage exportieren",exact=True).click()
            exported=transfer.locator("textarea").input_value()
            assert '"kind": "template"' in exported
            assert '"honeycomb_position"' not in exported
            ed.get_by_label("Element positionieren").select_option("label")
            details=ed.locator('details[data-section="element_settings"]')
            details.locator('[data-element-group="general"]').get_by_label("Text",exact=True).fill("Updated")
            details.locator('[data-element-group="general"]').get_by_label("Text",exact=True).press("Tab")
            assert page.evaluate("window.editor.config.templates[0].elements[0].text")=="Updated"
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            page.evaluate("""() => {const e=window.editor;e.selectedButton='one';e.scope='inner';e.editorTab='design';e.render();}""")
            assert templates.is_visible()
            if not templates.evaluate("(n)=>n.open"): templates.locator(":scope > summary").click()
            templates.get_by_role("button",name="Vorlage ablösen",exact=True).click()
            assert page.evaluate("window.editor.config.buttons[0].elements[0].text")=="Updated"
            assert page.evaluate("window.editor.config.buttons[0].honeycomb_position")=={"x":2,"y":3}
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            if not transfer.evaluate("(n)=>n.open"): transfer.locator(":scope > summary").click()
            transfer.locator("textarea").fill(exported)
            transfer.get_by_role("button",name="Vorlage importieren",exact=True).click()
            assert page.evaluate("window.editor.config.templates.length")==2
            assert transfer.is_visible()
            if not transfer.evaluate("(n)=>n.open"): transfer.locator(":scope > summary").click()
            transfer.get_by_role("button",name="Vorlage exportieren",exact=True).click()
            assert '"kind": "template"' in transfer.locator("textarea").input_value()
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            assert len(page.evaluate("window.calls"))==0
            # Element list has a drag handle, inline expansion, and delete action.
            page.evaluate("""() => {const e=window.editor;e.setConfig({grid:{cols:4,rows:2},buttons:[{id:'sort',area:'test_area',position:{x:1,y:1,w:2,h:2},elements:[{id:'fixed',name:'Fixed',type:'light',position:{x:2,y:3,w:2,h:1}},{id:'auto',name:'Auto',type:'humidity',position:{mode:'auto',w:2,h:1}}]}]});e.scope='inner';e.editorTab='elements';e.selectedButton='sort';e.selectedElement=null;e.render();window.calls=[];}""")
            ed.locator('details[data-section="elements"] > summary').click()
            rows=ed.locator(".fb-element-list-row")
            assert rows.count()==2
            rows.first.locator(".fb-element-edit").click()
            details=rows.first.locator('details[data-section="element_settings"]')
            assert details.is_visible()
            assert details.get_by_label("Bereich",exact=True).count()==0
            details.get_by_label("Quelle",exact=True).select_option("auto_other_area")
            assert details.get_by_label("Bereich",exact=True).count()==1
            details.get_by_label("Quelle",exact=True).select_option("auto")
            assert details.get_by_label("Bereich",exact=True).count()==0
            rows.first.locator(".fb-element-edit").click()
            assert rows.first.locator('details[data-section="element_settings"]').count()==0
            rows.first.locator(".fb-sort-handle").press("ArrowDown")
            assert page.evaluate("window.editor.selected().elements.map(e=>e.id)")==["auto","fixed"]
            assert page.evaluate("window.editor.selected().elements[1].position")=={"x":2,"y":3,"w":2,"h":1}
            rows.first.locator(".fb-element-delete").click()
            assert rows.count()==1
            assert len(page.evaluate("window.calls"))==0
            # Global shape and size are staged in the visible main layout; local overrides persist.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.editingTemplate=null;e.selectedButton='a';e.setConfig({shape:'rounded_rectangle',grid:{cols:4,rows:2},buttons:[{id:'a',name:'A',position:{x:1,y:1,w:2,h:1},elements:[]},{id:'b',name:'B',shape:'square',size_mode:'custom',position:{x:3,y:1,w:1,h:1},elements:[]}]});e._opened.add('layout');e.render();window.calls=[];}""")
            shape=ed.get_by_label("Standardform der Hauptbuttons",exact=True)
            shape.select_option("circle")
            assert ed.locator(".fb-layout-preview .tile.circle").count()==1
            assert ed.locator(".fb-layout-preview .tile.square").count()==1
            assert page.evaluate("window.editor.config.shape")=="rounded_rectangle"
            ed.locator('details[data-section="legacy_grid_settings"]>summary').click()
            height=ed.get_by_label("Standardhöhe (Rasterzellen)",exact=True)
            height.fill("2");height.press("Tab")
            assert page.evaluate("window.editor._layoutDraft.buttons[0].position.h")==2
            assert page.evaluate("window.editor._layoutDraft.buttons[1].position.h")==1
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.default_button_size.h")==2
            ed.locator(".fb-button-edit").first.click()
            appearance=ed.locator("details[data-section=design]")
            if not appearance.evaluate("(n)=>n.open"): appearance.locator(":scope > summary").click()
            assert ed.locator("details[data-section=elements]").is_visible()
            ed.get_by_label("Form dieses Hauptbuttons",exact=True).select_option("honeycomb_cell")
            assert ed.locator(".fb-preview .tile.honeycomb_cell").count()==1
            ed.get_by_label("Form dieses Hauptbuttons",exact=True).select_option("inherit")
            assert ed.locator(".fb-preview .tile.circle").count()==1
            ed.get_by_role("button",name="← Alle Buttons",exact=True).click()
            assert len(page.evaluate("window.calls"))==0
            # The honeycomb default shape updates the real staged preview, even
            # when legacy rectangular shapes were explicitly configured.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='a';e.setConfig({outer_layout:'honeycomb',grid:{cols:4,rows:2},honeycomb_columns:2,buttons:[{id:'a',shape:'hexagon',elements:[]},{id:'b',shape:'circle',elements:[]}]});e._opened.add('layout');e.render();}""")
            ed.get_by_label("Standardform der Hauptbuttons",exact=True).select_option("rounded_hexagon")
            assert ed.locator(".fb-layout-preview .tile.rounded_hexagon").count()==2
            assert page.evaluate("window.editor.config.honeycomb_shape??null")==None
            legacy=ed.locator('details[data-section="legacy_grid_settings"]')
            if not legacy.evaluate("(n)=>n.open"): legacy.locator("summary").click()
            size=ed.get_by_label("Standardgröße der Waben (%)",exact=True)
            size.fill("75");size.press("Tab")
            assert page.evaluate("window.editor._layoutDraft.honeycomb_size")==75
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.honeycomb_shape")=="rounded_hexagon"
            assert page.evaluate("window.editor.config.buttons[1].shape")=="circle"
            assert len(page.evaluate("window.calls"))==0
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='a';e.setConfig({button_size:{width:'80px',height:'60px'},gap:8,grid:{cols:4,rows:2},buttons:[{id:'a',name:'A',elements:[]},{id:'b',name:'B',elements:[]},{id:'c',name:'C',elements:[]}]});e._opened.add('layout');e.render();window.calls=[];}""")
            assert ed.locator(".fb-compact-box").count()==3
            assert not ed.locator('details[data-section="legacy_grid_settings"]').count()
            width=ed.get_by_label("Individuelle Breite (px oder %)",exact=True)
            width.fill("40px");width.press("Tab")
            assert page.evaluate("window.editor.config.buttons[0].button_size??null")==None
            assert page.evaluate("window.editor._layoutDraft.buttons[0].button_size.width")=="40px"
            a,b=[ed.locator(".fb-layout-preview .tile").nth(i).bounding_box() for i in range(2)]
            assert abs(b["x"]-a["x"]-a["width"]-8)<2,(a,b)
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.buttons[0].button_size.width")=="40px"
            assert len(page.evaluate("window.calls"))==0
            ed.locator(".fb-compact-editor").screenshot(path=str(ROOT/"docs/screenshots"/("compact-layout-"+engine+".png")))
            # Fixed three columns cannot silently become two, even with oversized buttons.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b0';e.setConfig({layout_preset:'three_columns',button_size:{width:'250px',height:'100px'},gap:8,grid:{cols:3,rows:2},buttons:Array.from({length:6},(_,i)=>({id:'b'+i,name:'B'+i,elements:[]}))});e._opened.add('layout');e.render();window.calls=[];}""")
            tiles=ed.locator(".fb-layout-preview .tile")
            a,b,c,d=[tiles.nth(i).bounding_box() for i in range(4)]
            assert abs(a["y"]-c["y"])<2 and d["y"]>a["y"]+1,(a,b,c,d)
            assert abs(b["x"]-a["x"]-a["width"]-8)<2,(a,b)
            ed.get_by_label("Layout-Vorlage").select_option("rectangular")
            ed.get_by_label("Buttons nebeneinander",exact=True).fill("2")
            ed.get_by_label("Buttons nebeneinander",exact=True).press("Tab")
            a,b,c=[tiles.nth(i).bounding_box() for i in range(3)]
            assert abs(a["y"]-b["y"])<2 and c["y"]>a["y"]+1,(a,b,c)
            ed.get_by_label("Layout-Vorlage").select_option("honeycomb")
            ed.get_by_label("Buttons nebeneinander",exact=True).fill("3")
            ed.get_by_label("Buttons nebeneinander",exact=True).press("Tab")
            a,b,c,d=[tiles.nth(i).bounding_box() for i in range(4)]
            assert abs(a["y"]-c["y"])<2 and b["y"]>a["y"]+1,(a,b,c)
            gap=8
            assert abs(b["x"]-a["x"]-.75*a["width"]-gap*3**.5/2)<2,(a,b)
            assert abs(b["y"]-a["y"]-(a["height"]+gap)/2)<2,(a,b)
            assert abs(d["y"]-a["y"]-a["height"]-gap)<2,(a,d)
            ed.locator(".fb-compact-editor").screenshot(path=str(ROOT/"docs/screenshots"/("compact-honeycomb-columns-"+engine+".png")))
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.compact_honeycomb_columns")==3
            assert page.evaluate("window.editor.config.compact_columns")==2
            assert len(page.evaluate("window.calls"))==0
            # Big center, mosaic and manually overlapping fractional positions.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b0';e.setConfig({layout_preset:'rectangular',button_size:{width:'100px',height:'80px'},grid:{cols:4,rows:2},buttons:Array.from({length:8},(_,i)=>({id:'b'+i,name:'B'+i,elements:[]}))});e._opened.add('layout');e.render();window.calls=[];}""")
            ed.get_by_label("Layout-Vorlage").select_option("mosaic")
            tiles=ed.locator(".fb-layout-preview .tile")
            a,b=[tiles.nth(i).bounding_box() for i in range(2)]
            assert a["width"]>b["width"]*1.8,(a,b)
            ed.get_by_label("Layout-Vorlage").select_option("honeycomb_big_center")
            a,b,c=[tiles.nth(i).bounding_box() for i in (0,1,7)]
            assert a["width"]>b["width"]>c["width"],(a,b,c)
            assert ed.get_by_label("Layout-Vorlage").input_value()=="honeycomb_big_center"
            ed.locator(".fb-compact-editor").screenshot(path=str(ROOT/"docs/screenshots"/("big-center-"+engine+".png")))
            ed.get_by_label("Layout-Vorlage").select_option("honeycomb")
            target=ed.locator('.fb-compact-box[data-button-id="b1"]')
            target.press("Shift+ArrowDown")
            assert page.evaluate("window.editor._layoutDraft.buttons[1].honeycomb_free_position.y")>0
            assert page.evaluate("window.editor._layoutDraft.buttons[1].id")=="b1"
            ed.get_by_label("Layout-Vorlage").select_option("free")
            target=ed.locator('.fb-compact-box[data-button-id="b1"]')
            target.press("Shift+ArrowDown")
            assert page.evaluate("window.editor._layoutDraft.buttons[1].free_position.y")>0
            assert page.evaluate("window.editor._layoutDraft.buttons[1].id")=="b1"
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.free_canvas")
            assert len(page.evaluate("window.calls"))==0
            # Visible empty honeycomb slots, pointer alignment, and independent reset.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b0';e.setConfig({layout_preset:'honeycomb',outer_layout:'honeycomb',compact_honeycomb_columns:3,button_size:{width:'60px'},grid:{cols:4,rows:2},buttons:Array.from({length:4},(_,i)=>({id:'b'+i,name:'B'+i,elements:[]}))});e._snapEnabled=true;e._opened.add('layout');e.render();window.calls=[];}""")
            ghost=ed.locator(".fb-snap-slot").first
            assert ghost.is_visible()
            ghost.click()
            assert page.evaluate("window.editor._layoutDraft.buttons[0].honeycomb_snap_slot!=null")
            ed.get_by_role("button",name="Standardposition übernehmen",exact=True).click()
            assert page.evaluate("window.editor._layoutDraft.buttons[0].honeycomb_free_position==null&&window.editor._layoutDraft.buttons[0].honeycomb_snap_slot==null")
            ed.locator(".fb-layout-commit button").last.click()
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b1';e.setConfig({layout_preset:'free',free_canvas:true,button_size:{width:'60px',height:'60px'},grid:{cols:4,rows:2},buttons:[{id:'b0',name:'A',free_position:{x:0,y:0},elements:[]},{id:'b1',name:'B',free_position:{x:.5,y:.2},elements:[]}]});e._opened.add('layout');e.render();}""")
            target=ed.locator('.fb-compact-box[data-button-id="b1"]')
            target.scroll_into_view_if_needed()
            pos=target.bounding_box()
            stage=ed.locator(".fb-compact-editor").bounding_box()
            x,y=pos["x"]+pos["width"]/2,pos["y"]+pos["height"]/2
            ty=stage["y"]+pos["height"]/2+3
            page.mouse.move(x,y);page.mouse.down();page.mouse.move(x,ty,steps=6)
            assert ed.locator(".fb-snap-y").is_visible()
            page.mouse.up()
            assert abs(page.evaluate("window.editor._layoutDraft.buttons[1].free_position.y"))<.001
            ed.get_by_role("button",name="Standardposition übernehmen",exact=True).click()
            assert page.evaluate("window.editor._layoutDraft.buttons[1].free_position==null")
            ed.get_by_label("Fangfunktion und Hilfslinien",exact=True).uncheck()
            assert not ed.get_by_label("Fangraster (px, 0 = nur Nachbarn)",exact=True).count()
            assert len(page.evaluate("window.calls"))==0
            # Screenshot regression: mixed sizes, stale positions and ghost overlays.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b2';e.setConfig({layout_preset:'honeycomb',outer_layout:'honeycomb',compact_honeycomb_columns:4,button_size:{width:'90px'},gap:2,grid:{cols:4,rows:4},buttons:Array.from({length:11},(_,i)=>({id:'b'+i,name:'B'+i,area:'room'+i,elements:[{id:'label',type:'text',text:'Keep'}],...(i===2?{button_size:{width:'40px'},honeycomb_free_position:{x:.5,y:.02},honeycomb_shape:'rounded_hexagon',shape:'rounded_rectangle',radius:16,scaling:'fixed'}:{})}))});e._snapEnabled=true;e._opened.add('layout');e.render();window.calls=[];}""")
            assert ed.locator(".fb-layout-preview .tile").nth(2).bounding_box()["width"]<ed.locator(".fb-layout-preview .tile").first.bounding_box()["width"]
            ed.get_by_role("button",name="Alle Buttons auf Standard zurücksetzen",exact=True).click()
            sizes=ed.locator(".fb-layout-preview .tile").evaluate_all("nodes=>nodes.map(n=>[n.getBoundingClientRect().width,n.getBoundingClientRect().height])")
            assert all(abs(w-sizes[0][0])<1 and abs(h-sizes[0][1])<1 for w,h in sizes),sizes
            assert page.evaluate("window.editor.config.buttons[2].button_size.width")=="40px"
            assert page.evaluate("window.editor._layoutDraft.buttons.every(b=>!b.button_size&&!b.honeycomb_free_position&&!b.honeycomb_shape&&!b.shape&&b.radius==null&&!b.scaling&&b.elements[0].text==='Keep')")
            tiles=ed.locator(".fb-layout-preview .tile")
            assert tiles.evaluate_all("nodes=>nodes.every(n=>n.classList.contains('hexagon'))")
            a,b,c=[tiles.nth(i).bounding_box() for i in (0,1,4)]
            assert abs((c["y"]-a["y"]-a["height"])-2)<1,(a,c)
            assert abs((3**.5/2)*(b["x"]-a["x"])+.5*(b["y"]-a["y"])-a["height"]-2)<1,(a,b)
            assert ed.locator(".fb-snap-slot").count()>0
            ed.locator(".fb-compact-editor").screenshot(path=str(ROOT/"docs/screenshots"/("uniform-honeycomb-reset-"+engine+".png")))
            ed.locator(".fb-layout-commit button").last.click()
            assert page.evaluate("window.editor.config.buttons.every(b=>!b.button_size&&!b.honeycomb_free_position)")
            ed.locator(".fb-button-edit").first.click()
            assert ed.locator('details[data-section="preview"]').evaluate("(n)=>n.open")
            for key in ("general","elements","design","alarms"):
                assert not ed.locator('details[data-section="'+key+'"]').evaluate("(n)=>n.open"),key
            assert len(page.evaluate("window.calls"))==0
            # The same Standard action in a button must override even a linked
            # template, survive serialization, and keep the person's content.
            page.evaluate("""() => {const e=window.editor;e.scope='inner';e.selectedButton='lydia';e.selectedElement=null;e.setConfig({outer_layout:'honeycomb',layout_preset:'honeycomb',honeycomb_shape:'hexagon',compact_honeycomb_columns:3,button_size:{width:'80px'},scaling:'fixed',radius:8,border:'1px solid red',gap:2,templates:[{id:'room',honeycomb_shape:'rounded_hexagon',scaling:'proportional',radius:30,border:'8px solid blue'}],buttons:[{id:'lydia',name:'Lydia',template_id:'room',entity:'person.lydia',shape:'rounded_rectangle',honeycomb_shape:'rounded_hexagon',radius:16,scaling:'proportional',button_size:{width:'35px'},honeycomb_free_position:{x:.5,y:.1},grid:{cols:16,rows:16},main:{opacity:0},elements:[{id:'picture',type:'image',image:'/local/wave.png',rules:[{entity:'person.lydia',trigger:'equals',value:'home',image:'/local/home.png'}]}],tap_action:{action:'navigate',navigation_path:'#lydia'}},{id:'other',elements:[]}]});window.calls=[];}""")
            appearance=ed.locator('details[data-section="design"]')
            if not appearance.evaluate("(n)=>n.open"): appearance.locator(":scope > summary").click()
            ed.get_by_role("button",name="Standard verwenden",exact=True).click()
            assert ed.locator(".fb-preview .tile.hexagon").count()==1
            assert ed.locator(".fb-preview .tile.fixed-scale").count()==1
            assert page.evaluate("window.editor.config.buttons[0].button_size==null&&window.editor.config.buttons[0].honeycomb_free_position==null")
            assert page.evaluate("window.editor.config.buttons[0].entity==='person.lydia'&&window.editor.config.buttons[0].elements[0].rules[0].image==='/local/home.png'&&window.editor.config.buttons[0].tap_action.navigation_path==='#lydia'")
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.setConfig(JSON.parse(JSON.stringify(e.config)));e._opened.add('layout');e.render();}""")
            tiles=ed.locator(".fb-layout-preview .tile")
            assert tiles.count()==2 and ed.locator(".fb-layout-preview .tile.hexagon").count()==2
            a,b=[tiles.nth(i).bounding_box() for i in range(2)]
            assert abs(a["width"]-b["width"])<1 and abs(a["height"]-b["height"])<1,(a,b)
            assert len(page.evaluate("window.calls"))==0
            # The shared preview displays both real elements and forced alarm messages.
            page.evaluate("""() => {const e=window.editor;e.scope='inner';e.selectedButton='alarm-test';e.selectedElement=null;e._previewAlarms=false;e._previewElements=true;e._previewSolo=false;e.previewGrid=true;e.setConfig({buttons:[{id:'alarm-test',name:'Alarm test',grid:{cols:10,rows:10},elements:[{id:'normal',type:'text',text:'Normal',position:{x:1,y:1,w:4,h:2}}],alarms:[{id:'alert',entity:'sensor.humidity',trigger:'above',value:999,show:'text_icon',text:'Preview alarm',position:{x:1,y:1,w:4,h:2}}]}]});e.render();window.calls=[];}""")
            before=page.evaluate("JSON.stringify(window.editor.config)")
            ed.get_by_label("Alarme anzeigen",exact=True).check()
            assert ed.locator(".fb-preview .alarm-message").filter(has_text="Preview alarm").is_visible()
            assert ed.locator(".fb-preview .item").first.is_visible()
            assert ed.locator(".fb-alarm-box").count()==1
            assert ed.locator(".fb-preview .alarm-message").filter(has_text="Preview alarm").evaluate("(n)=>Number(n.style.zIndex)")==101
            ed.get_by_label("Normale Icons und Elemente anzeigen",exact=True).uncheck()
            assert not ed.locator(".fb-preview .item").first.is_visible()
            assert ed.locator(".fb-preview .alarm-message").filter(has_text="Preview alarm").is_visible()
            assert page.evaluate("JSON.stringify(window.editor.config)")==before
            alarm=ed.locator(".fb-alarm-box")
            alarm.scroll_into_view_if_needed()
            p0=alarm.bounding_box()
            page.mouse.move(p0["x"]+p0["width"]/2,p0["y"]+p0["height"]/2);page.mouse.down()
            page.mouse.move(p0["x"]+p0["width"]/2,p0["y"]+p0["height"]*1.5,steps=6);page.mouse.up()
            assert page.evaluate("window.editor.config.buttons[0].alarms[0].position.y")>1
            ed.get_by_label("Alarme anzeigen",exact=True).uncheck()
            ed.get_by_label("Normale Icons und Elemente anzeigen",exact=True).check()
            assert ed.locator(".fb-preview .item").first.is_visible()
            assert not ed.locator(".fb-alarm-box").count()
            assert len(page.evaluate("window.calls"))==0
            # Configure value-only alarm and font size through the actual editor.
            ed.locator('details[data-section="alarms"] > summary').click()
            alarm_settings=ed.locator('details[data-section="alarms"] > details').first
            alarm_settings.locator(":scope > summary").click()
            alarm_settings.get_by_label("Alarminhalt",exact=True).select_option("value")
            # The editor preserves the alarm configuration and the threshold.
            assert page.evaluate("window.editor.config.buttons[0].alarms[0].text_mode")=="value"
            alarm_settings.get_by_label("Schriftgröße",exact=True).fill("24")
            alarm_settings.get_by_label("Schriftgröße",exact=True).press("Tab")
            assert page.evaluate("window.editor.config.buttons[0].alarms[0].font_size")==24
            assert page.evaluate("window.editor.config.buttons[0].alarms[0].value")==999
            ed.get_by_label("Alarme anzeigen",exact=True).check()
            assert ed.locator(".fb-preview .fb-alarm-text").evaluate("(n)=>getComputedStyle(n).fontSize")=="24px"
            assert ed.locator(".fb-preview .fb-alarm-text").inner_text()!="Preview alarm"
            assert len(page.evaluate("window.calls"))==0
            # Convert an existing full button to a lower half cell and back.
            page.evaluate("""() => {const e=window.editor;e.scope='outer';e.selectedButton='b4';e.setConfig({layout_preset:'honeycomb',outer_layout:'honeycomb',compact_honeycomb_columns:4,half_honeycomb_enabled:true,button_size:{width:'80px'},gap:2,grid:{cols:4,rows:4},buttons:Array.from({length:5},(_,i)=>({id:'b'+i,name:'B'+i,elements:[{id:'label',type:'text',text:'Keep'}]}))});e._opened.add('layout');e.render();window.calls=[];}""")
            kind=ed.get_by_label("Wabenart – voll oder halbe Randwabe",exact=True)
            kind.select_option("bottom:0")
            assert page.evaluate("window.editor._layoutDraft.buttons[4].half_slot")=="bottom:0"
            half=ed.locator(".fb-layout-preview .tile[data-half='bottom']").bounding_box()
            full=ed.locator(".fb-layout-preview .tile").first.bounding_box()
            assert abs(half["height"]-full["height"]/2)<1,(half,full)
            assert abs(half["y"]-full["y"]-full["height"]-2)<1,(half,full)
            kind.select_option("full")
            assert page.evaluate("window.editor._layoutDraft.buttons[4].half_slot==null&&window.editor._layoutDraft.buttons[4].elements[0].text==='Keep'")
            assert len(page.evaluate("window.calls"))==0
            # Keep the edited field visible in a genuinely scrolled HA-like
            # shadow-root dialog, including changes to preview height.
            page.goto(url+"?scene=editor&lang=de&theme=dark");page.wait_for_function("window.ready")
            page.evaluate("""() => {
                const e=window.editor,host=document.createElement('div');
                document.body.append(host);const shadow=host.attachShadow({mode:'open'});
                const dialog=document.createElement('div');
                Object.assign(dialog.style,{position:'fixed',inset:'12px',overflowY:'auto',height:'min(440px, 85vh)',background:'#202b3b',padding:'8px'});
                shadow.append(dialog);dialog.append(e);
                const tail=document.createElement('div');tail.style.height='600px';dialog.append(tail);
                e.style.width='100%';e.scope='outer';e.selectedButton='scroll-a';e.selectedElement=null;
                e.setConfig({layout_preset:'rectangular',outer_layout:'rectangular',compact_columns:2,button_size:{width:'80px',height:'60px'},grid:{cols:4,rows:4},buttons:Array.from({length:12},(_,i)=>({id:i?'scroll-'+i:'scroll-a',name:'Button '+i,elements:[{id:'sensor-'+i,type:'sensor',name:'Sensor',entity:'sensor.test',position:{x:1,y:1,w:3,h:2}}]}))});
                e._opened.add('layout');e.render();
                window.scrollDialog=dialog;window.calls=[];window.scrollChanges=0;
                e.addEventListener('config-changed',()=>window.scrollChanges++);
            }""")
            ed=page.locator("flexbutton-card-editor")
            def change_in_place(field,value):
                field.evaluate("(n)=>n.scrollIntoView({block:'center',behavior:'instant'})")
                field.focus()
                page.wait_for_timeout(80)
                before=field.bounding_box()["y"]
                before_scroll=page.evaluate("window.scrollDialog.scrollTop")
                assert before_scroll>80,before_scroll
                field.fill(value)
                field.press("Tab")
                page.wait_for_timeout(100)
                after=field.bounding_box()["y"]
                assert abs(after-before)<8,(engine,value,before,after,before_scroll,page.evaluate("window.scrollDialog.scrollTop"))
                assert page.evaluate("window.scrollDialog.scrollTop")>80
            change_in_place(ed.get_by_label("Breite (px oder %)",exact=True),"92px")
            change_in_place(ed.get_by_label("Höhe (px oder %)",exact=True),"105px")
            change_in_place(ed.get_by_label("Abstand",exact=True),"5")
            assert page.evaluate("window.editor._layoutDraft.button_size")=={"width":"92px","height":"105px"}
            assert page.evaluate("window.editor._layoutDraft.gap")==5
            assert page.evaluate("window.scrollChanges")==0
            ed.get_by_role("button",name="Layout anwenden",exact=True).click()
            assert page.evaluate("window.editor.config.button_size")=={"width":"92px","height":"105px"}
            assert page.evaluate("window.scrollChanges")==1
            assert ed.locator('details[data-section="layout"]').evaluate("(n)=>n.open")
            page.evaluate("""() => {
                const e=window.editor;e.scope='inner';e.selectedButton='scroll-a';e.selectedElement='sensor-0';e.render();
                e._opened.add('elements');e.render();
                const group=e.shadowRoot.querySelector('[data-element-group="advanced"]');group.open=true;
                const general=e.shadowRoot.querySelector('[data-element-group="general"]');general.open=false;
                const padding=document.createElement('div');padding.style.height='500px';window.scrollDialog.insertBefore(padding,e);
            }""")
            advanced=ed.locator('[data-element-group="advanced"]')
            change_in_place(advanced.get_by_label("Einheit",exact=True),"kWh")
            assert advanced.evaluate("(n)=>n.open")
            assert not ed.locator('[data-element-group="general"]').evaluate("(n)=>n.open")
            assert page.evaluate("window.editor.selected().elements[0].unit")=="kWh"
            assert page.evaluate("window.editor.selectedElement")=="sensor-0"
            assert page.evaluate("window.scrollChanges")==2
            assert len(page.evaluate("window.calls"))==0
            page.screenshot(path=str(ROOT/"docs/screenshots"/("editor-scroll-preserved-"+engine+".png")))
            # Verify real CSS geometry, not only configured grid-area strings.
            page.goto(url+"?theme=dark");page.wait_for_function("window.ready")
            card=page.locator("flexbutton-card")
            page.evaluate("""() => {
                const b={id:'a',name:'A',position:{x:1,y:1,w:2,h:2},grid:{cols:10,rows:10},elements:[{id:'left',type:'text',text:'L',position:{x:1,y:1,w:5,h:3}},{id:'right',type:'text',text:'R',position:{x:6,y:1,w:5,h:3}}]};
                window.card.setConfig({grid:{cols:4,rows:2},buttons:[b,{...b,id:'b',position:{x:3,y:1,w:2,h:2}}]});
            }""")
            first=card.locator(".tile").first
            second=card.locator(".tile").nth(1)
            a,b=first.bounding_box(),second.bounding_box()
            assert abs(a["y"]-b["y"])<2 and b["x"]>=a["x"]+a["width"]-1,(a,b)
            left,right=first.locator(".inner>.item").nth(0).bounding_box(),first.locator(".inner>.item").nth(1).bounding_box()
            assert abs(left["y"]-right["y"])<2 and right["x"]>=left["x"]+left["width"]-1,(left,right)
            for x in (left,right):
                assert a["x"]<=x["x"] and x["x"]+x["width"]<=a["x"]+a["width"]+1
                assert a["y"]<=x["y"] and x["y"]+x["height"]<=a["y"]+a["height"]+1
            page.evaluate("""() => {window.card.setConfig({outer_layout:'honeycomb',honeycomb_columns:3,honeycomb_gap:0,grid:{cols:4,rows:2},buttons:Array.from({length:7},(_,i)=>({id:'hex'+i,name:'Hex '+i,shape:i%2?'rounded_hexagon':'hexagon',elements:[]}))});}""")
            assert card.locator(".fb-honeycomb .tile").count()==7
            a=card.locator(".tile").nth(0).bounding_box();b=card.locator(".tile").nth(1).bounding_box();d=card.locator(".tile").nth(3).bounding_box()
            assert abs((b["x"]-a["x"])-a["width"]*.75)<2,(a,b)
            assert abs((b["y"]-a["y"])-a["height"]/2)<2,(a,b)
            assert abs((d["y"]-a["y"])-a["height"])<2,(a,d)
            assert card.locator(".grid").evaluate("(n)=>getComputedStyle(n).backgroundColor")=="rgba(0, 0, 0, 0)"
            page.screenshot(path=str(ROOT/"docs/screenshots"/("honeycomb-"+engine+".png")))
            # A standalone honeycomb cell remains a regular hexagon in an oversized rectangle.
            card.evaluate("""n=>n.setConfig({grid:{cols:4,rows:2},buttons:[{id:'regular',shape:'honeycomb_cell',position:{x:1,y:1,w:4,h:2},elements:[]}]})""")
            regular=card.locator(".tile.honeycomb_cell").bounding_box()
            assert abs(regular["width"]/regular["height"]-2/(3**.5))<.035,regular
            assert card.locator(".tile").evaluate("(n)=>getComputedStyle(n).clipPath")!="none"
            # A global rectangular default and explicit local override must coexist.
            card.evaluate("""n=>n.setConfig({shape:'circle',grid:{cols:4,rows:2},buttons:[{id:'a',position:{x:1,y:1,w:2,h:2},elements:[]},{id:'b',shape:'square',position:{x:3,y:1,w:2,h:2},elements:[]}]})""")
            assert card.locator(".tile.circle").count()==1 and card.locator(".tile.square").count()==1
            r=card.locator(".tile.circle").bounding_box()
            assert abs(r["width"]-r["height"])<2,r
            card.evaluate("""n=>n.setConfig({outer_layout:'honeycomb',honeycomb_columns:2,honeycomb_shape:'rounded_hexagon',honeycomb_size:75,grid:{cols:4,rows:2},buttons:[{id:'a',shape:'hexagon',elements:[]},{id:'b',honeycomb_shape:'hexagon',honeycomb_size:100,elements:[]}]})""")
            assert card.locator(".tile.rounded_hexagon").count()==1 and card.locator(".tile.hexagon").count()==1
            a=card.locator(".tile.rounded_hexagon").bounding_box();b=card.locator(".tile.hexagon").bounding_box()
            assert abs(a["width"]/b["width"]-.75)<.02,(a,b)
            card.screenshot(path=str(ROOT/"docs/screenshots"/("mixed-honeycomb-size-"+engine+".png")))
            # Compact layout uses actual sizes, not reserved legacy cells.
            card.evaluate("""n=>n.setConfig({button_size:{width:'80px',height:'60px'},gap:8,grid:{cols:4,rows:2},buttons:[{id:'a',elements:[]},{id:'b',button_size:{width:'40px'},elements:[]},{id:'c',elements:[]}]})""")
            a,b,c=[card.locator(".tile").nth(i).bounding_box() for i in range(3)]
            assert abs(b["x"]-a["x"]-a["width"]-8)<2,(a,b)
            assert abs(c["x"]-b["x"]-b["width"]-8)<2,(b,c)
            # Transparent host and grid must not paint the clipped corner areas.
            for shape in ("hexagon","rounded_hexagon","circle","oval","honeycomb_cell"):
                result=card.evaluate("""(n,shape)=>{
                    n.style.background='rgb(40,40,40)';n.style.boxShadow='0 0 4px red';
                    n.setConfig({grid:{cols:2,rows:2},buttons:[{id:'shape',name:'Shape',shape,position:{x:1,y:1,w:2,h:2},background:{color:'#bb5533'},elements:[]}]});
                    const root=n.shadowRoot,grid=root.querySelector('.grid'),tile=root.querySelector('.tile'),r=tile.getBoundingClientRect();
                    const hit=root.elementFromPoint(r.left+r.width*.04,r.top+r.height*.04);
                    const center=root.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5);
                    return {host:getComputedStyle(n).backgroundColor,grid:getComputedStyle(grid).backgroundColor,shadow:getComputedStyle(n).boxShadow,cornerHitsTile:!!hit&&(hit===tile||tile.contains(hit)),centerHitsTile:!!center&&(center===tile||tile.contains(center))};
                }""",shape)
                assert result["host"]=="rgba(0, 0, 0, 0)" and result["grid"]=="rgba(0, 0, 0, 0)",result
                assert result["shadow"]=="none" and not result["cornerHitsTile"] and result["centerHitsTile"],result
                card.screenshot(path=str(ROOT/"docs/screenshots"/("transparent-"+shape+"-"+engine+".png")))
            card.evaluate("""n=>n.setConfig({background:'#445566',grid:{cols:2,rows:2},buttons:[{id:'explicit',position:{x:1,y:1,w:2,h:2},shape:'hexagon'}]})""")
            assert card.locator(".grid").evaluate("(n)=>getComputedStyle(n).backgroundColor")=="rgb(68, 85, 102)"
            assert not errors,errors
            browser.close()
            print(engine+": mobile button creation, inner element creation and grid geometry passed")
if __name__=="__main__":main()
