> 歷史資料：取自 v0.8.1 原 README，未與目前程式逐項核對；現行規則以實作及後續確認為準。

## 存檔與測試

v0.8.1 沿用 v0.7.0 與 v0.8.0 的章節解鎖、對戰存檔、頭像及牌組。已通關的章節可重新閱讀或挑戰。從更早的五關版第一次升級時，會先保留有效的主牌、支援、頭像、音效、配樂和速度設定。新版儲存成功後刪除舊版的五關進度、舊戰局、最佳回合、勝敗統計和歷史文字。此後只在本機保留章節解鎖、當前戰局和設定，不累計勝率或最佳回合。戰鬥紀錄供當次查閱，重新整理後不載入舊文字。成功載入後可離線讀取劇情與單人對戰。

以 Node.js 22 或更新版本執行規則測試。瀏覽器測試使用 Python Playwright 與 Chromium。可用 CHROME 指定執行檔，GAME_URL 指定測試網址。

```sh
node --test tests/*.test.cjs
python -m http.server 8080 --bind 127.0.0.1
# 在另一個終端機執行
python tests/harbor.py
python tests/workshop.py
python tests/chronicle.py
python tests/moon.py
python tests/cards.py
python tests/healing.py
python tests/campaign.py
python tests/peer.py
# 測試機只有本機迴路時，改用本機 ICE 測試設定
LOOPBACK_ICE=1 python tests/peer.py
```

## 本次整理
僅文件變更，未執行遊戲測試。

## 公開端隔離修補
- 更新工作坊測試：玩家端不得出現入口，本機工作坊以獨立網址開啟。
- 尚未執行瀏覽器測試；部署結果需另行確認。
