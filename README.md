# 东周列国志 · 天下

以《东周列国志》为题材的单机安卓策略游戏。择一国而起，行内政、征甲兵、点将才、修外交，会盟诸侯、问鼎中原，最终兼并列国、一统天下。

人物、城邑、事件均取自《东周列国志》：晋文公、管仲、先轸、孙武、伍子胥、范蠡、百里奚、子产、烛之武、养由基、乐毅等近七十人；绛、曲沃、临淄、郢、姑苏、会稽、洛邑、虎牢、上阳、虞等二十八城。

## 下载

- 安装包：[Releases](https://github.com/haoliying/dongzhou-lieguozhi/releases/latest) 中的 `dongzhou-lieguozhi-1.0.apk`
- 系统要求：Android 5.0 及以上，竖屏，完全离线
- 安装时需允许“未知来源应用”

## 玩法

- **择国**：十八路诸侯各有城池、兵力、钱粮与人才，难度不同。
- **内政**：开垦、工商、筑城、赈济、赏赐，提升农田、商业、城防与忠诚。
- **军备**：征兵、整编，钱粮与民心制约出兵规模。
- **武将**：统率、武力、智力、政治四项属性，附带“霸业”“诡道”“谋主”“忠义”等特性；忠诚过低可能叛逃。
- **出征**：沿邻接道路进攻，四回合自动结算，含统率比拼、单挑、攻防技能、城防、民心与随机浮动；破城后守将或擒或逃或殁。
- **计略**：离间、谣言、火攻、断粮等，消耗金而动摇敌城。
- **外交**：赠金、结盟、朝贡周室、会盟诸侯；声望足够可称霸。
- **纪事**：列国排行、战报与大事记，随时存档、读档、重开。
- **结局**：尽取天下城池则一统；失尽本土则亡国。

每回合玩家行动后点“结束回合”，列国 AI 自行生产、内政、招降与攻伐。

## 截图

| | |
|---|---|
| ![标题](screenshots/01_title.png) | ![择国](screenshots/02_select.png) |
| ![舆图](screenshots/03_map.png) | ![战报](screenshots/07_battle.png) |
| ![武将](screenshots/15_generals.png) | ![外交](screenshots/17_diplomacy.png) |

![纪事](screenshots/19_log.png)

## 源码结构

```
game/                 HTML5 游戏本体（Canvas 舆图 + 原生 JS）
  index.html
  style.css
  data.js             列国、城邑、道路、武将、技能、事件
  game.js             新局、生产、战斗、单挑、AI、计略、外交、存档、渲染
android/              WebView 壳工程（无 Gradle）
  AndroidManifest.xml
  src/com/qoder/dongzhou/MainActivity.java
  res/                图标、应用名、主题
  build.sh            手工构建脚本
screenshots/          实机截图
```

## 构建

需要 JDK 8+、Android SDK（`platforms/android-34`、`build-tools/34.0.0`）与 `zip`。

```bash
export ANDROID_SDK_ROOT=/path/to/android-sdk
android/build.sh
```

脚本依次执行 `aapt2 compile/link`、`javac`、`d8`、`zipalign`、`apksigner`，产物为 `android/build/dongzhou-lieguozhi.apk`。首次构建会自动生成调试签名。

## 说明

- 游戏为单机离线运行，存档写入 WebView 的 localStorage（键名 `dzlzz.save.v1`），卸载应用即清除。
- 时代背景取周襄王二十年（前 632 年）列国并峙之势，人物与事件则采自全书，属游戏化演绎，不作严格编年。
- 本项目仅供学习与交流。
