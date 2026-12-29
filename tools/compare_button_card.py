"""Compare actual upstream button-card v7.1.1 with the exact FlexButton bundle."""
import json, statistics, hashlib, math
from playwright.sync_api import sync_playwright
from run import serve, ROOT

def stats(samples):
    return {"median_ms":round(statistics.median(samples),3),"p95_ms":round(sorted(samples)[math.ceil(.95*len(samples))-1],3),"samples":len(samples)}

def main():
    report={"button_card_version":"v7.1.1","scope":"mock HA, comparable 10-button / 38-element and 50-button / 190-element repeated workloads, 500 shared states; no menu opening; construction and forced layout, no network/HA transport","sha256":{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in (".benchmark/button-card.js","flexbutton-card.js")},"viewports":{},"stress_viewports":{}}
    with serve() as url,sync_playwright() as p:
        browser=p.chromium.launch()
        report["chromium"]=browser.version
        for groups in (1,5):
          for width in (900,390):
            values={}
            for mode in ("button","flex"):
                page=browser.new_page(viewport={"width":width,"height":850},device_scale_factor=1)
                errors=[]
                page.on("pageerror",lambda e: errors.append(str(e)))
                page.goto(url.replace("harness.html","benchmark.html")+"?mode="+mode)
                page.wait_for_function("window.ready||window.renderErrors.length")
                assert not page.evaluate("window.renderErrors"),page.evaluate("window.renderErrors")
                raw=page.evaluate("(groups)=>window.benchmark(groups)",groups)
                assert not errors,errors
                assert raw["buttons"]==10*groups and raw["elements"]==38*groups and raw["states"]==500,raw
                values[mode]={k:stats(raw[k]) for k in ("init_ms","relevant_ms","unrelated_ms")}
                print(groups,width,mode,json.dumps(values[mode]),flush=True)
                page.close()
            report["viewports" if groups==1 else "stress_viewports"][str(width)]=values
        report["advanced_viewports"]={}
        for width in (900,390):
            page=browser.new_page(viewport={"width":width,"height":850},device_scale_factor=1)
            errors=[];page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(url.replace("harness.html","benchmark.html")+"?mode=flex");page.wait_for_function("window.ready")
            raw=page.evaluate("window.advancedBenchmark()");assert not errors,errors
            report["advanced_viewports"][str(width)]={k:stats(v) if isinstance(v,list) else v for k,v in raw.items()}
            page.close()
        browser.close()
    dest=ROOT/".benchmark/results.json";dest.write_text(json.dumps(report,indent=2))
    print("BENCHMARK_RESULT="+json.dumps(report),flush=True)
if __name__=="__main__":main()
