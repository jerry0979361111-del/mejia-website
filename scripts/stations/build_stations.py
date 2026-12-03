"""建案頁「周邊交通」用的車站資料（OpenStreetMap，經 Overpass 下載）。

產生 src/data/stations.json（只在建置時使用，不會傳到瀏覽器）：
  火車／地鐵站（railway=station）、電車／輕軌站（railway=tram_stop 或 station=light_rail）、渡輪碼頭（amenity=ferry_terminal）
用法：python3 scripts/stations/build_stations.py
"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/data/stations.json"
ENDPOINTS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter"]
CITIES = {  # S, W, N, E（與 scripts/schools 相同範圍）
    "sydney": (-34.2, 150.6, -33.5, 151.4),
    "melbourne": (-38.2, 144.6, -37.5, 145.4),
    "brisbane": (-27.75, 152.75, -27.2, 153.25),
    "goldcoast": (-28.25, 153.15, -27.75, 153.55),
}


def overpass(query):
    for attempt in range(5):
        for ep in ENDPOINTS:
            try:
                data = urllib.parse.urlencode({"data": query}).encode()
                with urllib.request.urlopen(urllib.request.Request(ep, data=data, headers={"User-Agent": "MejiaWebsite/1.0"}), timeout=180) as r:
                    return json.load(r)["elements"]
            except Exception as e:  # noqa: BLE001
                print("  重試：", ep, e, file=sys.stderr)
        time.sleep(10 * (attempt + 1))
    raise RuntimeError("Overpass 多次失敗")


def main():
    out, seen = [], set()
    for city, (s, w, n, e) in CITIES.items():
        bbox = f"{s},{w},{n},{e}"
        q = (f'[out:json][timeout:120];('
             f'nwr["railway"="station"]["name"]({bbox});'
             f'node["railway"="tram_stop"]["name"]({bbox});'
             f'nwr["amenity"="ferry_terminal"]["name"]({bbox});'
             f');out center tags;')
        els = overpass(q)
        n_before = len(out)
        for el in els:
            t = el.get("tags", {})
            lat = el.get("lat") or el.get("center", {}).get("lat")
            lon = el.get("lon") or el.get("center", {}).get("lon")
            if lat is None or lon is None:
                continue
            if t.get("amenity") == "ferry_terminal":
                kind = "ferry"
            elif t.get("railway") == "tram_stop" or t.get("station") in ("light_rail", "tram") or t.get("light_rail") == "yes":
                kind = "tram"
            else:
                kind = "train"
            name = t.get("name", "").strip()
            key = (kind, name, round(lat, 3), round(lon, 3))
            if not name or key in seen:
                continue
            seen.add(key)
            out.append({"k": kind, "name": name, "geo": [round(lat, 5), round(lon, 5)]})
        print(f"{city}: {len(out) - n_before}")
        time.sleep(3)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print("寫入", OUT, len(out))


if __name__ == "__main__":
    main()
