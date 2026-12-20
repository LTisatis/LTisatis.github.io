---
title: "译文｜随机梯度下降的渐近分析"
published: 2026-12-20
description: "学习率很小时，随机梯度下降沿着怎样的轨迹前进？Francis Bach 用梯度流描述初始条件的影响如何消退，再用线性随机微分方程刻画沿途的波动，并据此分析迭代平均和小批量训练。"
tags: [机器学习, 随机梯度下降, 优化, 随机微分方程]
category: 技术译文
lang: zh-CN
draft: false
---

> 本文译自 Francis Bach 于 2026 年 12 月 6 日发表的 [Asymptotic analyses of stochastic gradient descent](https://francisbach.com/asymptotic-analyses-of-sgd/)。下文的“我”指原作者。三幅图取自原文截图，均为静态画面。文献编号沿用原文，文末附证明。

关于随机梯度下降（SGD），现有的分析方法多得数不清。无论目标函数是凸的还是非凸的，算法是否加速，采用欧氏几何还是其他几何结构，是否使用预条件，都有相应的分析。至于步长如何衰减，变化就更是无穷无尽了。

渐近标度律曾经有很长一段时间不太受人待见，最近却又成了研究热点（参见我此前写的三篇博文及其中的参考文献）。这类研究大多假设目标函数是二次函数。有些模型极其简单（会不会太简单了？），比如下文要详细讨论的梯度加性噪声模型。另一些稍微复杂些，比如可能带有乘性噪声的最小均方算法 [24]。超出二次函数范围的结果还很少。我们最近受文本数据启发，在一组较为严格的条件下，得到了交叉熵损失的标度律 [13]。

这篇文章想介绍一下，研究者已经怎样用渐近方法分析 SGD。

## 从二次函数中能看出什么？

先看最简单的情形。我们要最小化二次函数 $F:\mathbb R^d\to\mathbb R$。每次计算梯度，得到的值都叠加了一项噪声，噪声的分布与求梯度的位置无关。也就是说，在迭代点 $x_{k-1}$ 处，我们得到的是 $F'(x_{k-1})+\varepsilon_k$。其中，$(\varepsilon_k)_{k\ge 1}$ 是一列相互独立的 $d$ 维随机向量，均值为零，协方差矩阵为 $\Sigma$。为简化后面的计算，假设 $\Sigma$ 与 $F$ 的海森矩阵 $H$ 可交换，即 $\Sigma H=H\Sigma$。

设 $x_\ast\in\mathbb R^d$ 是 $F$ 的一个极小点。本文主要讨论固定步长 $\gamma$ 的情形。迭代公式为

$$
\begin{aligned}
x_k&=x_{k-1}-\gamma\big(F'(x_{k-1})+\varepsilon_k\big)\\
&=x_{k-1}-\gamma\big(H(x_{k-1}-x_\ast)+\varepsilon_k\big).
\end{aligned}
$$

把递推式逐步展开，就得到

$$
x_k-x_\ast=(I-\gamma H)^k(x_0-x_\ast)
-\sum_{i=1}^k(I-\gamma H)^{k-i}\gamma\varepsilon_i.
$$

因此，$\mathbb E[x_k-x_\ast]=(I-\gamma H)^k(x_0-x_\ast)$，恰好等于普通梯度下降的迭代点与 $x_\ast$ 之差。暂且允许我把矩阵写成分式，协方差就可以写成

$$
\begin{aligned}
\operatorname{cov}(x_k)
&=\gamma^2\Sigma\sum_{j=0}^{k-1}(I-\gamma H)^{2j}\\
&=\frac{\gamma}{2}\frac{I-(I-\gamma H)^{2k}}{I-\gamma H/2}
H^{-1/2}\Sigma H^{-1/2}.
\end{aligned}
$$

令 $L=\lambda_{\max}(H)$。如果 $H$ 可逆且 $0<\gamma<2/L$，就有 $\|I-\gamma H\|_{\mathrm{op}}<1$。这时我们可以把两种效应严格分开。在实际运行中，也能观察到相应的两个阶段。

1. **初始条件的影响逐渐消退。** SGD 迭代点的期望恰好沿着普通梯度下降的轨迹趋向 $x_\ast$。
2. **噪声仍有残留。** 我们能写出残余噪声协方差矩阵的闭式表达式。在上述矩阵可交换的条件下，当 $\gamma$ 趋于零时，稳态协方差渐近等价于 $\gamma C$，其中 $C=\tfrac12 H^{-1/2}\Sigma H^{-1/2}$。对任意 $\gamma\in(0,2/L)$，也有一般公式可用。

进一步说，当 $\gamma$ 趋于零时，由中心极限定理可知，平稳分布可以用均值为 $x_\ast$、协方差矩阵为 $\gamma C$ 的高斯分布近似（见 [8] 和 [1] 第二部分第 4.6 节）。下图给出了一个例子。

![左图展示从初始点出发的 SGD 轨迹，右图展示偏差平方与方差随迭代次数的变化](/images/asymptotic-analyses-of-sgd/bias.png)

*图 1　SGD 在二次函数上的两个阶段。红线表示偏差平方 $B_k=\|(I-\gamma H)^k(x_0-x_\ast)\|^2$，蓝线表示方差 $V_k=\operatorname{tr}(\operatorname{cov}(x_k))$。*

本文要回答的核心问题是，**离开上面这个最简单的二次函数模型，我们还能对固定步长 SGD 的渐近行为作出哪些定量判断？**

研究者已经从几个角度着手，有人放宽了加性噪声的假设，也有人专门研究平稳分布。我先回顾这些工作，然后再描述一般非二次函数上 SGD 的整条轨迹。

### 如果噪声不只是加性的

我在以前的一篇博文里提到过，对于预测函数按参数线性表示的最小二乘回归，也就是所谓的最小均方问题，梯度噪声并非纯粹的加性噪声 [24]。我们仍然可以用线性代数求出收敛速度和最大允许步长，只是这次要对误差的二阶矩建立递推关系。

$$
\mathbb E[(x_k-x_\ast)(x_k-x_\ast)^\top].
$$

一般来说，这需要知道输入特征的四阶矩。加上一些简化假设，结论就能写得更简洁。我很喜欢 Alexandre Défossez 在我们合写的论文 [18] 中发现的一个结果。输入特征归一化后，收敛所需的步长条件从 $\gamma<2/\lambda_{\max}(H)$ 变成了 $\gamma<2/\operatorname{tr}(H)$。也就是说，SGD 对步长的限制更严。

总的来说，我们依然能把初始条件的影响和残余噪声分开。不过，目标函数依然是二次函数。

接下来，我们将走出最小二乘的范围，但大部分时间仍待在相对“简单”的凸优化世界里。在这里，梯度下降通常能收敛到目标函数 $F$ 的全局最优点。为了再简化一些，我们还假设 $F$ 强凸。带正则化的逻辑回归，以及输入特征协方差矩阵可逆的最小二乘回归，都是例子。即便如此，我们仍能得到一些有意思的渐近结论。

### 平稳分布

只要固定步长足够小，就可以证明迭代点的分布会收敛到某个平稳分布。它通常并非高斯分布。其实弱得多的假设就足以保证这种收敛，不过这不是本文的主题。记平稳分布的均值为 $\mu_\gamma$，协方差矩阵为 $C_\gamma$。当 $\gamma$ 趋于零时，我们可以分析这两个量 [23]。

具体来说，均值有如下渐近展开。

$$
\mu_\gamma=x_\ast+\gamma\Delta+o(\gamma).
$$

因此，很适合用理查森外推法来消去一阶偏差。协方差矩阵的展开与前面简单的最小二乘情形相同，只需把 $\Sigma$ 换成最优点 $x_\ast$ 处随机梯度的协方差。这些分析虽然精确刻画了极限行为，却没有涉及迭代初期的过渡阶段。

这类分析还可以推广到非凸情形，文献 [25] 就是一项很精彩的研究。

### 同时考察步长和迭代次数

假设我们事先知道算法总共要运行 $K$ 步。随着 $K$ 增大，调整步长 $\gamma$，使 $\gamma K$ 趋于一个常数。这时，我们可以在渐近意义下把轨迹分解为两项。这正是本文的主题。

我想介绍最简单的一种分析方法。有意思的是，它在历史上也属于最早出现的那批方法。我们先用常微分方程（ODE）描述的梯度流近似 SGD 的轨迹，再用线性随机微分方程（SDE）刻画轨迹周围的随机波动。

本文有三个目标。先在最简单的强凸情形下介绍这两种近似，再谈谈经典的推广，尤其是非凸情形，最后展示怎样用这套方法分析 SGD 的简单变体。本文只讨论迭代平均。

**为什么值得研究？** 这个简单模型有助于我们理解加速、镜像下降、最速下降、迭代平均等改动，也能用来比较初始条件的影响和噪声的影响。以后的博文或许会谈到这些问题。这里的关键在于，我们可以直接计算极限，不必只靠误差界来分析。

**它有哪些不足？** 这些结果适用于小步长，实践中我们却希望步长尽可能大。最近关于“稳定性边缘”的研究甚至考虑了非常大的步长 [26]。此外，这套方法也解释不了某些现象，下文的小批量训练就是一例。要突破这些限制，可以考虑高阶“修正”方程 [4]，或我在之前的博文中介绍过的连续化加速方法 [14]。

下面来看具体细节。


## 问题设定

从某个 $x_0\in\mathbb R^d$ 出发，考虑 SGD 的递推式

$$
x_k=x_{k-1}-\gamma f'(x_{k-1},c_k).
$$

其中，$f:\mathbb R^d\times\mathcal C\to\mathbb R$ 是给定的确定性函数，$(c_k)_{k\ge 1}$ 是一列独立同分布的随机变量。本文只对 $x$ 求梯度。

对每个 $c\in\mathcal C$，函数 $f(\cdot,c):\mathbb R^d\to\mathbb R$ 都是凸函数，且满足 $L$-光滑条件，即梯度的利普希茨常数不超过 $L$。令 $F(x)=\mathbb E[f(x,c)]$，那么 $F$ 也一定是凸的、$L$-光滑的。为简单起见，我们进一步假设它强凸。步长 $\gamma>0$ 在同一次运行中保持不变，但可以取决于总迭代次数。也就是说，如果算法运行 $K$ 步后停止，我们可以根据 $K$ 来选择 $\gamma$。

**关于符号。** 这篇文章沿用优化领域的习惯，用 $x$ 表示迭代点，另用 $c$ 表示数据。在我的许多论文和书 [31] 里，我用 $\theta$ 表示迭代点，用 $x,y,z$ 表示数据，这在机器学习和统计学里更常见。

这次换个写法，主要是因为希腊字母的大写形式用起来不太方便。不过，有一点我坚持到底，绝不用 $n$ 表示迭代变量的维数。这个字母要留给观测数。我可是有原则的（至少我努力做到这一点）！

## 确定性情形

先假设所有的 $f(\cdot,c)$ 都等于 $F$。这时就得到了梯度下降（GD）的递推式。

$$
x_k=x_{k-1}-\gamma F'(x_{k-1}).
$$

> 译注：原文此式写作 $F(x_{k-1})$。根据上文的 SGD 递推式和下文的梯度流方程，这里补上了表示梯度的撇号。

考虑梯度流（GF）

$$
dX_t=-F'(X_t)\,dt.
$$

第 $k$ 次迭代自然对应时刻 $t_k=\gamma k$。注意，时间有量纲，它与步长的量纲相同，因而也与海森矩阵的逆同量纲。迭代次数则是无量纲的。

由此可见，梯度下降恰好是对梯度流做欧拉离散化的结果。通常我们用梯度下降来近似梯度流，这里要反过来，借助梯度流研究梯度下降。别忘了，最终目标是找到全局极小点。

### 凸函数的近似误差

对于 $L$-光滑的凸函数，我们可以证明下式。文末给出了一个初等证明。

$$
\sup_{0\le k\le K}\|x_k-X_{\gamma k}\|
\le \frac{K(\gamma L)^2}{2}\frac{\|F'(x_0)\|}{L}.
$$

因此，当 $\gamma L$ 趋于零、$K$ 趋于无穷时，只要 $(\gamma L)^2K$ 也趋于零，从第 0 步到第 $K$ 步，梯度流就能很好地近似梯度下降。

特别地，当 $\gamma LK$ 趋于一个常数时，误差以 $1/K$ 的速度趋于零。这里不需要强凸性，因为我们只关心梯度流能否近似梯度下降，还没有讨论它们是否收敛到全局最优点。

### 函数可能非凸时的近似误差

如果只假设光滑性，去掉凸性假设，误差界里就会多出一个指数因子。

$$
\sup_{0\le k\le K}\|x_k-X_{\gamma k}\|
\le e^{\gamma LK}\frac{K(\gamma L)^2}{2}
\frac{\|F'(x_0)\|}{L}.
$$

由于多了这个指数因子，为保证近似效果，我们在这里采用更强的条件，要求 $\gamma LK$ 保持有界。证明见文末。

这是显式欧拉法的标准估计（见 [20] 第 II.3 节）。如果无法利用某种收缩性质来控制误差，误差就可能以指数速度累积。

## 随机情形

现在需要刻画噪声。这个方法的好处在于只需要二阶矩。不过，这也是个“缺陷”，因为我们没法再用它研究依赖高阶矩的现象。记梯度噪声在 $x$ 处的局部协方差为

$$
\Sigma(x)=\mathbb E\big[
(f'(x,c)-F'(x))(f'(x,c)-F'(x))^\top
\big]\in\mathbb R^{d\times d}.
$$

别忘了，$\mathbb E[f'(x,c)]=F'(x)$。我们希望把确定性情形的分析推广到这里，同时研究两种效应。

1. 和梯度下降一样，初始条件的影响逐渐消退。
2. 迭代点在全局最优点附近振荡。如果所有位置的 $\Sigma(x)$ 都为零，振荡也应该消失。

有一个由来已久的结果，乍看之下颇令人意外。由于梯度噪声也乘上了步长 $\gamma$，当 $\gamma L$ 趋于零、$K$ 趋于无穷时，SGD 在主导阶上的极限依然是梯度流。只有再看下一阶，也就是 $\sqrt{\gamma}$ 这个尺度，才能看到波动。

即使在一般非凸情形下，当 $\gamma\to0$、$K\to\infty$ 且 $\gamma K$ 趋于常数时，我们也有如下近似。

$$
x_k\approx X_{k\gamma}+\sqrt{\gamma}\,U_{k\gamma}.
$$

其中，$X$ 是 $\mathbb R^d$ 中的确定性梯度流。波动过程 $U$ 从 $U_0=0$ 出发，满足下面这个系数随时间变化的线性随机微分方程。我们称它为“切向”方程，因为它用到了沿梯度流计算的海森矩阵和噪声协方差矩阵。

$$
dU_t=-F''(X_t)U_t\,dt+\Sigma(X_t)^{1/2}\,dB_t.
$$

这里 $B_t$ 表示布朗运动。更准确地说，在上述联合极限下，对所有 $k\in\{0,\ldots,K\}$，下式所表示的依分布收敛是一致的。

$$
\frac{x_k-X_{k\gamma}}{\sqrt{\gamma}}
\xrightarrow{\mathrm d}U_{\gamma k}.
$$

文献 [1] 从更一般的随机逼近角度给出了经典论述。如果希望给出误差界，在适当的度量下，凸情形可以得到 $(\gamma L)^2K$ 量级的收敛速率。一般情形还会多出指数因子 $e^{(\gamma L)K}$。参考文献之后附有证明思路。

注意，这些近似结果既不要求 $F$ 强凸，也不要求极小点唯一。到目前为止，我们还没有断言算法会收敛到某个极小点。

![三种步长下的梯度流、SGD 样本路径以及切向方程给出的概率椭圆](/images/asymptotic-analyses-of-sgd/flow.png)

*图 2　三条 SGD 轨迹及其梯度流近似。椭圆表示切向随机微分方程给出的近似分布中包含 90% 概率质量的区域。三幅图按连续时间对齐。由于步长分别为 $\gamma_0$、$\gamma_0/4$ 和 $\gamma_0/16$，对应的迭代次数各不相同。*

### 极限分布

假设梯度流收敛到唯一的极小点 $x_\ast$，且该点的海森矩阵正定（例如 $F$ 强凸时）。那么 $U_t$ 的分布就会趋于均值为零、协方差矩阵为 $C_\ast$ 的高斯分布。这个线性随机微分方程的平稳协方差 $C_\ast$ 满足

$$
F''(x_\ast)C_\ast+C_\ast F''(x_\ast)=\Sigma(x_\ast).
$$

只需考虑下面这个时间齐次随机微分方程的平稳分布，就能得到上述结果。

$$
dV_t=-F''(x_\ast)V_t\,dt+\Sigma(x_\ast)^{1/2}\,dB_t.
$$

决定协方差的矩阵方程就是经典的连续时间李雅普诺夫方程，它又是西尔维斯特方程的特例。在所谓的“插值情形”下，$\Sigma(x_\ast)=0$，此时 SGD 的极限分布就是集中在 $x_\ast$ 上的狄拉克点质量。更多结果见 [30]。

### 能否只用一个随机微分方程？

可以。文献 [10, 4, 17, 19] 用一个带有小噪声的随机微分方程来表示同样的前两阶效应。

$$
dY_t=-F'(Y_t)\,dt+\sqrt{\gamma}\,\Sigma(Y_t)^{1/2}\,dB_t.
$$

它的近似精度与切向方程相同。误差是 $o(\sqrt{\gamma})$，还可以证明它是 $O(\gamma)$ 量级的。

因此，改用这个方程并没有提高精度。确实存在误差为 $O(\gamma^2)$ 的更精确近似 [10, 4]。不过，如果目的是理解 SGD 的收敛行为，我觉得这样做有点偏离重点，因为 SGD 本身就已经有 $O(\gamma)$ 量级的偏差。

### 一点历史

在随机逼近领域，这些近似早已是经典方法。研究者用常微分方程描述平均轨迹，再用线性随机微分方程描述轨迹周围的波动，参见 Benveniste、Métivier 和 Priouret 的著作 [1]。对于稳定最优点附近的固定步长算法，用高斯分布近似平稳分布的研究至少可以追溯到 Kushner 和 Huang [8]。Finnoff [9] 也曾用类似的方法分解固定学习率反向传播算法在过渡阶段的行为。

上面的非线性随机微分方程，对应于 Li、Tai 和 E 在现代 SGD 研究中提出的随机修正方程 [10, 4]。Mandt、Hoffman 和 Blei [17] 则用局部奥恩斯坦–乌伦贝克过程研究平稳性。

### 怎样同时兼顾两种效应？

把轨迹分成梯度流和随机波动两部分，前面提到的矛盾就很清楚了。我们既希望初始条件的影响尽快消退，又希望设法减小持续存在的波动。这两个问题需要同时处理，但多年来，不同研究群体往往各有侧重。

说得夸张一点，优化领域的研究者特别关心如何尽快消除初始条件的影响。他们尽可能增大步长，提出各种加速方法，代价是最终的波动可能更大。统计领域的研究者则更关心最后的波动，因为从渐近角度看，估计精度最终取决于这些波动。他们提出逐步减小步长，或对迭代点取平均，代价是初始条件的影响可能更久才会消退。

两种效应都很重要。如今大多数研究都会兼顾两者。


## 迭代平均

为了减弱最优点附近的振荡，研究者提出了多种取平均的方法 [21, 32, 33]。

经典做法是对迄今为止的所有迭代点取算术平均。

$$
\bar x_k=\frac{1}{k+1}\sum_{i=0}^k x_i.
$$

不必保存所有迭代点。令 $\bar x_0=x_0$，以后每一步都可以在线更新。

$$
\bar x_k=\left(1-\frac{1}{k+1}\right)\bar x_{k-1}
+\frac{1}{k+1}x_k.
$$

这样就可以把 $\bar x_k$ 看成 $\bar X_{k\gamma}$ 的近似，其中连续时间过程 $(\bar X_t)_{t\ge 0}$ 满足常微分方程

$$
d\bar X_t=\frac{1}{t}(X_t-\bar X_t)\,dt.
$$

更一般地，我们可以考虑任何形如下面这样、权重满足 $\alpha_k\in(0,1)$ 的平均方法。

$$
\bar x_k=(1-\alpha_k)\bar x_{k-1}+\alpha_k x_k.
$$

取一个满足 $\kappa'_t>0$ 的函数 $\kappa_t$，令 $\rho_t=\kappa'_t/\kappa_t$。如果离散权重满足 $\alpha_k\sim\rho_{k\gamma}\gamma$，就得到常微分方程

$$
d\bar X_t=\rho_t(X_t-\bar X_t)\,dt.
$$

这相当于一个低通滤波器，它会削弱快速波动。平均轨迹为

$$
\bar X_t=\frac{\kappa_0}{\kappa_t}x_0+
\frac{1}{\kappa_t}\int_0^t\kappa'_u X_u\,du.
$$

于是，确定性的极限系统为

$$
\begin{cases}
dX_t=-F'(X_t)\,dt,\\
d\bar X_t=\rho_t(X_t-\bar X_t)\,dt.
\end{cases}
$$

在随机波动的尺度上，相应的切向系统为

$$
\begin{cases}
dU_t=-F''(X_t)U_t\,dt+\Sigma(X_t)^{1/2}\,dB_t,\\
d\bar U_t=\rho_t(U_t-\bar U_t)\,dt.
\end{cases}
$$

也可以把同样的前两阶效应写进一个非线性系统。

$$
\begin{cases}
dY_t=-F'(Y_t)\,dt+\sqrt{\gamma}\,\Sigma(Y_t)^{1/2}\,dB_t,\\
d\bar Y_t=\rho_t(Y_t-\bar Y_t)\,dt.
\end{cases}
$$

平均仍然是附带进行的计算，平均值不会反过来影响原来的迭代。

### 非均匀平均

设 $\alpha_k=\beta/(k+\beta)$，其中 $\beta>0$。这时 $\rho_t=\beta/t$，$\kappa_u=u^\beta$。当 $\beta>1$ 时，越靠后的迭代点权重越大。只要 $\beta>1/2$，$\bar U_t$ 的协方差矩阵就满足 [27]

$$
\begin{aligned}
\operatorname{cov}(\bar U_t)
={}&\frac{1}{t}\frac{\beta^2}{2\beta-1}
F''(x_\ast)^{-1}\Sigma(x_\ast)F''(x_\ast)^{-1}\\
&+o(t^{-1}).
\end{aligned}
$$

因此，波动的协方差以 $O(1/t)$ 的速度趋于零。

特别值得注意的是，$\beta=1$，也就是均匀平均，会给出最小的渐近协方差。此时得到的正是常见的“三明治”协方差矩阵。对于设定正确的似然模型，它与克拉美–罗下界一致 [2]。还有一个有意思的好处。把 $\beta$ 增大到 1 以上，方差项只会增加一个常数倍，初始条件的影响却通常能快得多地消退。

### 固定权重平均

考虑 $\bar x_k=(1-\alpha)\bar x_{k-1}+\alpha x_k$，其中 $\alpha\in(0,1)$。为了得到极限常微分方程和随机微分方程，需要让 $\alpha$ 随步长 $\gamma$ 成比例地变化。令

$$
\alpha=\rho\gamma,\qquad \rho>0.
$$

因此，虽然在同一次运行中 $\alpha$ 固定不变，但随着总迭代次数增大，它会趋于零。

这时，固定权重平均就变成了连续时间的指数低通滤波器，记忆时间尺度为 $1/\rho$。

$$
\bar X_t=e^{-\rho t}\bar x_0+
\rho\int_0^t e^{-\rho(t-s)}X_s\,ds.
$$

此外还可以证明，平均后波动的协方差矩阵在稳态下趋于

$$
\frac{\rho}{2}\left[
(F''(x_\ast)+\rho I)^{-1}C_\ast+
C_\ast(F''(x_\ast)+\rho I)^{-1}
\right].
$$

当 $\rho$ 趋于零时，这个矩阵也趋于零，也就是说，波动消失了。

### 取平均会带来什么影响？

**首先，平均轨迹可能更慢地接近最优点。** 假设梯度流收敛，且 $X_t-x_\ast\sim t^{-\alpha}\Delta$。如果采用指数移动平均，$\bar X_t$ 与 $X_t$ 具有相同的渐近展开。如果取 $\rho_t=\beta/t$，收敛就可能明显变慢。具体来说，可以验证

$$
\bar X_t-x_\ast=
\begin{cases}
\frac{\beta}{\beta-\alpha}t^{-\alpha}\Delta+o(t^{-\alpha}),
&\beta>\alpha,\\
\beta t^{-\alpha}\log(t)\Delta+o(t^{-\alpha}\log t),
&\beta=\alpha,\\
t^{-\beta}\bar\Delta_\beta+o(t^{-\beta}),
&\beta<\alpha.
\end{cases}
$$

当 $\beta<\alpha$ 时，下面的量是常向量。

$$
\bar\Delta_\beta=\beta\int_0^\infty s^{\beta-1}(X_s-x_\ast)\,ds.
$$

可见，采用这类幂次加权平均后，收敛会变慢。轻则误差前面的常数变大，重则连衰减的幂次也会变小。

**其次，平均可以抑制振荡。** 正如前面所见，我们可以让极限协方差矩阵显著减小。

![均匀平均、线性加权平均和指数移动平均产生的轨迹及概率椭圆](/images/asymptotic-analyses-of-sgd/average.png)

*图 3　从左到右依次为均匀平均、权重随迭代次数线性增加的加权平均，以及指数移动平均。图中只画出了连续时间极限。深色和红色曲线分别表示原始梯度流和平均轨迹，虚线和实线椭圆分别表示平均前后包含 90% 概率质量的区域。*

## 小批量训练

在第 $k$ 步，我们抽取 $b$ 个相互独立的样本 $c_{k,1},\ldots,c_{k,b}$，用这 $b$ 个样本的**梯度之和**来更新参数。

$$
x_k=x_{k-1}-\gamma\sum_{i=1}^b f'(x_{k-1},c_{k,i}).
$$

固定 $b$ 后，我们得到完全相同的梯度流极限，只是此时 $x_k\sim X_{bk\gamma}$。也就是说，一步用上 $b$ 个梯度，SGD 沿梯度流前进的速度就快了 $b$ 倍。但按梯度计算次数来衡量，我们并没有获益，因为每计算一个梯度，沿梯度流前进的距离仍然一样。再看随机波动，方差也恰好和之前相同。

单看渐近极限，似乎把样本分批处理并不会带来额外的迭代开销。考虑到实际中成批访问数据快得多，小批量训练似乎能带来可观的收益。然而，这个极限掩盖了一个事实。只要步长不趋于零，情况就会有所不同。

以输入特征经过归一化的最小均方算法为例。$b=1$ 时，步长上限为 $\gamma=2/\operatorname{tr}(H)$。当 $b>1$ 时，一个典型的步长上限为 [29]

$$
\frac{2}{(b-1)\lambda_{\max}(H)+\operatorname{tr}(H)}.
$$

因此，当 $b$ 很大时，小批量训练能用的步长会小得多，沿梯度流前进的速度也会比前面预计的慢。单从渐近极限看不出这一点。

## 还可以怎样推广？

有一种常见的误解，认为步长趋于零时，SGD 会收敛到一个随机微分方程。实际上，SGD 收敛到由常微分方程描述的梯度流。随机微分方程刻画的是以 $\sqrt{\gamma}$ 为小参数、围绕梯度流所作的一阶展开。

本文介绍的经典渐近结果表明，即使走出通常讨论的二次函数情形，我们依然可以区分 SGD 的两种行为。初始条件的影响逐渐消退，迭代点则在最优点附近振荡。为了刻画这两种效应，我们让步长 $\gamma$ 随总迭代次数 $K$ 的增加而趋于零，同时让 $\gamma K$ 趋于一个常数。这样，我们就能在有限时间区间上用常微分方程和随机微分方程近似迭代过程。

利用这类渐近分析和相应的极限方程，还可以进一步研究以下问题。

- **加速方法 [4, 5, 11]。** 换一种时间离散方式，把时间步长取为 $\sqrt{\gamma}$，就能得到二阶随机微分方程。我们还可以分析偏差与方差之间的权衡，尤其是加速可能引发的噪声爆炸。通过多步积分格式，也可以建立加速方法与一阶梯度流之间的联系 [16]。
- **镜像下降 [3, 6, 7]。** 对镜像下降的递推式做类似分析，有助于揭示镜像映射所确定的几何结构与初始化之间的联系 [12]。
- **连续化分析 [14]。** 如果按独立的泊松过程给出的随机时刻执行梯度更新，就会得到一个可以分析的连续时间马尔可夫跳跃过程，无需让步长趋于零。
- **性能估计 [15]。** 喜欢研究性能估计的读者也可以把这套框架推广到连续时间。


## 参考文献

[1] Albert Benveniste, Michel Métivier and Pierre Priouret. *Adaptive Algorithms and Stochastic Approximations*. Stochastic Modelling and Applied Probability, vol. 22, Springer, 1990.

[2] Aad W. van der Vaart. *Asymptotic Statistics*. Cambridge University Press, 1998.

[3] Panayotis Mertikopoulos and Mathias Staudigl. Stochastic mirror descent dynamics and their convergence in monotone variational inequalities. *Journal of Optimization Theory and Applications* 179.3 (2018): 838–867.

[4] Qianxiao Li, Cheng Tai, and Weinan E. Stochastic Modified Equations and Dynamics of Stochastic Gradient Algorithms I: Mathematical Foundations. *Journal of Machine Learning Research*, 20(40):1–47, 2019.

[5] Pan Xu, Tianhao Wang, and Quanquan Gu. Continuous and Discrete-time Accelerated Stochastic Mirror Descent for Strongly Convex Functions. *International Conference on Machine Learning*, 2018.

[6] Pan Xu, Tianhao Wang, and Quanquan Gu. Accelerated Stochastic Mirror Descent: From Continuous-time Dynamics to Discrete-time Algorithms. *International Conference on Artificial Intelligence and Statistics*, 2018.

[7] Walid Krichene and Peter L. Bartlett. Acceleration and Averaging in Stochastic Descent Dynamics. *Advances in Neural Information Processing Systems*, 2017.

[8] Harold J. Kushner and Hai Huang. Asymptotic Properties of Stochastic Approximations with Constant Coefficients. *SIAM Journal on Control and Optimization*, 19(1):87–105, 1981.

[9] William Finnoff. Diffusion Approximations for the Constant Learning Rate Backpropagation Algorithm and Resistence to Local Minima. *Advances in Neural Information Processing Systems*, 1992.

[10] Qianxiao Li, Cheng Tai, and Weinan E. Stochastic Modified Equations and Adaptive Stochastic Gradient Algorithms. *International Conference on Machine Learning*, 2017.

[11] Weijie Su, Stephen Boyd, and Emmanuel J. Candès. A Differential Equation for Modeling Nesterov’s Accelerated Gradient Method: Theory and Insights. *Journal of Machine Learning Research*, 17(153):1–43, 2016.

[12] Belinda Tzen, Anant Raj, Maxim Raginsky, and Francis Bach. Variational Principles for Mirror Descent and Mirror Langevin Dynamics. *IEEE Control Systems Letters*, 7:1542–1547, 2023.

[13] Adélie Benhaim, Francis Bach, Frederik Kunstner. The Cross-Entropy Gap: Scaling Laws for Sign and Gradient Descent. [arXiv:2612.02334](https://arxiv.org/abs/2612.02334), 2026.

[14] Mathieu Even, Raphaël Berthier, Francis Bach, Nicolas Flammarion, Pierre Gaillard, Hadrien Hendrikx, Laurent Massoulié, and Adrien Taylor. A Continuized View on Nesterov Acceleration for Stochastic Gradient Descent and Randomized Gossip. *Advances in Neural Information Processing Systems*, 2021.

[15] Céline Moucer, Adrien Taylor, and Francis Bach. A Systematic Approach to Lyapunov Analyses of Continuous-Time Models in Convex Optimization. *SIAM Journal on Optimization*, 33(3):1558–1586, 2023.

[16] Damien Scieur, Vincent Roulet, Francis Bach, and Alexandre d’Aspremont. Integration Methods and Optimization Algorithms. *Advances in Neural Information Processing Systems*, 2017.

[17] Stephan Mandt, Matthew Hoffman, and David Blei. A Variational Analysis of Stochastic Gradient Algorithms. *International Conference on Machine Learning*, 2016.

[18] Alexandre Défossez and Francis Bach. Averaged Least-Mean-Squares: Bias-Variance Trade-offs and Optimal Sampling Distributions. *International Conference on Artificial Intelligence and Statistics*, 38:205–213, 2015.

[19] Xavier Fontaine, Valentin De Bortoli, and Alain Durmus. Convergence rates and approximation results for SGD and its continuous-time counterpart. *Conference on Learning Theory*, 2021.

[20] Ernst Hairer, Syvert P. Nørsett, and Gerhard Wanner. *Solving Ordinary Differential Equations I: Nonstiff Problems*. Second edition, Springer Series in Computational Mathematics, vol. 8, Springer, 1993.

[21] David Ruppert. *Efficient Estimations from a Slowly Convergent Robbins-Monro Process*. Technical Report 781, Cornell University, 1988.

[22] Peter E. Kloeden and Eckhard Platen. *Numerical Solution of Stochastic Differential Equations*. Stochastic Modelling and Applied Probability, vol. 23, Springer, 1992.

[23] Aymeric Dieuleveut, Alain Durmus, and Francis Bach. Bridging the Gap between Constant Step Size Gradient Descent and Markov Chains. *Annals of Statistics*, 48(3):1348–1382, 2020.

[24] Aymeric Dieuleveut, Nicolas Flammarion, and Francis Bach. Harder, Better, Faster, Stronger Convergence Rates for Least-Squares Regression. *Journal of Machine Learning Research*, 18(101):1–51, 2017.

[25] Waïss Azizian, Franck Iutzeler, Jérôme Malick, Panayotis Mertikopoulos. What is the long-run distribution of stochastic gradient descent? A large deviations analysis. *International Conference on Machine Learning*, 2024.

[26] Jeremy Cohen, Simran Kaur, Yuanzhi Li, J. Zico Kolter, Ameet Talwalkar. Gradient Descent on Neural Networks Typically Occurs at the Edge of Stability. *International Conference on Learning Representations*, 2021.

[27] Ziyang Wei, Wanrong Zhu, and Wei Biao Wu. General Weighted Averaging in Stochastic Gradient Descent: CLT and Adaptive Optimality. *International Conference on Artificial Intelligence and Statistics*, 2026.

[28] Harold J. Kushner and Hai Huang. On the Weak Convergence of a Sequence of General Stochastic Difference Equations to a Diffusion. *SIAM Journal on Applied Mathematics*, 40(3):528–541, 1981.

[29] Prateek Jain, Sham M. Kakade, Rahul Kidambi, Praneeth Netrapalli, Aaron Sidford. Parallelizing Stochastic Gradient Descent for Least Squares Regression: Mini-batching, Averaging, and Model Misspecification. *Journal of Machine Learning Research*, 18(223), 1–42, 2018.

[30] Sharan Vaswani, Francis Bach, and Mark Schmidt. Fast and Faster Convergence of SGD for Over-Parameterized Models and an Accelerated Perceptron. *International Conference on Artificial Intelligence and Statistics*, 2019.

[31] Francis Bach. *Learning theory from first principles*. MIT Press, 2024.

[32] Boris T. Polyak. A New Method of Stochastic Approximation Type. *Automation and Remote Control*, 51(7):937–946, 1990.

[33] Boris T. Polyak and Anatoli B. Juditsky. Acceleration of Stochastic Approximation by Averaging. *SIAM Journal on Control and Optimization*, 30(4):838–855, 1992.

**致谢**　我使用了 AI 工具校对文字、生成插图，并借助这些工具完成了下文的证明。


## 梯度流近似的证明

**凸函数。** 下面采用分析显式欧拉法的标准论证。关于常微分方程数值解的一般框架，可参见文献 [20] 第 II.3 节。令 $T_\gamma(x)=x-\gamma F'(x)$ 表示梯度下降的一步迭代。若 $F$ 是 $L$-光滑的凸函数，且 $\gamma L\le 2$，那么 $T_\gamma$ 是非扩张映射，即任意两点 $x,y$ 都满足 $\|T_\gamma(x)-T_\gamma(y)\|\le\|x-y\|$。定义局部离散化误差

$$
\begin{aligned}
r_k&=X_{\gamma k}-T_\gamma(X_{\gamma(k-1)})\\
&=\int_0^\gamma
\left[F'(X_{\gamma(k-1)})-F'(X_{\gamma(k-1)+s})\right]ds.
\end{aligned}
$$

沿着梯度流，有

$$
\frac{d}{dt}\left(\frac12\|F'(X_t)\|^2\right)
=-F'(X_t)^\top F''(X_t)F'(X_t)\le 0,
$$

因此 $\|F'(X_t)\|$ 随时间单调不增。再利用梯度 $F'$ 的 $L$-Lipschitz 连续性，可得

$$
\begin{aligned}
\|r_k\|&\le L\int_0^\gamma\|X_{\gamma(k-1)+s}-X_{\gamma(k-1)}\|\,ds\\
&\le L\int_0^\gamma\int_0^s\|F'(X_{\gamma(k-1)+u})\|\,du\,ds,
\end{aligned}
$$

从而

$$
\|r_k\|\le\frac{L\gamma^2}{2}\|F'(x_0)\|.
$$

由于 $x_k=T_\gamma(x_{k-1})$，利用三角不等式和映射的非扩张性，得到

$$
\begin{aligned}
\|x_k-X_{\gamma k}\|
&\le \|T_\gamma(x_{k-1})-T_\gamma(X_{\gamma(k-1)})\|\\
&\quad+\|T_\gamma(X_{\gamma(k-1)})-X_{\gamma k}\|\\
&\le \|x_{k-1}-X_{\gamma(k-1)}\|+\|r_k\|.
\end{aligned}
$$

逐步累加这些不等式，就有

$$
\sup_{k\in\{0,\ldots,K\}}\|x_k-X_{\gamma k}\|
\le\frac{K\gamma^2L}{2}\|F'(x_0)\|
=\frac{K(\gamma L)^2}{2}\frac{\|F'(x_0)\|}{L}.
$$

**非凸函数。** 仍令 $T_\gamma(x)=x-\gamma F'(x)$，并定义 $e_k=x_k-X_{\gamma k}$。如果不假设凸性，仅凭 $F'$ 的 $L$-Lipschitz 连续性，对任意 $x,y$ 只能得到

$$
\begin{aligned}
\|T_\gamma(x)-T_\gamma(y)\|
&\le\|x-y\|+\gamma\|F'(x)-F'(y)\|\\
&\le(1+\gamma L)\|x-y\|\le e^{\gamma L}\|x-y\|.
\end{aligned}
$$

先估计沿梯度流的梯度范数。由于

$$
X_t-x_0=-\int_0^t F'(X_s)\,ds,
$$

所以

$$
\|F'(X_t)\|\le\|F'(x_0)\|+L\int_0^t\|F'(X_s)\|\,ds.
$$

由 Grönwall 不等式可得 $\|F'(X_t)\|\le e^{Lt}\|F'(x_0)\|$。与凸函数情形一样，定义局部离散化误差

$$
\begin{aligned}
r_k&=X_{\gamma k}-T_\gamma(X_{\gamma(k-1)})\\
&=\int_0^\gamma\left[F'(X_{\gamma(k-1)})-F'(X_{\gamma(k-1)+s})\right]ds.
\end{aligned}
$$

利用 $F'$ 的 $L$-Lipschitz 连续性和刚才得到的上界，有

$$
\begin{aligned}
\|r_k\|&\le L\int_0^\gamma\|X_{\gamma(k-1)+s}-X_{\gamma(k-1)}\|\,ds\\
&\le L\int_0^\gamma\int_0^s\|F'(X_{\gamma(k-1)+u})\|\,du\,ds\\
&\le\frac{L\gamma^2}{2}e^{L\gamma k}\|F'(x_0)\|.
\end{aligned}
$$

由于 $x_k=T_\gamma(x_{k-1})$，有

$$
\begin{aligned}
\|e_k\|&\le\|T_\gamma(x_{k-1})-T_\gamma(X_{\gamma(k-1)})\|+\|r_k\|\\
&\le e^{\gamma L}\|e_{k-1}\|+\frac{L\gamma^2}{2}e^{L\gamma k}\|F'(x_0)\|.
\end{aligned}
$$

对 $k$ 作归纳，得到 $\|e_k\|\le k e^{L\gamma k}\frac{L\gamma^2}{2}\|F'(x_0)\|$，由此便能推出所需的上界。

## 用梯度流与切向随机微分方程近似 SGD 的部分证明

要证明 $\frac{x_k-X_{k\gamma}}{\sqrt{\gamma}}$ 依分布收敛到 $U_{\gamma k}$，还需补充若干假设，并明确采用哪种方式来刻画分布收敛。线性随机微分方程的解 $U$ 是高斯过程。遗憾的是，要用 Wasserstein 距离给出整个高斯近似的误差上界并不容易。研究者通常选取一大类足够规则的测试函数 $\varphi$，证明相应的函数期望收敛。这类函数的范围仍比全体 Lipschitz 连续函数窄。如果能对后者给出统一估计，通常就可以得到 Wasserstein 距离的上界。

要得到严格的结果（如文献 [28]），通常还需要一些正则性假设。例如，要求 $F$ 三次连续可微，并要求 $f'(x,c)-F'(x)$ 的各阶矩一致有界，且随 $x$ 光滑变化。

经典证明分为两部分。这里仅概述凸函数情形下的证明。

**第一部分。** 这部分与前面的证明类似。我们将显式构造 $x_k$ 与 $X_{k\gamma}+\sqrt{\gamma}u_k$ 的耦合。其中 $u_k$ 满足系数随时间变化的随机线性递推式，初值为 $u_0=0$，且

$$
\begin{aligned}
u_k={}&(I-\gamma F''(X_{(k-1)\gamma}))u_{k-1}\\
&-\sqrt{\gamma}\left[f'(X_{(k-1)\gamma},c_k)-F'(X_{(k-1)\gamma})\right].
\end{aligned}
$$

关键在于使用与 SGD 迭代 $x_k$ 相同的随机样本 $c_k$，但在梯度流的对应位置计算噪声。

我们要证明 $\|x_k-X_{k\gamma}-\sqrt{\gamma}u_k\|$ 足够小。先估计 $x_k-X_{k\gamma}$，看看 SGD 迭代与梯度流有多接近。沿用前面证明中的记号，有

$$
x_k=T_\gamma(x_{k-1})-\gamma[f'(x_{k-1},c_k)-F'(x_{k-1})],
$$

因此可以将误差分解为

$$
\begin{aligned}
x_k-X_{k\gamma}={}&T_\gamma(x_{k-1})-T_\gamma(X_{(k-1)\gamma})\\
&-\gamma[f'(x_{k-1},c_k)-F'(x_{k-1})]\\
&-[X_{k\gamma}-T_\gamma(X_{(k-1)\gamma})].
\end{aligned}
$$

由前面关于梯度流的证明可知，

$$
\|X_{k\gamma}-T_\gamma(X_{(k-1)\gamma})\|\le\frac{L\gamma^2}{2}\|F'(x_0)\|.
$$

此外，$T_\gamma$ 是非扩张映射。假设对所有 $x$ 都有 $\mathbb E[\|f'(x,c)-F'(x)\|^2]\le\sigma^2$，那么由 Minkowski 不等式可得

$$
\begin{aligned}
\left(\mathbb E[\|x_k-X_{k\gamma}\|^2]\right)^{1/2}
&\le\left(\mathbb E[\|x_{k-1}-X_{(k-1)\gamma}\|^2]+\gamma^2\sigma^2\right)^{1/2}\\
&\quad+\frac{L\gamma^2}{2}\|F'(x_0)\|.
\end{aligned}
$$

对 $k$ 作简单归纳，得到

$$
\left(\mathbb E[\|x_k-X_{k\gamma}\|^2]\right)^{1/2}
\le\frac{\sigma}{L}\gamma L\sqrt{k}
+\frac{kL^2\gamma^2}{2}\frac{\|F'(x_0)\|}{L}
=\Delta_k.
$$

因此，只要 $\gamma Lk$ 有界，梯度流与 SGD 迭代之间的均方根误差就是 $O(\sqrt{\gamma L})$。

接下来估计 $x_k-X_{k\gamma}-\sqrt{\gamma}u_k$。将梯度展开，得到

$$
\begin{aligned}
F'(x_{k-1})-F'(X_{(k-1)\gamma})
&=F''(X_{(k-1)\gamma})(x_{k-1}-X_{(k-1)\gamma})+\eta_k.
\end{aligned}
$$

若 $F''$ 在算子范数下是 $M$-Lipschitz 连续的，则余项满足 $\|\eta_k\|\le\frac M2\|x_{k-1}-X_{(k-1)\gamma}\|^2$。

记 $\delta_k=x_k-X_{k\gamma}-\sqrt{\gamma}u_k$，并令 $\xi(x,c)=f'(x,c)-F'(x)$。于是

$$
\begin{aligned}
\delta_k={}&(I-\gamma F''(X_{(k-1)\gamma}))\delta_{k-1}-\gamma\eta_k\\
&-\gamma[\xi(x_{k-1},c_k)-\xi(X_{(k-1)\gamma},c_k)]\\
&-[X_{k\gamma}-T_\gamma(X_{(k-1)\gamma})].
\end{aligned}
$$

接下来要用到一个假设，即对任意 $x,y$ 都有

$$
\mathbb E[\|\xi(x,c)-\xi(y,c)\|^2]\le N^2\|x-y\|^2.
$$

展开上面的递推式，得到

$$
\begin{aligned}
\delta_k={}&-\gamma\sum_{i=1}^k M_{i,k}\eta_i\\
&-\gamma\sum_{i=1}^k M_{i,k}[\xi(x_{i-1},c_i)-\xi(X_{(i-1)\gamma},c_i)]\\
&-\sum_{i=1}^k M_{i,k}[X_{i\gamma}-T_\gamma(X_{(i-1)\gamma})].
\end{aligned}
$$

其中，矩阵 $M_{i,k}$ 的算子范数不超过 1。

> 译注：原文写作“小于 1”。当 $i=k$ 时，$M_{k,k}$ 是单位矩阵，因此这里采用非严格不等式。

对第一项，利用前面的结果可得

$$
\mathbb E\left[\left\|-\gamma\sum_{i=1}^k M_{i,k}\eta_i\right\|\right]
\le\frac{M\gamma k}{2}\Delta_k^2.
$$

第三项也可作类似估计。对第二项，利用鞅的性质得到

$$
\begin{aligned}
&\mathbb E\left[\left\|\gamma\sum_{i=1}^k M_{i,k}
[\xi(x_{i-1},c_i)-\xi(X_{(i-1)\gamma},c_i)]\right\|\right]\\
&\qquad\le(\gamma^2 N^2 k\Delta_k^2)^{1/2}.
\end{aligned}
$$

合并三项，便得到

$$
\mathbb E[\|\delta_k\|]\le\frac{Mk\gamma}{2}\Delta_k^2
+N\gamma\sqrt{k}\Delta_k+\frac{Lk\gamma^2}{2}\|F'(x_0)\|.
$$

如果只保留对 $\gamma L$ 和 $k$ 的依赖，那么在 $\gamma Lk$ 有界时，有

$$
\mathbb E[\|\delta_k\|]=O\left((\gamma L)^2 k(1+k\gamma L)^3\right)=O(\gamma).
$$

**第二部分。** 这里需要用到一种鞅中心极限定理，参见文献 [28] 和文献 [1] 第二部分第 4 章。还可以给出定量结果，参见文献 [4, 10]。关键在于注意到，随机微分方程

$$
dU_t=-F''(X_t)U_t\,dt+\Sigma(X_t)^{1/2}\,dB_t
$$

可以按下式离散化，

$$
\tilde u_k=(I-\gamma F''(X_{(k-1)\gamma}))\tilde u_{k-1}-\sqrt{\gamma}\xi_k,
$$

其中 $\xi_k$ 的条件均值为零，条件协方差矩阵为 $\Sigma(X_{(k-1)\gamma})$。取

$$
\xi_k=f'(X_{(k-1)\gamma},c_k)-F'(X_{(k-1)\gamma}),
$$

就恰好得到前面定义的序列 $u_k$。

