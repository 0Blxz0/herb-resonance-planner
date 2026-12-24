# 仙草共鳴計算器

《斗羅大陸：獵魂世界》仙草共鳴計算器。填入現有的仙草和想做的武魂個數，算出要開自選最少的方案，並畫出每一格要點到幾級。

**線上使用：[0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/)**

**怎麼點、要多少仙草：[仙草共鳴攻略](https://0blxz0.github.io/herb-resonance-planner/guide.html)**

手機和電腦都能用，不用安裝。頁面可以切換成简体（仙草共鸣计算器）。[English below](#english)

![仙草共鳴計算器：左邊填現有仙草，右邊選方案](docs/planner-hant.webp)

## 功能

**算方案**
- 目標可選 4階、6階、8階和 10階。10階可以只點第一頁，也可以兩頁都點，兩頁都點比較省仙草。
- 強攻、敏攻、控制、輔助各做幾個可以自己定，也可以只填總數，讓計算器自動搭配。
- 仙草不夠時，會找出大草自選和小草自選開得最少的方案，也能調整先缺哪一種。
- 在仙草夠用的前提下，第二頁的等級盡量壓低。

**選方案**
- 一次列出幾個方案，搭配或自選數量各不相同。推薦的方案開最少自選，數量一樣時選各系最平均的。
- 綠色是仙草充足，黃色是需要開自選，紅色是還不夠。
- 可以隱藏自選不足的方案。

**看點法**
- 每個武魂的兩頁都畫成花盤，標出每一格要點到幾級。
- 整個方案可以一鍵複製成文字。

![仙草共鳴兩頁的點法，標出每一格的等級](docs/boards-hant.webp)

**手機和電腦**
- 右上角可以切換繁體和简体，下次打開會記住。
- 填過的數量只存在你自己的瀏覽器裡，不會傳到別的地方，下次打開還在。

<img src="docs/phone-hant.webp" alt="手機上的方案列表和花盤" width="560">

## 使用方式

打開 [0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/) 就能用。想自己留一份，可以按 **Code → Download ZIP** 下載，解壓縮後用瀏覽器打開 `index.html`。字體來自 Google Fonts，沒有網路時會改用系統字體。

點之前，請先在遊戲裡核對每一格的消耗。

## 計算方式

1. **列出點法。** 先列出第一頁能達到目標的各種仙草組合，再列出第二頁能多加 1階或 2階的組合，並去掉處處都比別種點法貴的。
2. **找出搭配。** 替每個武魂選一種點法，讓總數不超過現有的仙草；不夠時，讓要開的自選最少。
3. **壓低等級。** 自選數量定下來後，用多出來的仙草把第二頁的等級降下來。

如果時間到了還沒確認是最省的方案，頁面會直接說明。

點法和微信小程式「清念算簿」比對過，結果一致；搭配規則相同的 194 組測試裡，兩邊要開的自選數量也都一樣。這只代表兩個工具算法相符，不保證包含遊戲裡的每一條規則。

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

## 來源

- 規則來自 [herb-resonance.pages.dev](https://herb-resonance.pages.dev/) 和微信小程式「清念算簿」，每一級的消耗再對照遊戲內的數字。
- 玩家自製，非官方，與遊戲及發行商無關。
- 仙草圖片和遊戲名稱屬於遊戲發行商。

## English

A herb resonance planner for the PC game 斗羅大陸：獵魂世界. Enter the herbs you own and how many 武魂 you want to build. It finds the plan that opens the fewest 自選 (herb choice boxes) and draws the level for every slot. The page is in Traditional Chinese with a switch to Simplified.

Open the [live page](https://0blxz0.github.io/herb-resonance-planner/), or download the repository and open `index.html`; there is nothing to install. The source is in `src/`, and `python build.py` rebuilds the pages. This is an unofficial tool made by a player.
