# 仙草共鸣计算器

《斗罗大陆：猎魂世界》仙草共鸣计算器。填入现有的仙草和想做的武魂个数，算出要开自选最少的方案，并画出每一格要点到几级。

**在线使用：[0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/)**

*A herb resonance planner for the PC game 斗罗大陆：猎魂世界. The page is in Chinese: Traditional by default, with a switch to Simplified.*

![The planner: herbs you own on the left, plans to choose from on the right](docs/planner-hant.webp)

## 中文简介

玩家自制，非官方。

- 目标可选 4阶、6阶、8阶和 10阶，10阶可以只点第一页，也可以两页都点。
- 各系数量可以自己定，也可以自动搭配，并给出几个方案供选择。
- 每个武魂的两页都画成花盘，标出每一格要点到几级。
- 打开上面的网址就能用，手机和电脑都可以；也可以下载后用浏览器打开 `index.html`。
- 不清楚怎么点，可以看[仙草共鸣攻略](https://0blxz0.github.io/herb-resonance-planner/guide.html)。
- 默认显示繁体，右上角可以切换成简体，下次打开会记住。

使用仙草之前，请先在游戏里核对每一格的消耗。

## Features

**Planning**
- Goals of 4阶, 6阶, 8阶 and 10阶. For 10阶 you can use the first page only, or both pages, which needs fewer herbs.
- Set how many 强攻, 敏攻, 控制 and 辅助 you want, or give a total and let the planner pick the split.
- When herbs run short, it looks for the plan that opens the fewest 大草自选 and 小草自选. You can change which herb should run short first.
- Second-page levels are kept as low as your herbs allow.

**Choosing a plan**
- Lists several plans, with different splits or different 自选. The recommended one opens the fewest, and of those it takes the most even split.
- Green means you have enough herbs, yellow means you need to open 自选, and red means you are still short.
- A switch hides the plans your 自选 can't cover.

**Seeing where the herbs go**
- Every 武魂 gets a drawn board for each page, with the level for each slot.
- One button copies the whole plan as tidy text.

![Boards showing the level for each slot](docs/boards-hant.webp)

**Phone and desktop**
- Switch between 繁體 and 简体 at the top right. Your choice is remembered.
- Works on both, down to 320 px wide.
- Your numbers are saved in your own browser and are there when you come back. They are not sent anywhere.

<img src="docs/phone-hant.webp" alt="The plan list and a board on a phone" width="560">

## Run it

Open [0blxz0.github.io/herb-resonance-planner](https://0blxz0.github.io/herb-resonance-planner/). To use your own copy instead, download the repository (**Code → Download ZIP**), unzip it and open `index.html` in a browser. There is nothing to install. The fonts load from Google Fonts; without a connection your system fonts are used.

## Change it

The page is plain HTML, CSS and JavaScript with no dependencies. `index.html` and `guide.html` are built from these files:

| File | What it holds |
|---|---|
| `src/page.html` | Layout, styles and everything on screen |
| `src/guide.html` | The guide: level costs and how many herbs each stage takes |
| `src/solver.js` | The rules and the search for the best plan |
| `build.py` | Puts them together into `index.html` and `guide.html` |
| `herbs/` | Pictures |

The text in `src/` is Traditional Chinese. `ZH` at the top of `src/page.html` turns it into Simplified one character at a time, so a new character that differs needs adding to its two lists, or to `MORE` in `build.py` if only the guide uses it.

After an edit, run this with Python 3:

```powershell
python build.py
```

## How it works

1. **List the builds.** For each goal, the solver lists the herb combinations that reach it on the first page, and those that add one or two stages on the second. It drops any that cost more than another in every way.
2. **Search the combinations.** It picks a build for each 武魂 so that the total stays within your herbs, or goes over by as few 自选 as possible.
3. **Lower the levels.** With the 自选 count fixed, it uses spare herbs to bring the second-page levels down.

The search runs in Web Workers, so the page stays responsive. If time runs out before a plan is confirmed as the cheapest, the page says so.

The builds were compared with those of the WeChat mini program 清念算簿 and matched. In 194 test cases with the same split rules, both needed the same number of 自选. That shows the two agree, not that either has every rule of the game, so check the cost of each slot in the game before you spend herbs.

## Credits

- The rules come from [herb-resonance.pages.dev](https://herb-resonance.pages.dev/) and the WeChat mini program 清念算簿, plus level costs read in the game.
- This is an unofficial tool made by a player. It is not connected with the game or its publisher.
- The herb pictures and game names belong to the game's publisher.
