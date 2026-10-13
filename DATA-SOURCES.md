# LexiFlow 词典来源与授权

应用代码为 MIT；词典数据采用各自的开放许可证，不能按应用代码的 MIT 许可证转售或重新授权。

| 来源 | 版本 / 数量 | 许可证 | 上游 |
|---|---|---|---|
| FreeDict / WikDict 英汉词典，维护者 Karl Bartel；数据由 Wiktionary 经 DBnary 整理 | eng-zho 2025.11.23；上游 26,660 个词头 | CC BY-SA 3.0 Unported | [FreeDict](https://freedict.org/) · [WikDict](https://www.wikdict.com/) · [DBnary](https://kaiko.getalp.org/about-dbnary/) |
| CC-CEDICT contributors，MDBG 发布；基础 CEDICT 作者 Paul Andrew Denisowski (1997, 1998) | 2026-10-13T08:59:07Z；125,264 条中文记录 | CC BY-SA 4.0 International | [MDBG 下载和说明](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) · [CC-CEDICT 社区](https://cc-cedict.org/wiki/) |
| English Wiktionary contributors；30 篇英语词条补充 | 具体修订号见 public/data/meta.json 的 wiktionaryRevisions | CC BY-SA 4.0 International | [Wiktionary](https://en.wiktionary.org/) · [使用条款](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) |
| OpenCC / opencc-js | package-lock.json 锁定版本 | MIT | [opencc-js](https://github.com/nk2028/opencc-js) |

FreeDict 原始文件来源：
https://download.freedict.org/dictionaries/eng-zho/2025.11.23/freedict-eng-zho-2025.11.23.src.tar.xz

上游 FreeDict API 公布的 SHA-512 已由构建脚本验证：
`25aed0f1d7de68919aa9da1ba92d67f566ae4ea81660f42071c81fc21e56d4b210d61df379315678648c45ca7e52c4a0ba2eec009fbaab7c72e7472489e1fc4c`

CC-CEDICT 下载来源：
https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz

原始文件和许可证均随源码保留。FreeDict 的 COPYING 及 CC BY-SA 4.0 正文也随离线应用发布。补充词条可按修订号访问，例如 `https://en.wiktionary.org/w/index.php?oldid=<修订号>`，保留贡献者与修订历史入口。

## 加工方式

1. FreeDict TEI 中提取词头、音标、词性、中文对译及相应英文义项，过滤没有中文对译和不符合应用英文词头格式的记录。
2. CC-CEDICT 中仅提取完整的英文单词或明确列出的同义词；去除语法性的 `to` / `a` / `an`，保留原文的语境限定。不从长句任意截词，也不生成释义。
3. 对 `statistically significant` 明确保留统计学限定，关联到 significant 词头；不能把该来源当作不带限定的通用释义。
4. 仅从补充 Wiktionary 词条的 English 节提取明确的 IPA、词性标题和 Mandarin 翻译模板。词头词性与单条中文对译的词性分别展示：未标注的对译在详情中明确标注缺失。
5. 使用 OpenCC 统一显示简体中文；英文词头按小写合并。部分常见学习词的排序和核心对译展示顺序经过编辑排序，但没有创造新词义。
6. 产出的合并词典 `public/data/dictionary.json` 包含 **36,777 个英文词头**。每条义项保留 source，原始数据与加工脚本可复现。

产出词典作为改编数据按 **CC BY-SA 4.0** 分发，同时保留上游署名和原始许可证。CC BY-SA 3.0 的 ShareAlike 条款允许后续具有相同许可要素的版本。原始 FreeDict 仍采用 CC BY-SA 3.0，不改变它的原始授权。

## 实际覆盖与限制

这是开放对译数据，**不是完整的六级或考研考试词表，也不是经过逐条编辑审定的商业英汉词典**。存在词性、音标缺失，以及自动生成的 FreeDict 对译不准确的情况。CC-CEDICT 反向同义词可能包含不同语境；相同中文对译不表示英语单词可以互换。

应用在详情中保留英文义项和来源，候选显示缺失字段提示，允许编辑自己的核心释义和笔记。没有从商业词典抓取数据，没有通过 AI 编造词条。排序使用显式常见词优先、精确匹配、词形、前缀和编辑距离，未声称使用考试词频。

首次离线词典约 14 MB（未压缩），加上程序资源离线缓存约 15 MB；实际网络传输量取决于托管压缩。建议首次联网打开，等待“离线已就绪”后再离线使用。
