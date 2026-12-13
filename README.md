# 2026 九合一選舉結果

線上看：https://election.sectools.tw/
English: https://election.sectools.tw/en/

22 縣市長得票、六都結果、投票率、差距最小的選區、議員席次、互動地圖與兩個小遊戲。淺色為預設，可切換深色。

## 更新資料

所有數字只存在 `data/results.json`。修改後執行：

```bash
python3 tools/build.py
```

會重新產生：

- `js/data.js`（前端用資料）
- `index.html` 中的 22 張縣市卡片、常見問題、結構化資料（JSON-LD）
- 22 個縣市獨立頁（例如 `taipei/`、`yunlin/`）
- 英文頁 `en/`
- `sitemap.xml`、`robots.txt`
- css/js 的版本參數（避免快取舊檔）

## 資料來源與聲明

- 非官方整理，數字取自中央廣播電臺、中央社、瘋先生之開票統計（2026-11-29）。
- 一切選舉結果以中央選舉委員會公告及法院判決為準。雲林縣、花蓮縣差距極小，依《公職人員選舉罷免法》第 69 條可聲請重新計票。
- 本站不代表任何政黨或候選人。政黨顏色僅依慣用代表色呈現。
- 本站整理之開票數據以 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hant) 授權釋出，轉載請註明出處 election.sectools.tw。
- 地圖圖資：[taiwan-atlas](https://github.com/dkaoster/taiwan-atlas)（政府資料開放授權）。

Made by [sectools.tw](https://sectools.tw)
