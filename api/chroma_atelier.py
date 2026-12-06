"""Small deterministic JSON API for Chroma Atelier. All core color work also runs locally in JavaScript."""
import json
from http.server import BaseHTTPRequestHandler
from python_chroma.color_science import hex_to_rgb, rgb_to_oklch, contrast_ratio, apca_lc
from python_chroma.harmony_moodboard_engine import harmony_hues, moodboard_layout

def response(payload, status=200):
    return status, {"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"Content-Type"}, json.dumps(payload,separators=(",",":"))

def dispatch(method, body):
    action=body.get("action","health")
    if method=="GET" or action=="health": return response({"ok":True,"service":"chroma-atelier-api","version":"1.0.0"})
    if action=="convert":
        rgb=hex_to_rgb(body["hex"])
        return response({"hex":body["hex"].upper(),"rgb":rgb,"oklch":rgb_to_oklch(rgb)})
    if action=="contrast":
        fg,bg=body["foreground"],body["background"]
        return response({"ratio":contrast_ratio(fg,bg),"apcaLc":apca_lc(fg,bg)})
    if action=="harmony":
        return response({"hues":harmony_hues(float(body.get("hue",0)),body.get("mode","analogous"),float(body.get("spread",28)))})
    if action=="moodboard":
        return response({"items":moodboard_layout(body.get("items",[]),float(body.get("width",1200)),float(body.get("gap",18)),int(body.get("columns",4)))})
    return response({"error":"Unsupported action","supported":["health","convert","contrast","harmony","moodboard"]},400)

class handler(BaseHTTPRequestHandler):
    def _send(self, result):
        status,headers,payload=result
        self.send_response(status)
        for key,value in headers.items():self.send_header(key,value)
        self.end_headers()
        self.wfile.write(payload.encode("utf-8"))
    def do_OPTIONS(self): self._send(response({}))
    def do_GET(self): self._send(dispatch("GET",{}))
    def do_POST(self):
        try:
            length=int(self.headers.get("Content-Length","0"))
            if length>1_000_000: self._send(response({"error":"Request too large"},413));return
            body=json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(body,dict):raise ValueError("Expected a JSON object")
            self._send(dispatch("POST",body))
        except (ValueError,KeyError,TypeError,json.JSONDecodeError) as exc:
            self._send(response({"error":str(exc)},400))
    def log_message(self, *_): pass
