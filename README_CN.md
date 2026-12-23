<h1 align="center">Vitrine · 玻璃展柜</h1>

<p align="center"><b>把 AI 放进玻璃柜，看它怎么转。</b><br>可以拖动的 3D 展品，里面的算法是真的在运行；还附带制作展品的 Agent 技能。</p>

<p align="center"><a href="https://glassboxlab.github.io/vitrine/?lang=zh"><b>打开画廊</b></a> · <a href="#自己做一个">自己做一个</a> · <a href="README.md">English</a></p>

<p align="center"><a href="https://glassboxlab.github.io/vitrine/?lang=zh"><img src="docs/img/hero.gif" width="100%" alt="四个玻璃展柜：噪声变成爱心、三个优化器滚下曲面、注意力学会该开哪个抽屉、token 落进八个专家水箱"></a></p>

> **预览版。** 还在测试和打磨。如果哪里不对或者卡顿，欢迎[提 issue](https://github.com/glassboxlab/vitrine/issues)，请写上浏览器和设备。

## 画廊

| 展品 | 看什么 | 真正在算什么 |
| --- | --- | --- |
| [**扩散模型：噪声自己走回家**](https://glassboxlab.github.io/vitrine/diffusion.html?lang=zh) | 2400 个随机点变成爱心、绳结或盒子 | 精确的最优去噪器和 DDIM 步骤，没有用神经网络 |
| [**三个优化器，同一座山**](https://glassboxlab.github.io/vitrine/descent.html?lang=zh) | SGD 和 Adam 停在浅谷，Momentum 翻过山脊进了更深的谷 | 论文里的更新公式，梯度精确求导 |
| [**注意力是怎么学会查东西的**](https://glassboxlab.github.io/vitrine/attention.html?lang=zh) | 点「训练」，光束从照向六个抽屉变成只照一个 | 一个注意力头，就在页面里现场训练 |
| [**混合专家模型：活都派给谁？**](https://glassboxlab.github.io/vitrine/moe.html?lang=zh) | 随机门控会偏心，有的专家忙死，有的闲着；打开均衡后水位拉平 | top-k 路由，加上每个专家的偏置调节 |

每个页面都有一段「哪些是真算的」，写明做了哪些简化。数学部分单独放在 [`exhibits/*/math.js`](exhibits)，不含图形代码，并有[测试](test/math.test.mjs)用有限差分、解析解和已知性质来核对。

每个展品就是一个 HTML 文件，中英双语。下载后双击就能打开，上课没网也能用。

## 自己做一个

Vitrine 也是一个 Agent 技能，Claude Code、Codex、Cursor 等能读 `SKILL.md` 的工具都可以用。

```bash
npx skills add glassboxlab/vitrine
```

然后直接说：

> 用 vitrine 展示哈希表是怎么处理冲突的。

> 用 vitrine 展示深层网络的梯度为什么会消失，残差连接改变了什么。

技能会让 Agent 先想清楚「最值得看到的那一件事」，再写数学并测试，最后才搭展柜。里面有一套小的 three.js 组件（玻璃、灯光、光束、标签、控件）、一个打包成单文件的脚本，还有一个录制脚本，可以把展品导出成视频。

## 本地运行

```bash
git clone https://github.com/glassboxlab/vitrine && cd vitrine
npm install
npm test
npm run build    # 生成 docs/*.html
```

## 贡献展品

欢迎提 PR。一个展品需要：一个清楚的看点、一份带测试的 `math.js`、一段诚实的「哪些是真算的」。还没人做的题目：KV cache、投机解码、LoRA、反向传播、RoPE、分词、k-means、傅里叶变换。

## 许可

MIT。使用了 [three.js](https://threejs.org)（MIT）。
