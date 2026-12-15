window.demoExcerpts = {
  "service": {
    "caption": "演示工作台用这段代码把本轮主需、交易参数、浅层计划和取证开关装入下游任务。",
    "code": "function contract(turn) {\n  return {\n    '主需问题列表': [{'业务域':turn.domain,'主需问题':turn.need,'用户诉求':[{\n      '诉求':turn.intent,'关键参数':turn.params,\n      '浅层规划':{'objective':turn.objective,'steps':turn.steps}\n    }]}],\n    requires_further_investigation:turn.investigation\n  };\n}"
  },
  "energy": {
    "caption": "先检查整个日期范围的覆盖度。覆盖不全时，回退分支重新取完整区间，避免重复累加。",
    "code": "  const apiRows = allRows.slice(Math.max(startIndex, station.firstApiDay), endIndex + 1);\n  code = \"get_station_daily(\" + JSON.stringify(apiArgs, null, 2) + \")\";\n  const apiDays = new Set(apiRows.map(row => row.day));\n  const complete = apiRows.length === requested.length && requested.every(row => apiDays.has(row.day));\n  if (complete) {\n    route = \"业务 API\";\n    trace.push(\"标准电站指标命中业务 API，接口覆盖所选 \" + requested.length + \" 天。\");\n    rows = apiRows;\n  } else {\n    route = \"业务 API → Text2SQL\";\n    trace.push(\"标准接口只覆盖 \" + apiRows.length + \"/\" + requested.length + \" 天，重新从日表查询整个区间，避免漏算或重复。\");\n    code += \"\\n\\nSELECT day, value FROM station_daily\\nWHERE station_id = ? AND metric = ?\\n  AND day BETWEEN ? AND ?\\nORDER BY day\\n\\n参数 \" +\n      JSON.stringify([station.id, metric.field, start, end]);\n    rows = requested;\n  }\n}"
  },
  "search": {
    "caption": "手动检索区的 BM25 标题检索实现，按词频、词的区分度与标题长度计算分数，最多返回五篇，论文池按 OpenAlex ID 去重。",
    "code": "function searchTitles(query, papers) {\n  const terms=[...new Set(words(query))].sort();\n  const titles=papers.map(paper=>words(paper.title));\n  const meanLength=titles.reduce((sum,title)=>sum+title.length,0)/titles.length;\n  const idf=new Map(terms.map(term=>{\n    const n=titles.filter(title=>title.includes(term)).length;\n    return [term,Math.log(1+(papers.length-n+.5)/(n+.5))];\n  }));\n  return papers.map((paper,i)=>{\n    const title=titles[i], norm=1.2*(.25+.75*title.length/meanLength);\n    let score=0;\n    for(const term of terms){\n      const count=title.filter(word=>word===term).length;\n      score+=idf.get(term)*count*2.2/(count+norm);\n    }\n    return {paper,score};\n  }).filter(row=>row.score>0)\n    .sort((a,b)=>b.score-a.score||(a.paper.id<b.paper.id?-1:a.paper.id>b.paper.id?1:0))\n    .slice(0,5).map(row => row.paper.id);\n}"
  }
};
