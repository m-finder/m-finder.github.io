#!/usr/bin/env python3
import calendar
import concurrent.futures
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

import feedparser
import yaml


ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "source" / "_data" / "friends.json"
MAX_BYTES = 4 * 1024 * 1024
SUMMARY_LIMIT = 220
FEED_TYPES = {"application/rss+xml", "application/atom+xml", "application/rdf+xml"}


def web_url(value, base=""):
    if not isinstance(value, str) or not value.strip():
        return ""
    url = urllib.parse.urljoin(base, value.strip())
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme in {"http", "https"} and parsed.hostname and not parsed.username:
        return url
    return ""


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.feeds = []
        self.text = []
        self.ignored = 0

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag == "link" and "alternate" in attributes.get("rel", "").lower().split():
            if attributes.get("type", "").lower().split(";")[0] in FEED_TYPES:
                self.feeds.append(attributes.get("href", ""))
        if tag in {"script", "style", "noscript"}:
            self.ignored += 1
        if tag in {"p", "div", "br", "li", "h1", "h2", "h3", "blockquote"}:
            self.text.append(" ")

    def handle_endtag(self, tag):
        if tag in {"script", "style", "noscript"}:
            self.ignored = max(0, self.ignored - 1)
        if tag in {"p", "div", "li", "blockquote"}:
            self.text.append(" ")

    def handle_data(self, data):
        if not self.ignored:
            self.text.append(data)


def plain_text(value, limit):
    parser = PageParser()
    parser.feed(str(value or ""))
    text = re.sub(r"\s+", " ", "".join(parser.text)).strip()
    return text if len(text) <= limit else text[:limit - 1].rstrip() + "…"


def request(url, previous=None):
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; GiorgioFriends/1.0; +https://m-finder.top/link/)",
        "Accept": "application/atom+xml,application/rss+xml,application/xml,text/xml,text/html;q=0.8,*/*;q=0.5",
    }
    if previous and previous.get("feed") == url:
        if previous.get("etag"):
            headers["If-None-Match"] = previous["etag"]
        if previous.get("modified"):
            headers["If-Modified-Since"] = previous["modified"]
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=12) as response:
            body = response.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise ValueError("订阅内容过大")
            return body, response.url, dict(response.headers.items())
    except urllib.error.HTTPError as error:
        if error.code == 304:
            return None
        raise


def latest_entry(parsed, friend, feed_url):
    candidates = []
    for item in parsed.entries:
        date = item.get("updated_parsed") or item.get("published_parsed")
        link = web_url(item.get("link"), feed_url)
        title = plain_text(item.get("title"), 200)
        if not date or not link or not title:
            continue
        timestamp = calendar.timegm(date)
        content = item.get("summary") or next((part.get("value") for part in item.get("content", []) if part.get("value")), "")
        candidates.append((timestamp, {
            "site": friend["site"],
            "name": friend["name"],
            "avatar": friend["avatar"],
            "title": title,
            "url": link,
            "summary": plain_text(content, SUMMARY_LIMIT),
            "updated": datetime.fromtimestamp(timestamp, timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        }))
    return max(candidates, key=lambda pair: pair[0])[1] if candidates else None


def sync_friend(friend, previous):
    candidates = [friend.get("rss"), previous.get("feed") if previous else None, friend["site"]]
    candidates += [urllib.parse.urljoin(friend["site"].rstrip("/") + "/", path) for path in ("atom.xml", "feed.xml", "rss.xml", "index.xml", "feed/", "rss/")]
    visited = set()
    while candidates:
        url = web_url(candidates.pop(0), friend["site"])
        if not url or url in visited:
            continue
        visited.add(url)
        try:
            response = request(url, previous)
            if response is None:
                print("无更新，跳过：%s" % friend["name"])
                return previous
            body, final_url, headers = response
            parsed = feedparser.parse(body, response_headers={key.lower(): value for key, value in headers.items()})
            if parsed.version:
                entry = latest_entry(parsed, friend, final_url)
                if not entry:
                    print("订阅没有有效更新，跳过：%s" % friend["name"])
                    return previous
                if previous and entry["updated"] < previous.get("updated", ""):
                    return previous
                if previous and all(previous.get(key) == value for key, value in entry.items()):
                    print("无更新，跳过：%s" % friend["name"])
                    return previous
                entry["feed"] = final_url
                normalized = {key.lower(): value for key, value in headers.items()}
                if normalized.get("etag"):
                    entry["etag"] = normalized["etag"]
                if normalized.get("last-modified"):
                    entry["modified"] = normalized["last-modified"]
                print("更新：%s · %s" % (friend["name"], entry["title"]))
                return entry
            if url == friend["site"]:
                parser = PageParser()
                parser.feed(body.decode("utf-8", errors="replace"))
                candidates[0:0] = [web_url(value, final_url) for value in parser.feeds[:3]]
        except Exception:
            continue
    print("抓取失败或未提供 RSS，跳过：%s" % friend["name"])
    return previous


def load_friends(data):
    groups = data if isinstance(data, list) else [data]
    friends = {}
    for group in groups:
        if not isinstance(group, dict) or group.get("rss") is False:
            continue
        for item in group.get("link_list", []):
            if not isinstance(item, dict) or item.get("rss") is False:
                continue
            site = web_url(item.get("link") or item.get("url"))
            if not site:
                continue
            friends[site] = {
                "site": site,
                "name": str(item.get("name") or urllib.parse.urlsplit(site).hostname),
                "avatar": web_url(item.get("avatar"), site),
                "rss": item.get("rss"),
            }
    return list(friends.values())


def main():
    friends = load_friends(yaml.safe_load((ROOT / "source" / "_data" / "link.yml").read_text(encoding="utf-8")))
    saved = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    previous = {entry["site"]: entry for entry in saved.get("entries", [])}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(lambda friend: sync_friend(friend, previous.get(friend["site"])), friends))
    entries = sorted((item for item in results if item), key=lambda item: (item["updated"], item["site"]), reverse=True)
    result = {"entries": entries}
    if result == saved:
        print("朋友圈没有新更新")
        return
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    temporary = CACHE.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(CACHE)
    print("朋友圈已保存，共 %d 个站点，仅更新 %s" % (len(entries), CACHE.relative_to(ROOT)))


if __name__ == "__main__":
    main()
