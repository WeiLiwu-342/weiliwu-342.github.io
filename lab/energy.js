(function () {
  "use strict";

  const days = ["2026-06-08", "2026-06-09", "2026-06-10", "2026-06-11", "2026-06-12", "2026-06-13", "2026-06-14"];
  const stations = {
    east: { name: "东湖站", id: "ST-01", allowed: true, firstApiDay: 0 },
    river: { name: "江畔站", id: "ST-02", allowed: true, firstApiDay: 2 },
    west: { name: "西岭站", id: "ST-03", allowed: false }
  };
  const samples = {
    east: {
      generation: [418, 496, 441, 378, 462, 515, 487],
      charge: [110, 132, 122, 109, 136, 142, 129],
      discharge: [92, 114, 105, 91, 118, 127, 113],
      revenue: [242.44, 287.68, 255.78, 219.24, 267.96, 298.70, 282.46],
      voltage: [611, 628, 617, 603, 624, 637, 631]
    },
    river: {
      generation: [455, 501, 483, 412, 523, 541, 507],
      charge: [140, 165, 148, 131, 168, 177, 171],
      discharge: [118, 141, 124, 116, 139, 150, 142],
      revenue: [263.90, 290.58, 280.14, 238.96, 303.34, 313.78, 294.06],
      voltage: [622, 637, 629, 614, 633, 645, 638]
    }
  };
  const metrics = {
    generation: { name: "发电量", unit: "kWh", field: "energy_kwh", aggregate: "sum", digits: 0 },
    charge: { name: "储能充电量", unit: "kWh", field: "charge_kwh", aggregate: "sum", digits: 0 },
    discharge: { name: "储能放电量", unit: "kWh", field: "discharge_kwh", aggregate: "sum", digits: 0 },
    revenue: { name: "收益", unit: "元", field: "revenue_cny", aggregate: "sum", digits: 2 },
    voltage: { name: "3 号逆变器 · 日均直流电压", unit: "V", field: "avg_dc_voltage_v", aggregate: "mean", digits: 1 }
  };
  const ranges = {
    "7": "06.08 — 06.14（7 天）",
    "3": "06.12 — 06.14（3 天）",
    "1": "06.14（1 天）"
  };
  const fmt = (value, digits) => value.toLocaleString("zh-CN", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });

  function option(value, text) {
    return '<option value="' + value + '">' + text + '</option>';
  }

  function dailyChart(rows, metric) {
    const peak = Math.max(...rows.map(row => row.value));
    const bars = rows.map(row => {
      const height = 100 * row.value / peak;
      return '<div class="energy-col"><span class="energy-val">' + fmt(row.value, metric.digits) +
        '</span><div class="energy-track"><i style="height:' + height + '%"></i></div>' +
        '<span class="energy-day">' + row.day.slice(5).replace("-", ".") + '</span></div>';
    }).join("");
    const dailyRows = rows.map(row =>
      '<tr><td>' + row.day + '</td><td>' + fmt(row.value, metric.digits) + '</td></tr>'
    ).join("");
    return '<figure class="energy-chart"><figcaption>逐日数据（' + metric.unit + '）</figcaption>' +
      '<div class="energy-bars" aria-hidden="true">' + bars + '</div></figure>' +
      '<details class="energy-details"><summary>查看数据表</summary><table><thead><tr><th scope="col">日期</th>' +
      '<th scope="col">' + metric.name + '（' + metric.unit + '）</th></tr></thead><tbody>' + dailyRows + '</tbody></table></details>';
  }

  function resolveRange(range) {
    const preset = typeof range === "string" && Object.hasOwn(ranges, range);
    const start = preset ? days[days.length - Number(range)] : range?.start;
    const end = preset ? days[days.length - 1] : range?.end;
    const startIndex = days.indexOf(start);
    const endIndex = days.indexOf(end);
    return startIndex >= 0 && endIndex >= startIndex ? {start,end,startIndex,endIndex} : null;
  }

  function query(stationKey, metricKey, range) {
    const station = stations[stationKey];
    const metric = metrics[metricKey];
    if (!station.allowed) {
      return { denied: true, station: station, trace: ["模拟业务 Token 仅授权东湖站和江畔站。",
        "西岭站不在授权范围内，已在调用查询工具前停止。"] };
    }

    const period = resolveRange(range);
    if (!period) throw new RangeError("查询日期超出样例，或起始日期晚于结束日期。");
    const {start, end, startIndex, endIndex} = period;
    const allRows = days.map((day, index) => ({ day: day, value: samples[stationKey][metricKey][index] }));
    const requested = allRows.slice(startIndex, endIndex + 1);
    const trace = ["模拟业务 Token 已授权" + station.name + "（" + station.id + "）。"];
    const apiArgs = { station_id: station.id, metric: metric.field, start_date: start, end_date: end };
    let route, code, rows;
    if (metricKey === "voltage") {
      route = "Text2SQL";
      trace.push("问题包含设备编号和电压测点，直接选择 Text2SQL。");
      code = "SELECT day, avg_dc_voltage_v\nFROM inverter_daily\nWHERE station_id = ? AND inverter_no = ?\n  AND day BETWEEN ? AND ?\nORDER BY day\n\n参数 " +
        JSON.stringify([station.id, 3, start, end]);
      rows = requested;
    } else {
      const apiRows = allRows.slice(Math.max(startIndex, station.firstApiDay), endIndex + 1);
      code = "get_station_daily(" + JSON.stringify(apiArgs, null, 2) + ")";
      const apiDays = new Set(apiRows.map(row => row.day));
      const complete = apiRows.length === requested.length && requested.every(row => apiDays.has(row.day));
      if (complete) {
        route = "业务 API";
        trace.push("标准电站指标命中业务 API，接口覆盖所选 " + requested.length + " 天。");
        rows = apiRows;
      } else {
        route = "业务 API → Text2SQL";
        trace.push("标准接口只覆盖 " + apiRows.length + "/" + requested.length + " 天，重新从日表查询整个区间，避免漏算或重复。");
        code += "\n\nSELECT day, value FROM station_daily\nWHERE station_id = ? AND metric = ?\n  AND day BETWEEN ? AND ?\nORDER BY day\n\n参数 " +
          JSON.stringify([station.id, metric.field, start, end]);
        rows = requested;
      }
    }
    const sum = rows.reduce((total, row) => total + row.value, 0);
    const value = metric.aggregate === "mean" ? sum / rows.length : sum;
    const meaning = metric.aggregate === "mean" ? "所选日期的日均值均值" : "区间合计";
    trace.push("取回 " + rows.length + " 条逐日记录，" + (metric.aggregate === "mean" ? "对每日平均电压取算术平均。" : "按天求和。"));
    return { station, metric, route, start, end, rows, value, meaning, trace, code };
  }

  const stylesheet = [
    '.energy-demo{--energy-coral:#b34836;--energy-muted:#595d62;min-width:0;color:#24272a}',
    '.energy-demo .demo-field{min-width:0}.energy-demo select{max-width:100%;width:100%}',
    '.energy-demo .energy-stale{color:var(--energy-coral);min-height:1.4em;margin:.25rem 0}',
    '.energy-demo .energy-value{font-size:clamp(26px,4vw,40px);line-height:1.15;font-weight:700;color:var(--energy-coral);margin:.35rem 0}',
    '.energy-demo .energy-value small{font-size:.48em;font-weight:600}.energy-demo .energy-aggregate{color:var(--energy-muted);margin:.25rem 0}',
    '.energy-demo .energy-chart{margin:1.2rem 0 .6rem}.energy-demo .energy-chart figcaption{font-size:.9rem;font-weight:600;margin-bottom:.6rem}',
    '.energy-demo .energy-bars{display:flex;gap:clamp(2px,1vw,14px);width:100%;align-items:end}',
    '.energy-demo .energy-col{display:grid;grid-template-rows:auto 64px auto;gap:3px;text-align:center;max-width:68px;flex:1;min-width:0}',
    '.energy-demo .energy-track{display:flex;align-items:end;justify-content:center;border-bottom:1px solid #9e8f8b}',
    '.energy-demo .energy-track i{display:block;width:65%;background:#d97e69;border-radius:3px 3px 0 0}',
    '.energy-demo .energy-day,.energy-demo .energy-val{white-space:nowrap;font-variant-numeric:tabular-nums;font-size:clamp(8px,2.2vw,12px)}',
    '.energy-demo .energy-details summary{cursor:pointer;color:var(--energy-coral);font-weight:600;font-size:.9rem}',
    '.energy-demo .energy-details table{border-collapse:collapse;margin:.65rem 0;width:100%;font-size:.9rem}',
    '.energy-demo .energy-details th,.energy-demo .energy-details td{text-align:left;border-bottom:1px solid #ddd;padding:.3rem 0}',
    '.energy-demo .energy-trace-list{padding-inline-start:1.35rem;margin:.55rem 0 1rem}.energy-demo .energy-trace-list li{margin:.28rem 0}',
    '.energy-demo .demo-code{white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%}.energy-demo .energy-actions{margin-top:.65rem}'
  ].join("");

  window.demos = window.demos || {};
  window.demos.energy = function (root) {
    root.innerHTML = '<section class="energy-demo demo-panel"><style>' + stylesheet + '</style>' +
      '<h3>按条件核对结果</h3><p class="demo-note">用同一份模拟日表复算。江畔站的标准接口缺少前两天，西岭站用于演示未授权请求。示例中的 SQL 和参数只供阅读。</p>' +
      '<form><div class="demo-controls">' +
      '<label class="demo-field"><span>电站</span><select name="station" aria-label="电站">' +
      Object.entries(stations).map(([key, s]) => option(key, s.name)).join("") + '</select></label>' +
      '<label class="demo-field"><span>指标或测点</span><select name="metric" aria-label="指标或测点">' +
      Object.entries(metrics).map(([key, m]) => option(key, m.name)).join("") + '</select></label>' +
      '<label class="demo-field"><span>日期范围（2026 年）</span><select name="range" aria-label="日期范围（2026 年）">' +
      ["7", "3", "1"].map(key => option(key, ranges[key])).join("") + '</select></label></div>' +
      '<div class="energy-actions"><button type="submit" class="demo-btn">运行查询</button></div>' +
      '<p class="energy-stale demo-note" aria-live="polite"></p></form>' +
      '<div class="energy-output" aria-live="polite"></div></section>';
    const form = root.querySelector("form");
    const output = root.querySelector(".energy-output");
    const stale = root.querySelector(".energy-stale");
    function run() {
      const res = query(form.elements.station.value, form.elements.metric.value, form.elements.range.value);
      const trace = '<ol class="energy-trace-list">' + res.trace.map(s => '<li>' + s + '</li>').join("") + '</ol>';
      if (res.denied) {
        output.innerHTML = '<div class="demo-result"><strong>查询已拒绝 · ' + res.station.name +
          '</strong><p>当前演示账号无权访问该电站。</p></div><div class="demo-trace">' + trace + '</div>';
      } else {
        output.innerHTML = '<div class="demo-result"><span class="demo-chip">' + res.route + '</span><p><strong>' +
          res.station.name + ' · ' + res.metric.name + '</strong></p><p class="energy-value">' + fmt(res.value, res.metric.digits) +
          ' <small>' + res.metric.unit + '</small></p><p class="energy-aggregate">' + res.meaning + ' · ' + res.start + ' 至 ' + res.end +
          '</p>' + dailyChart(res.rows, res.metric) + '</div><div class="demo-trace"><strong>查询过程</strong>' + trace +
          '<details class="energy-details"><summary>查看工具参数与查询示意</summary><pre class="demo-code"></pre></details></div>';
        output.querySelector("pre").textContent = res.code;
      }
      stale.textContent = "";
    }
    form.addEventListener("change", () => {
      output.innerHTML = "";
      stale.textContent = "查询条件已更改，点击“运行查询”查看结果。";
    });
    form.addEventListener("submit", event => { event.preventDefault(); run(); });
    run();
    if (window.mountEnergyChat) window.mountEnergyChat(root, { days, stations, samples, metrics, resolveRange, query });
  };
})();
