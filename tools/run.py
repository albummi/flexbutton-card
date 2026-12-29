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
        for layout in ('rectangular','honeycomb','honeycomb_big_center','diamond','bento','staggered','hub','orbit','arc','capsule','radial','free'):
            for theme in ('light','dark'):
                page=browser.new_page(viewport={'width':900,'height':1000},device_scale_factor=1)
                page.goto(f'{url}?theme={theme}');page.wait_for_function('window.ready')
                page.evaluate('''kind=>{const c=structuredClone(window.demoConfig);c.layout_preset=kind;c.outer_layout=kind.startsWith('honeycomb')?'honeycomb':'rectangular';c.button_size={};c.compact_columns=4;c.free_canvas=kind==='free';window.card.setConfig(c);}''',layout)
                page.screenshot(path=str(dest/f'layout-{layout}-{theme}.png'),full_page=True,animations='disabled');page.close()
        browser.close()
if __name__=="__main__":screenshots()
