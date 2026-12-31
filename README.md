# 仙草共鳴計算器

《斗羅大陸：獵魂世界》仙草共鳴計算器。填入現有的仙草和想做的武魂個數，算出要開自選最少的方案，並畫出每一格要點到幾級。

**線上使用：[0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/)**

**怎麼點、要多少仙草：[仙草共鳴攻略](https://0blxz0.github.io/herb-resonance-planner/guide.html)**

手機和電腦都能用，不用安裝。頁面可以切換成简体（仙草共鸣计算器）。[English below](#english)

![仙草共鳴計算器：左邊選階數、填武魂和仙草，右邊選方案](docs/planner-scale.webp)

## 功能

**算方案**
- 目標可選 4階到 20階，第一頁、第二頁和第三頁一起算。
- 強攻、敏攻、控制、輔助各做幾個可以自己定，也可以只填總數，讓計算器自動搭配。
- 自動搭配時，可以限制每一系最多做幾個。
- 仙草不夠時，會找出大草自選和小草自選開得最少的方案，也能調整先缺哪一種。
- 自選數量一樣時，後兩頁的等級盡量壓低。
- 依共鳴的順序，列出目前最高可做到哪一步，下一步還差多少。

**選方案**
- 一次列出幾個方案，搭配或自選數量各不相同。推薦的方案開最少自選，數量一樣時選各系最平均的。
- 綠色是仙草充足，黃色是需要開自選，紅色是還不夠。
- 可以隱藏自選不足的方案。

**看點法**
- 每個武魂的每一頁都畫成花盤，標出每一格要點到幾級。
- 列出每個武魂要的資質，例如天階上境。
- 整個方案可以一鍵複製成文字。

![仙草共鳴每一頁的點法，標出每一格的等級](docs/boards-hant.webp)

**手機和電腦**
- 右上角可以切換繁體和简体，下次打開會記住。
- 填過的數量只存在你自己的瀏覽器裡，不會傳到別的地方，下次打開還在。

<img src="docs/phone-scale.webp" alt="手機上的方案列表和花盤" width="560">

## 使用方式

打開 [0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/) 就能用。想自己留一份，可以按 **Code → Download ZIP** 下載，解壓縮後用瀏覽器打開 `index.html`。字體來自 Google Fonts，沒有網路時會改用系統字體。

點之前，請先在遊戲裡核對每一格的消耗。

## 計算方式

1. **列出點法。** 先列出第一頁能達到目標的各種仙草組合，再列出第二頁和第三頁能加階的組合，並去掉處處都比別種點法貴的。
2. **找出搭配。** 替每個武魂選一種點法，讓總數不超過現有的仙草；不夠時，讓要開的自選最少。
3. **壓低等級。** 自選數量定下來後，用多出來的仙草把後兩頁的等級降下來。

如果時間到了還沒確認是最省的方案，頁面會直接說明。

後兩頁的規則參考微信小程式「清念算簿」，並用遊戲裡的花盤核對過一部分。第三頁剛開放，消耗和資質還沒有全部核對，點之前請以遊戲內的數字為準。

## 修改

網頁只用 HTML、CSS 和 JavaScript，不需要其他套件。`index.html` 和 `guide.html` 由這些檔案組成：

| 檔案 | 內容 |
|---|---|
| `src/page.html` | 版面、樣式和畫面上的所有內容 |
| `src/guide.html` | 攻略：每一級的消耗，每個階數要多少仙草 |
| `src/solver.js` | 規則和計算 |
| `build.py` | 把上面的檔案合成 `index.html` 和 `guide.html` |
| `herbs/`、`icon/` | 圖片和圖示 |

`src/` 裡的文字是繁體。`src/page.html` 開頭的 `ZH` 會逐字換成简体，所以新加的字如果繁簡不同，要補進它的兩份字表；只有攻略用到的字，補進 `build.py` 的 `MORE`。

改完後用 Python 3 執行：

```powershell
python build.py
```

## English

A herb resonance planner for the PC game 斗羅大陸：獵魂世界. Enter the herbs you own and how many 武魂 you want to build. It finds the plan that opens the fewest 自選 (herb choice boxes) and draws the level for every slot. It covers 4階 to 20階 on all three pages, and shows the highest step you can reach and what the next one still needs. The page is in Traditional Chinese with a switch to Simplified.

Open the [live page](https://0blxz0.github.io/herb-resonance-planner/), or download the repository and open `index.html`; there is nothing to install. The source is in `src/`, and `python build.py` rebuilds the pages. This is an unofficial tool made by a player.
