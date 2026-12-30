"""Produce reproducible screenshots from the mock harness (not actual Home Assistant)."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
@contextmanager
def serve():
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
    thread=Thread(target=server.serve_forever,daemon=True);thread.start()
    try: yield f"http://127.0.0.1:{server.server_port}/tools/harness.html"
    finally: server.shutdown();server.server_close();thread.join()
def screenshots():
    dest=ROOT/"docs/screenshots";dest.mkdir(parents=True,exist_ok=True)
    with serve() as url,sync_playwright() as p:
        browser=p.chromium.launch()
        for theme in ("light","dark"):
            for scene in ("card","editor","marketing"):
                page=browser.new_page(viewport={"width":1200 if scene=="marketing" else 900,"height":630 if scene=="marketing" else 850},device_scale_factor=1)
                page.goto(f"{url}?scene={scene}&theme={theme}");page.wait_for_function("window.ready")
                page.screenshot(path=str(dest/f"{scene}-{theme}.png"),full_page=scene!="marketing",animations="disabled")
                page.close()
            page=browser.new_page(viewport={"width":900,"height":700})
            page.goto(f"{url}?theme={theme}");page.wait_for_function("window.ready")
            page.locator("flexbutton-card .tile").nth(3).locator(".item button").nth(1).click()
            page.locator("flexbutton-card dialog").wait_for(state="visible")
            page.screenshot(path=str(dest/f"dialog-{theme}.png"),animations="disabled");page.close()
        for layout in ["rectangular","honeycomb","honeycomb_big_center","diamond","bento","staggered","hub","orbit","arc","capsule","radial","octagon","chevron","free"]:
            for theme in ("light","dark"):
                page=browser.new_page(viewport={"width":960,"height":1000},device_scale_factor=1)
                page.goto(f"{url}?theme={theme}");page.wait_for_function("window.ready")
                page.evaluate("""layout=>{const buttons=Array.from({length:12},(_,i)=>({...structuredClone(window.demoConfig.buttons[i%4]),id:'gallery'+i,position:{mode:'auto'}}));window.card.setConfig({...window.demoConfig,buttons,layout_preset:layout,outer_layout:layout.startsWith('honeycomb')?'honeycomb':'rectangular',button_size:{},compact_columns:4,compact_honeycomb_columns:4,free_canvas:layout==='free'});}""",layout)
                page.locator("flexbutton-card").screenshot(path=str(dest/f"layout-{layout}-{theme}.png"),animations="disabled");page.close()
        for kind,values in (("style",["glass","shadow","gradient","accent"]),("theme",["ios","minimal","neon","dark","warm"])):
            for value in values:
                page=browser.new_page(viewport={"width":960,"height":800});page.goto(f"{url}?theme=dark");page.wait_for_function("window.ready")
                page.evaluate("d=>window.card.setConfig({...window.demoConfig,design:d})",{kind:value})
                page.locator("flexbutton-card").screenshot(path=str(dest/f"design-{value}.png"),animations="disabled");page.close()
        for layout in ("rectangular","honeycomb","diamond","octagon","chevron"):
            page=browser.new_page(viewport={"width":900,"height":850});page.goto(f"{url}?theme=dark");page.wait_for_function("window.ready")
            page.evaluate("""layout=>{const cfg=structuredClone(window.demoConfig);cfg.layout_preset=layout;cfg.outer_layout=layout===\'honeycomb\'?\'honeycomb\':\'rectangular\';cfg.button_size={};cfg.compact_columns=3;cfg.buttons[2].alarms[0].show=\'frame_text_icon\';cfg.buttons[2].alarms[0].effect=\'frame\';window.card.setConfig(cfg);}""",layout)
            page.wait_for_function("() => !!window.card.shadowRoot.querySelector(\'.fb-alarm-frame.on path[d]\')")
            page.locator("flexbutton-card").screenshot(path=str(dest/f"alarm-frame-{layout}.png"),animations="allow");page.close()
        for lang in ("de","en","es","it"):
            page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
            page.goto(f"{url}?scene=editor&theme=dark&lang={lang}");page.wait_for_function("window.ready")
            page.screenshot(path=str(dest/f"editor-mobile-{lang}.png"),full_page=True,animations="disabled");page.close()
        browser.close()
if __name__=="__main__":screenshots()
