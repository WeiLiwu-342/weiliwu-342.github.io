window.portfolioFlows = {
  service: [{
    title: '商家支付咨询',
    columns: [
      [['ask', '商家提问', '本轮与上文']],
      [['plan', 'Planner', '拆诉求与参数']],
      [['check', '业务 Agent', '核对规则与状态'], ['direct', '沿用上下文', '跳过查询']],
      [['reply', 'Speaker', '按证据答复']],
      [['guide', '给出指引', '先做可行检查'], ['clarify', '补充信息', '成功渠道与报错'], ['list', '列出清单', '说明记录要点']]
    ],
    cases: [
      {
        label: '首轮 · 查规则',
        paths: ['ask plan check reply guide'],
        note: '商家询问微信支付和支付宝为什么都选不了。先查团购场景下两种渠道的适用条件，给出可以先做的检查。缺少门店配置记录，不能直接判定未开通。'
      },
      {
        label: '第二轮 · 仍无法付款',
        paths: ['ask plan check reply clarify'],
        note: '另一位顾客能买同一张券，但使用的渠道未知。原顾客重试仍失败，此时再问另一位顾客的付款方式和原顾客的报错原文。若提供截图，需遮挡个人信息。'
      },
      {
        label: '第三轮 · 改问清单',
        paths: ['ask plan direct reply list'],
        note: '商家只想知道同事需要记录什么。沿用团购场景，列出商品与下单入口、不可选的渠道与出错环节、提示原文、同券对照结果，省去状态查询。'
      }
    ]
  }],
  search: [{
    title: '检索与追引',
    columns: [
      [['topic', '研究问题', '确定检索目标']],
      [['choose', '选择动作', '查看已有论文']],
      [['search', '标题检索', 'BM25 排序'], ['expand', '引用扩展', '追查参考文献']],
      [['pool', '更新论文池', '按文献 ID 去重']],
      [['finish', '结束检索', '查看最终结果']]
    ],
    cases: [
      {
        label: '沿引用扩展',
        paths: ['topic choose expand pool', 'pool choose'],
        note: '在“开放词汇目标检测”的回放中，第一步找到 2 篇种子论文，第二步沿引用关系新增 4 篇。下一轮可以从这 6 篇论文出发，决定继续追引还是换词检索。'
      },
      {
        label: '换词补搜',
        paths: ['topic choose search pool', 'pool choose'],
        note: '第三步换用新的标题关键词，检索返回 3 篇，其中 2 篇已在论文池中。按 OpenAlex ID 去重后只新增 1 篇，论文池从 6 篇增至 7 篇。'
      },
      {
        label: '查看最终结果',
        paths: ['topic choose expand pool finish'],
        note: '第四步继续追引，返回 4 篇，新增 3 篇。随后执行停止动作，这条本地检索轨迹最终保留 10 篇不同的论文。'
      }
    ]
  }, {
    title: '训练奖励回传',
    columns: [
      [['trajectory', '多轮轨迹', '每轮一个动作']],
      [['scores', '相关性得分', '取前三项'], ['repeat', '重复调用', '按次扣分']],
      [['reward', '过程奖励', '对齐当前动作']],
      [['gae', '序列级 GAE', '结合价值估计']],
      [['advantage', '前一轮优势', '衡量动作贡献']]
    ],
    cases: [
      {
        label: '新增相关论文',
        paths: ['trajectory scores reward gae advantage'],
        note: '下方的 PSPO 算例把一轮完整回复视为一个动作。默认设置中，第二轮两篇候选的相关性得分为 0.80 和 0.18，奖励合计 0.98。调整得分，第一轮的优势也会随之变化。'
      },
      {
        label: '重复调用工具',
        paths: ['trajectory scores reward gae advantage', 'trajectory repeat reward'],
        note: '在默认参数下，勾选“第二轮同时重复一次历史工具调用”会额外扣除 0.50，第二轮奖励降至 0.48。把回传系数 λ 调到 0，可以观察到第一轮只保留本轮误差。'
      }
    ]
  }],
  retail: [{
    title: '商品检索与提取',
    columns: [
      [['ad', '当前广告', '保留测试原图']],
      [['visual', 'OpenCLIP', '图像向量'], ['text', 'OCR 文字', '字符 TF-IDF']],
      [['image', '图像检索', '余弦相似度'], ['fusion', '图文融合', '图文权重 7∶3']],
      [['vote', '前五投票', '选取同类示例']],
      [['extract', 'Qwen2-VL', '读图并校验字段']]
    ],
    cases: [
      {
        label: '只看图像',
        paths: ['ad visual image vote extract'],
        note: '在首张 Capri Sun 广告（5548）上，纯图像检索的投票类别是 1349，与标注一致。带示例生成时，模型参考一张同类训练广告，从当前广告中读取价格和规格。'
      },
      {
        label: '加入广告文字',
        paths: ['ad visual fusion vote extract', 'ad text fusion'],
        note: '切换为“图像 + OCR”后，同一张广告的投票类别变为 1273，与标注 1349 不同。可以对照前五个近邻，检查文字如何影响排序。没有有效文字时，系统沿用图像分数。'
      }
    ]
  }],
  vision: [{
    title: '候选品种评分',
    columns: [
      [['input', '同一张照片', '四个候选品种']],
      [['clip', 'OpenCLIP', '编码图片与提示'], ['vlm', 'Idefics2-8B', '逐个读候选名']],
      [['cosine', '图文相似度', '对照两种提示'], ['likelihood', '名称得分', '平均对数概率']],
      [['rank', '候选排序', '各自选出首位']],
      [['truth', '核对标注', '定位易混类别']]
    ],
    cases: [
      {
        label: '对照属性提示',
        paths: ['input clip cosine rank truth'],
        note: '第一张照片标注为伯曼猫。只给类别名时，OpenCLIP 将伯曼猫排在首位。切换到“类别名＋属性”后，首位变成暹罗猫，可以放大照片核对脸部和被毛特征。'
      },
      {
        label: '比较名称得分',
        paths: ['input vlm likelihood rank truth'],
        note: 'Idefics2 对同一张照片和四个候选名独立评分。伯曼猫的平均 token 对数概率约为 −0.468，高于暹罗猫的 −1.346，因此伯曼猫排在首位。'
      }
    ]
  }],
  pallet: [{
    title: '叉孔定位与测量',
    columns: [
      [['frame', 'RGB-D 输入', '同帧彩色与深度']],
      [['parts', 'YOLOv8', '前沿与脚块'], ['depth', '深度采样', '剔除无效值']],
      [['group', '部件分组', '确定两个开口'], ['points', '三维反投影', '恢复相机坐标']],
      [['plane', '拟合前表面', '核对开口边界'], ['missing', '证据不足', '检查可用线索']],
      [['measure', '实测尺寸', '叉孔净宽与净高'], ['status', '标注状态', '估算或不可用']]
    ],
    cases: [
      {
        label: '深度证据充分',
        paths: ['frame parts group plane measure', 'frame depth points plane'],
        note: '左、中、右三个脚块之间形成两个候选开口。对齐的深度数据提供三维尺度，前表面和边界共同约束测量范围。汇报第 8 页展示了净宽、净高的取法。'
      },
      {
        label: '开口证据不足',
        paths: ['frame parts group missing status', 'frame depth points missing'],
        note: '把现场录像跳到 00:31，可以看到脚块标记，部分叉孔读数仍为 N/A。开口边界或深度证据不足时，系统单独标注估算值和不可用项。汇报第 9 页解释了判断依据。'
      }
    ]
  }]
};
