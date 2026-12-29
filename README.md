# DRC 第 7 课 · 多层设计规则

**通孔碰到金属，就算包围合格吗？** 从八条设计规则中找出两条包围规则和一条布尔规则，再移动同一个通孔，看看三条规则各自检查什么。

**[打开在线课堂](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/)** · [English](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/?lang=en) · [中文讲义](./zh-guide.pdf) · [中文课件](./zh-slides.pdf) · [English guide](./en-guide.pdf) · [English slides](./en-slides.pdf)

[下载完整课程](https://github.com/FanqinZeng/eda-DRC-for-EDA-Lesson7/archive/refs/heads/main.zip) · [中文视频，约 6 分钟](./lesson.mp4) · [中文配音](./zh.mp3) · [English audio](./en.mp3)

**教师资源**　[在线阅读 Skill 手册](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/lesson-skill-kit/) · [查看 7 个 Skill 源文件](./lesson-skill-kit/) · [下载完整 Skill 套件](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/lesson-skill-kit/EDA-Skills.zip)

完整解压后，用浏览器打开 [index.html](./index.html)，保留同目录的音视频。MP4 展示原例。要自己动手，请在网页中直接拖动金色通孔 V 或紫色金属 C。松手后，后续动画、字幕和讲解会按新版图更新。改动后的配音使用系统朗读，设备不支持时可看字幕。

## 课程导航

[01 课程概览](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#overview) · [02 交互视频](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#video) · [03 图文精讲](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#lesson) · [04 算法演示台](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#steps-demo) · [05 自由实验室](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#free-lab)

[06 分级挑战](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#challenges) · [07 在线编程](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#code) · [08 课后自测](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#quiz) · [09 知识总结](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#summary) · [10 资源中心](https://fanqinzeng.github.io/eda-DRC-for-EDA-Lesson7/#resources)

直接进入图文精讲可从头手算。算法演示台可以来回单步，观察伪代码、图形与中间量一起变化。自由实验室能从主课读取当前设计，固定参照，再把结果送回播放器续讲。四级挑战和八题自测单独计分，选错后可以回看相关讲解。课堂笔记与编程草稿保存在本机浏览器中。

## 编程与离线练习

在线课堂首次运行时按需加载本站的 Python 运行时。起始程序故意保留两处待修复的判断。可把自由实验室的输入加入测试。参考程序、练习、原始算例和字幕可在资源中心下载。

在解压后的目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 [本机课程](http://127.0.0.1:8000/) 即可使用浏览器编程环境。也可以用 Python 3.9 或更新版本直接执行 [练习](./coding/practice.py) 与 [参考解](./coding/solution.py)。双击 HTML 时，浏览器会限制编程运行时的加载，其他教学活动可直接使用。

运行环境采用 [Pyodide](./coding/pyodide/README.txt)，附 [MPL 2.0](./coding/pyodide/LICENSE) 与 [CPython 许可](./coding/pyodide/LICENSE-CPython.txt)。

## 动手试一次

1. 从原例进入「课程目录」里的「布尔筛选看重叠」，保持 V 不动。
2. 依次点击「仅相接」「部分重叠」「刚好包围」。每次先猜，布尔筛选会命中吗？第二层金属 M2 的包围检查会通过吗？
3. 打开「逐项复核」，比较重叠面积和四边留量。

<details>
<summary>看结果和原因</summary>

三次重叠面积依次是 0、2、4 平方格。V 始终与第一层金属有面积重叠，所以只有 M2 与 V 重叠面积为零时，布尔筛选才命中。第二次虽然已经盖住一半，包围检查仍失败。第三次完整盖住 V，且四边各留出至少一格，M2 包围才通过。

</details>

## 覆盖面积没变，包围结果会变吗？

原例第 31 步「盖住的面积没变」里，通孔和紫色金属的重叠面积一直是 4。先暂停，猜一猜紫色金属下移一格后，哪一边的留量会减少。跟着标尺读两条底边的纵坐标，再读两条顶边的纵坐标。两次减法的顺序为什么相反？

自己改过版图后，白色虚框 C′ 表示假设位置。点「进阶实验」，看画板上方带入的 V 和 C 左下角坐标。实验从实线位置开始。移动两块图形，核对下方的改动清单，点「用当前结果续讲」听新的覆盖面积和检查结果。撤销可回到进入实验前的版图。

## 两次都盖满四格，哪条边会贴齐？

展开播放区底部的「对照预测」。从 A 开始，固定通孔 V，按白色虚框试移紫色金属 C。答完点「试试对照 B」。这次 V 和 C 一起向上移了十格，芯片边界不动。先判断 C 还能不能向上移，再算虚框的下边和上边各剩几格。这里只比较第二层，第一层仍要单独检查。

两题都答过后，画面并列给出两次试移的坐标和留量。拖动任一图形可以重新出题。点「返回我的进度」可回到进入对照前的画面和作答。原片第 33 步用上下两条约束推导 C 底边的唯一可行位置。

## 用自己的版图出题

点「部分重叠」，再点播放区的「用这组数据出题」。先别移动实线。看白色虚框 C′，分别用 V 的下边减 C′ 的下边、C′ 的上边减 V 的上边。哪一边不足一格？答完点「继续推导」，对照两边的算式。

再试「刚好包围」。如果实线已经合格，虚框会故意试贴一边。把 V 的左下角移到 y = 13，再点「刚好包围」，观察贴边的位置。进阶第一关要求构造 M2 包围失败的例子。表中的实测结果说明工艺是否合格，达成标记说明有没有做到本关要求。

用「跳到预测题」重做任一题，用「撤销」回到上一次版图。点 **English** 切换语言，点 **CC** 显示双语字幕。

教材来自 Yongfu Li 的 [EDA Learning · Multi-layer rule deck](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_drc/module03-01-multi-layer-deck)，原教材采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。FanqinZeng 改编互动演示与讲解。
