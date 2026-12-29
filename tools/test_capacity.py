"""Maximum configured size and update regression in the mock browser."""
import json
from playwright.sync_api import sync_playwright
from run import serve, ROOT

def main():
    with serve() as url,sync_playwright() as p:
        browser=p.chromium.launch()
        page=browser.new_page(viewport={"width":1200,"height":900})
        errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url);page.wait_for_function("window.ready")
        result=page.evaluate("""() => {
          const states={...window.mockHass.states},buttons=[];
          for(let i=0;i<20;i++){
            const elements=[],alarms=[];
            for(let j=0;j<50;j++){const id='sensor.capacity_'+i+'_'+j;states[id]={state:String(j),attributes:{unit_of_measurement:'%'}};elements.push({id:'e'+j,type:'sensor',entity:id,position:{x:j%10+1,y:Math.floor(j/10)+1,w:1,h:1}});}
            for(let j=0;j<10;j++)alarms.push({id:'a'+j,entity:'sensor.capacity_'+i+'_'+j,trigger:'above',value:100,show:'card',target:'button',priority:j});
            buttons.push({id:'b'+i,name:'Capacity '+i,grid:{cols:10,rows:10},position:{x:i%5+1,y:Math.floor(i/5)+1,w:1,h:1},elements,alarms});
          }
          window.mockHass={...window.mockHass,states};window.card.hass=window.mockHass;window.calls=[];
          const start=performance.now();window.card.setConfig({grid:{cols:5,rows:4},buttons});const build=performance.now()-start;
          const root=window.card.shadowRoot, tiles=root.querySelectorAll('.tile').length, elements=root.querySelectorAll('.item').length;
          const initial=window.card.views[0].iv[0].n,unchangedView=window.card.views[1],unchangedCache=unchangedView._stateCache,changedCache=window.card.views[0]._stateCache,changedElement=window.card.views[0].iv[0]._stateCache,unchangedElement=window.card.views[0].iv[1]._stateCache;
          const samples=[];for(let i=0;i<10;i++){const id='sensor.capacity_0_0';const t=performance.now();window.mockHass={...window.mockHass,states:{...window.mockHass.states,[id]:{state:String(i+200),attributes:{unit_of_measurement:'%'}}}};window.card.hass=window.mockHass;samples.push(performance.now()-t);}
          const originalUpdate=window.card.update.bind(window.card);let updates=0;window.card.update=()=>{updates++;originalUpdate();};
          window.card.hass={...window.mockHass,states:{...window.mockHass.states,'sensor.unrelated':{state:'on',attributes:{}}}};
          return {tiles,elements,alarms:buttons.reduce((n,b)=>n+b.alarms.length,0),build_ms:build,updates_ms:samples,unrelated_updates:updates,unaffected_view_retained:unchangedView._stateCache===unchangedCache,affected_view_updated:window.card.views[0]._stateCache!==changedCache,unaffected_element_retained:window.card.views[0].iv[1]._stateCache===unchangedElement,affected_element_updated:window.card.views[0].iv[0]._stateCache!==changedElement,services:window.calls.length,dom_retained:initial===window.card.views[0].iv[0].n,alarm_active:root.querySelector('.tile').classList.contains('alarm-active')};
        }""")
        assert result["tiles"]==20 and result["elements"]==1000 and result["alarms"]==200,result
        assert result["unrelated_updates"]==0 and result["services"]==0,result
        assert result["dom_retained"] and result["alarm_active"],result
        assert result["unaffected_view_retained"] and result["affected_view_updated"],result
        assert result["unaffected_element_retained"] and result["affected_element_updated"],result
        assert result["build_ms"]<5000 and max(result["updates_ms"])<1000,result
        assert not errors,errors
        # Large single-card workloads; retain the existing maximum per-button stress case.
        result["large_cards"]=page.evaluate("""() => {
          const samples=[];
          for(const count of [20,50,100,200]){
            const buttons=Array.from({length:count},(_,i)=>({id:'large'+i,position:{mode:'auto',w:1,h:1},elements:[{id:'value',type:'sensor',entity:'sensor.large_'+i,position:{x:1,y:1,w:4,h:2}}]}));
            const states={...window.mockHass.states};for(let i=0;i<count;i++)states['sensor.large_'+i]={state:'1',attributes:{}};
            window.card.hass={...window.mockHass,states};
            const t=performance.now();window.card.setConfig({grid:{cols:5,rows:Math.ceil(count/5)},buttons});const build_ms=performance.now()-t;
            const rendered=window.card.shadowRoot.querySelectorAll('.tile').length;
            const u=performance.now();window.card.hass={...window.mockHass,states:{...states,['sensor.large_'+(count-1)]:{state:'2',attributes:{}}}};
            samples.push({count,rendered,build_ms,update_ms:performance.now()-u});
          }
          return samples;
        }""")
        for sample in result["large_cards"]:
            assert sample["rendered"]==sample["count"],sample
        assert not errors,errors
        dest=ROOT/"docs"/"capacity-results.json";dest.write_text(json.dumps(result,indent=2)+"\n")
        print(json.dumps(result,indent=2));browser.close()
if __name__=="__main__":main()
