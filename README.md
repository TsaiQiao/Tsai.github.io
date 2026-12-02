# 未定型星體｜畢業作品展示平台

亞洲大學數位媒體設計學系 112 級畢業作品展示網站。
使用原生 HTML、CSS、JavaScript 製作，透過 GitHub Pages 發布。

## 目前進度

- [x] 階段 1：HTML＋CSS 靜態版型（電腦版 1440px）、分類列捲動定位、按鈕與文字動畫、回到頂部
- [x] 階段 2：`data/projects.json` 自動產生卡片、輪播播放 YouTube、彈出式作品介紹
- [ ] 階段 3：手機版（390px）、放入正式圖片、各裝置測試
- [ ] 階段 4：GitHub Pages 發布、新增作品說明

## 資料夾結構

```
graduation-website/
├─ index.html        網頁結構
├─ css/style.css     版面與動畫
├─ js/script.js      互動功能
├─ data/             作品資料（階段 2 加入 projects.json）
├─ images/           圖片（hero.jpg 為主視覺）
└─ README.md
```

## 如何在自己電腦上預覽

網站會讀取 `data/projects.json`，**直接點兩下 index.html 會讀不到資料**，YouTube 也無法播放。請用以下方式開啟：

1. 用 VS Code 開啟整個 `graduation-website` 資料夾。
2. 安裝擴充功能 **Live Server**（作者 Ritwick Dey）。
3. 在 `index.html` 上按右鍵 →「Open with Live Server」。

## 新增一件作品

1. 把封面圖（16:9，建議 1280×720 JPG）放進 `images/`。動畫沒有放封面時，會自動使用 YouTube 縮圖。
2. 打開 `data/projects.json`，複製一筆資料，改成新作品內容：

```json
{
  "id": "game-04",
  "title": "作品名稱",
  "author": ["組員一", "組員二"],
  "category": "game",
  "description": "作品簡介",
  "controls": "WASD 移動、空白鍵跳躍",
  "cover": "images/game-04.jpg",
  "url": "https://帳號.itch.io/遊戲名稱",
  "platform": "PC / itch.io",
  "year": 2026
}
```

| 欄位 | 說明 |
|---|---|
| id | 不重複的代號 |
| category | `animation`（動畫）或 `game`（遊戲） |
| author | 組員名字，用 `["A", "B"]` 格式 |
| controls | 遊戲操作，只有遊戲需要 |
| cover | 封面圖路徑，可留空 `""` |
| url | 動畫放 YouTube 網址、遊戲放 itch.io 網址 |
| featured | 動畫才用，填 `true` 的那一部會放在輪播最前面 |

注意：每筆資料之間要用逗號 `,` 分隔，最後一筆後面不能有逗號。
