window.portfolioFlows.energy = [
  {
    title: '查询分流',
    columns: [
      [['ask', '用户提问', '结合上轮对话']],
      [['intent', '识别查询对象', '整站还是设备？']],
      [['station', '整站指标', '发电量、收益'], ['device', '设备测点', '逆变器电压']],
      [['api', '业务 API', '调用趋势工具'], ['sql', 'Text2SQL', '查询设备明细']],
      [['answer', '整理结果', '对齐日期和单位']]
    ],
    cases: [
      { label: '查整站发电量', paths: ['ask intent station api answer'],
        note: '“江畔站近三天发了多少电？”查询对象是整座电站。趋势工具按天返回发电量，示例合计 1,571 kWh。' },
      { label: '查逆变器电压', paths: ['ask intent device sql answer'],
        note: '“江畔站 3 号逆变器近三天的日均直流电压是多少？”站名限定设备归属，实际要查的是设备测点。对三个日均值再取平均，示例结果为 638.7 V。' }
    ]
  },
  {
    title: '语义复核',
    columns: [
      [['query', '对象不明确', '结合上文理解问题']],
      [['recall', '语义召回', '比较两类查询能力']],
      [['rank', '候选重排', '核对指标和粒度'], ['skip', '重排不可用', '跳过重排']],
      [['verify', '模型复核', '从候选中选择'], ['carry', '沿用语义判断', '保留可用候选']],
      [['route', '确定查询路径', 'API 或 Text2SQL']]
    ],
    cases: [
      { label: '逐小时比较', paths: ['query recall rank verify route'],
        note: '“昨天哪个小时的输出最高？”问句没点明是整站还是设备。结合上轮对话，先找出能查输出功率的工具，再核对能否按小时返回数据，最后由模型复核候选。' },
      { label: '重排不可用', paths: ['query recall skip carry route'],
        note: '如果重排服务暂时不可用，保留语义召回阶段的判断。此时只有初步的匹配结果，尚未按指标和时间粒度重新排序。' },
      { label: '模型不可用', paths: ['query recall rank carry route'],
        note: '候选已经排好序，模型复核却没有返回结果。此时沿用语义阶段判断的查询路径，同时保留已排序的候选工具。' }
    ]
  },
  {
    title: '权限与时间',
    columns: [
      [['request', '指定电站', '提取站名'], ['all', '全部电站', '展开可见站点']],
      [['match', '匹配电站', '核对可访问范围']],
      [['allow', '范围内', '保留授权站点'], ['deny', '无访问权限', '停止查询']],
      [['date', '换算日期', '按时区解析时间']],
      [['terms', '规范指标', '生成查询条件']]
    ],
    cases: [
      { label: '指定电站', paths: ['request match allow date terms'],
        note: '“江畔站昨天发了多少电？”先核实站点权限。假设当地时间是 6 月 14 日零点半，“昨天”就对应当地 6 月 13 日，“发了多少电”对应发电量。' },
      { label: '所有电站', paths: ['all match allow date terms'],
        note: '“所有电站近三天的发电量”只汇总有权限的江畔站和东湖站。示例中两站位于同一时区，均查询 6 月 12 日至 14 日的数据。' },
      { label: '站点未授权', paths: ['request match deny'],
        note: '“西岭站昨天的收益是多少？”示例账号无权查看这座电站，流程在权限检查处结束，页面不显示该站的业务数据。' }
    ]
  },
  {
    title: '多轮追问',
    columns: [
      [['context', '本轮问题', '读取对话上下文']],
      [['slots', '核对条件', '站点、时间、指标']],
      [['complete', '信息齐全', '沿用未变条件'], ['missing', '缺少条件', '追问站点或日期']],
      [['update', '更新查询条件', '以本轮补充为准']],
      [['run', '执行查询', '返回本轮结果']]
    ],
    cases: [
      { label: '沿用上轮条件', paths: ['context slots complete update run'],
        note: '先问“江畔站 6 月 9 日到 11 日的发电量”，再问“那收益呢？”第二轮只替换指标，沿用原站点和日期，得到示例收益 809.68 元。' },
      { label: '缺少站点', paths: ['context slots missing', 'missing slots'],
        note: '新对话只问“昨天的发电量”，缺少具体电站。助手先让用户选择站点，收到补充后再检查查询条件。' }
    ]
  },
  {
    title: '结果校验',
    columns: [
      [['reply', '趋势接口返回', '读取逐日记录']],
      [['days', '核对日期', '是否覆盖全区间？']],
      [['full', '日期齐全', '使用原始日表'], ['partial', '缺少日期', '回查完整区间']],
      [['aggregate', '按天汇总', '只取一份日表']],
      [['evidence', '展示结果', '合计与明细']]
    ],
    cases: [
      { label: '近三天 · 完整', paths: ['reply days full aggregate evidence'],
        note: '在网页示例中，江畔站近三天的趋势数据覆盖全部日期，可以直接汇总。这里检查的是接口实际返回的日期。' },
      { label: '近七天 · 缺两天', paths: ['reply days partial aggregate evidence'],
        note: '网页演示设定为请求七天、接口仅返回五天。示例通过 Text2SQL 回查完整七天，只汇总回查结果，得到 3,422 kWh，避免重复计算。' }
    ]
  },
  {
    title: '表格解析',
    columns: [
      [['receipt', '查询回执', '检查表格来源']],
      [['csv', 'CSV 可用', '解析结构化表格'], ['fallback', 'CSV 不可用', '尝试备用格式']],
      [['rows', '取得数据行', '核对列名'], ['markdown', 'Markdown', '读取内嵌表格']],
      [['fields', '按问题选列', '保留目标指标'], ['empty', '无有效表格', '提示读取失败']],
      [['result', '返回明细', '设备、日期、数值']]
    ],
    cases: [
      { label: '首选 CSV', paths: ['receipt csv rows fields result'],
        note: '问题只问发电量时，保留设备、日期和发电量三列。下方的表格示例可以切换指标，查看实际保留的列。' },
      { label: '改读 Markdown', paths: ['receipt fallback markdown fields result'],
        note: 'CSV 无法读取时，改用同一回执中的 Markdown 表格。查询目标仍由原问题决定，不需要重新发起业务查询。' },
      { label: '两种格式都缺失', paths: ['receipt fallback markdown empty'],
        note: '两种格式都无法提供数据行时，保留读取失败的状态。没有数据不能当作发电量为零。' }
    ]
  }
];
