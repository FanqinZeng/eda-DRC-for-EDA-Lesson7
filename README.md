# DRC 第 7 课 · 多层设计规则

**通孔碰到金属，就算包围合格吗？** 从八条设计规则中找出两条包围规则和一条布尔规则，再移动同一个通孔，看看三条规则各自检查什么。

[下载完整课程](https://github.com/FanqinZeng/eda-DRC-for-EDA-Lesson7/archive/refs/heads/main.zip) · [中文视频，约 6 分钟](./lesson.mp4) · [中文配音](./zh.mp3) · [English audio](./en.mp3)

完整解压后，用浏览器打开 [index.html](./index.html)，保留同目录的音视频。MP4 展示原例。要自己动手，请在网页中直接拖动金色通孔 V 或紫色金属 C。松手后，后续动画、字幕和讲解会按新版图更新。改动后的配音使用系统朗读，设备不支持时可看字幕。

## 动手试一次

1. 从原例进入「课程目录」里的「布尔筛选看重叠」，保持 V 不动。
2. 依次点击「仅相接」「部分重叠」「刚好包围」。每次先猜，布尔筛选会命中吗？第二层金属 M2 的包围检查会通过吗？
3. 打开「逐项复核」，比较重叠面积和四边留量。

<details>
<summary>看结果和原因</summary>

三次重叠面积依次是 0、2、4 平方格。V 始终与第一层金属有面积重叠，所以只有 M2 与 V 重叠面积为零时，布尔筛选才命中。第二次虽然已经盖住一半，包围检查仍失败。第三次完整盖住 V，且四边各留出至少一格，M2 包围才通过。

</details>

用「跳到预测题」重做任一题，用「撤销」回到上一次版图。点 **English** 切换语言，点 **CC** 显示双语字幕。

教材来自 Yongfu Li 的 [EDA Learning · Multi-layer rule deck](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_drc/module03-01-multi-layer-deck)，原教材采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。FanqinZeng 改编互动演示与讲解。
