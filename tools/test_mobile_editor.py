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
            assert ed.locator(".fb-tabs button").count()==3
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
            # Transparent host and grid must not paint the clipped corner areas.
            for shape in ("hexagon","rounded_hexagon","circle"):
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
