# 星界編年史｜Astral Chronicle

原創日系奇幻卡牌戰鬥遊戲，第一階段為可直接在瀏覽器遊玩的單機原型。

## 第一階段內容

- 繁體中文介面，手機優先設計
- SP 資源與卡牌召喚
- 單位依速度由高至低決定行動順序
- 單位自動攻擊敵方目前 HP 最低的目標
- 敵方簡易召喚 AI
- HP、傷害、倒下、勝敗判定與戰鬥紀錄
- 重新開始戰鬥

## 遊玩方式

部署到 GitHub Pages 後，使用手機或電腦瀏覽器開啟網站即可。遊戲目前不需要伺服器、帳號或網路連線來進行戰鬥（首次載入網頁需要網路）。

## GitHub Pages 部署

1. 開啟 Repository 的 **Settings → Pages**。
2. 在 **Build and deployment → Source** 選擇 **GitHub Actions**。
3. 推送到 `main` 分支後，Actions 會自動部署。
4. 網站網址通常為 `https://youck405-create.github.io/astral-chronicle/`。

## 專案結構

```
.
├── .github/workflows/deploy.yml
├── index.html
├── style.css
├── game.js
├── manifest.webmanifest
├── README.md
└── LICENSE
```

## 後續規劃

- 隊伍與卡組編輯
- 卡牌技能與觸發條件
- 前後排與陣型
- 關卡、劇情與 Boss
- 本機存檔
- 原創卡牌插畫與音效

## 授權

本專案程式碼採 MIT License。遊戲名稱、世界觀、角色與美術素材仍以專案實際聲明為準。

## 部署狀態
GitHub Pages 使用 GitHub Actions 部署；每次更新 main 分支會自動重新部署。
