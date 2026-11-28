/* =========================================================
   导入考试日程
   - 来源：CSV / TSV / TXT / XLSX 文件，或直接粘贴文本
   - 表格方向、表头位置、实际内容范围、每列含义全部由用户指定
   - 程序只按用户的选择组装数据，不自动判断列含义
   ========================================================= */
(function initExamImport() {
  const $ = id => document.getElementById(id);
  const fileInput = $('importFile'), fileNameEl = $('importFileName');
  const pickBtn = $('importPickBtn'), parseBtn = $('importParseBtn');
  const parseMsg = $('importParseMsg');
  const cfg = $('importConfig');
  const orientSel = $('importOrientation');
  const headerField = $('importHeaderRow'), startField = $('importStartRow'), endField = $('importEndRow');
  const columnsBox = $('importColumns'), previewBox = $('importPreview');
  const resultMsg = $('importResultMsg');
  const confirmBtn = $('importConfirmBtn'), cancelBtn = $('importCancelBtn');
  const sepSel = $('importSep');
  if (!parseBtn || !cfg) return;

  let rawMatrix = [];      // 解析出的二维表格
  let fieldMap = [];       // 每个字段列用户指定的类型
  let parsedRecords = [];  // 当前组装出的考试记录

  // 文件校验：扩展名白名单 + 按类型限制体积，防止超大文件把浏览器卡死
  const MAX_FILE_BYTES = {
    csv: 5 * 1024 * 1024, tsv: 5 * 1024 * 1024, txt: 5 * 1024 * 1024,
    xlsx: 10 * 1024 * 1024, xls: 10 * 1024 * 1024
  };
  const SUPPORTED_EXTS = Object.keys(MAX_FILE_BYTES);
  function fileExt(f) { return ((f && f.name ? f.name.split('.').pop() : '') || '').toLowerCase(); }
  function validateFile(f) {
    const ext = fileExt(f);
    if (!SUPPORTED_EXTS.includes(ext)) return '导入失败，请检查文件。';
    if (f.size > MAX_FILE_BYTES[ext]) {
      return '导入失败，请优化文件大小（<=' + (MAX_FILE_BYTES[ext] / (1024 * 1024)) + ' MB）';
    }
    return null;
  }
  function snack(msg) {
    if (window.mdui && mdui.snackbar) mdui.snackbar({ message: msg });
  }

  const FIELD_TYPES = [
    ['ignore',  '忽略此列'],
    ['subject', '科目名称'],
    ['date',    '日期（年月日）'],
    ['start',   '开始时间'],
    ['end',     '结束时间'],
    ['range',   '起止时间段（如 8:00-10:00）']
  ];

  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'import-msg' + (kind ? ' ' + kind : '');
  }

  if (pickBtn) pickBtn.addEventListener('click', () => fileInput && fileInput.click());

  /* ---------- 文本编码 / 分隔符（编码固定自动识别） ---------- */
  function decodeText(buf) {
    const bytes = new Uint8Array(buf);
    // 先按严格 UTF-8 试，失败则 GB18030（覆盖 txt/csv/tsv 常见中文编码）
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { return new TextDecoder('gb18030').decode(bytes); }
  }

  function detectSep(text) {
    const line = (text.split(/\r?\n/).find(l => l.trim()) || '');
    const score = s => (line.match(new RegExp(s === '\t' ? '\t' : '\\' + s, 'g')) || []).length;
    const tabs = score('\t'), commas = score(','), semis = score(';');
    const max = Math.max(tabs, commas, semis);
    if (max === 0) return '\t';
    if (max === tabs) return '\t';
    if (max === commas) return ',';
    return ';';
  }

  function splitDelimited(text, sep) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === sep && !quoted) {
        row.push(cell); cell = '';
      } else if (ch === '\n' && !quoted) {
        row.push(cell); rows.push(row); row = []; cell = '';
      } else if (ch === '\r' && !quoted) {
        // 忽略 CR
      } else {
        cell += ch;
      }
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    // 去掉尾部完全空行
    while (rows.length && rows[rows.length - 1].every(c => String(c).trim() === '')) rows.pop();
    return rows;
  }

  /* ---------- 读取来源 → 二维表 ---------- */
  // mdui-select 是自定义元素，组件未升级或清空时 value 可能读成空串，统一兜底
  function selValue(el, fallback) {
    const v = el && el.value;
    return (v === undefined || v === null || v === '') ? fallback : v;
  }
  function chosenSep(text) {
    const v = selValue(sepSel, 'auto');
    if (v === 'tab') return '\t';
    if (v === 'comma') return ',';
    if (v === 'semicolon') return ';';
    return detectSep(text);   // auto 或空值 → 自动识别
  }

  function parseFile(cb, fileOverride) {
    const f = fileOverride || (fileInput && fileInput.files && fileInput.files[0]);
    if (!f) { cb(null, '请先选择文件'); return; }
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    const reader = new FileReader();
    reader.onerror = () => cb(null, '文件读取失败');
    if (ext === 'xlsx' || ext === 'xls') {
      if (typeof XLSX === 'undefined') { cb(null, 'XLSX 解析组件未加载（src/xlsx.full.min.js）'); return; }
      reader.readAsArrayBuffer(f);
      reader.onload = () => {
        try {
          const wb = XLSX.read(new Uint8Array(reader.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const arr = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
          cb(arr, null);
        } catch (e) { cb(null, 'XLSX 解析失败：' + e.message); }
      };
    } else {
      reader.readAsArrayBuffer(f);
      reader.onload = () => {
        const text = decodeText(reader.result);
        cb(splitDelimited(text, chosenSep(text)), null);
      };
    }
  }

  function parseFromText(cb) {
    const tf = $('importText');
    const text = tf ? (tf.value || '') : '';
    if (!text.trim()) { cb(null, '请粘贴表格内容'); return; }
    cb(splitDelimited(text, chosenSep(text)), null);
  }

  /* ---------- 方向 / 范围 → 统一的字段视图 ---------- */
  function orientation() { return ((orientSel && orientSel.value) || 'vertical') === 'horizontal' ? 'horizontal' : 'vertical'; }
  function numOf(el, fallback) {
    const n = parseInt(el && el.value, 10);
    return isNaN(n) ? fallback : n;
  }
  function dims() {
    const horizontal = orientation() === 'horizontal';
    const header = numOf(headerField, 1);
    const s = numOf(startField, 2), e = numOf(endField, 6);
    const fieldCount = horizontal ? rawMatrix.length : rawMatrix.reduce((m, r) => Math.max(m, r.length), 0);
    const lo = Math.min(s, e), hi = Math.max(s, e);
    const recordCount = Math.max(0, hi - lo + 1);
    return { horizontal, header, lo, hi, fieldCount, recordCount };
  }
  function fieldLabel(f, d) {
    // 纵向：表头在第 h 行，字段是列 → rawMatrix[h-1][f]
    // 横向：表头在第 h 列，字段是行 → rawMatrix[f][h-1]
    const row = d.horizontal ? (rawMatrix[f] || []) : (rawMatrix[d.header - 1] || []);
    const v = row[d.horizontal ? d.header - 1 : f];
    return (v && String(v).trim()) || (d.horizontal ? '第 ' + (f + 1) + ' 行' : '第 ' + (f + 1) + ' 列');
  }
  function cellAt(r, f, d) {
    const n = d.lo + r;
    const v = d.horizontal ? (rawMatrix[f] || [])[n - 1] : (rawMatrix[n - 1] || [])[f];
    return v === undefined || v === null ? '' : String(v).trim();
  }
  function sampleFor(f, d) {
    const out = [];
    for (let r = 0; r < Math.min(d.recordCount, 3); r++) {
      const v = cellAt(r, f, d);
      if (v) out.push(v);
    }
    return out.join(' / ');
  }

  /* ---------- 日期 / 时间解析 ---------- */
  function normText(raw) {
    return String(raw === undefined || raw === null ? '' : raw)
      .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/：/g, ':').replace(/[－—–～~]/g, '-')
      .replace(/年|月|日|号/g, '/').trim();
  }
  function parseDate(raw) {
    const s = normText(raw);
    // 年月日分隔符统一为 /，同时兼容 2026-12-02、2026/12/02、2026.12.02
    let m = s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (m) return { y: +m[1], mo: +m[2], d: +m[3] };
    m = s.match(/(?:^|[^\d])(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.]|$)/);
    if (m) return { y: new Date().getFullYear(), mo: +m[1], d: +m[2] };
    return null;
  }
  function parseTime(raw) {
    const s = normText(raw);
    const m = s.match(/(\d{1,2}):(\d{2})/);
    if (m) return { h: +m[1], mi: +m[2] };
    return null;
  }
  function parseRange(raw) {
    const s = normText(raw);
    const parts = s.split('-').filter(x => x.trim() !== '');
    if (parts.length >= 2) {
      const a = parseTime(parts[0]), b = parseTime(parts[1]);
      if (a && b) return [a, b];
    }
    return null;
  }
  function makeDT(dateObj, t) {
    const y = dateObj ? dateObj.y : new Date().getFullYear();
    const mo = dateObj ? dateObj.mo : new Date().getMonth() + 1;
    const d = dateObj ? dateObj.d : new Date().getDate();
    return y + '-' + pad(mo) + '-' + pad(d) + 'T' + pad(t.h) + ':' + pad(t.mi);
  }
  function cellDT(raw, fallbackDate) {
    const dp = parseDate(raw) || fallbackDate;
    const t = parseTime(raw);
    return t ? makeDT(dp, t) : null;
  }

  /* ---------- 按用户指定的列含义组装考试 ---------- */
  function buildRecords() {
    const d = dims();
    const out = [];
    const errors = [];
    for (let r = 0; r < d.recordCount; r++) {
      const vals = { subject: [], date: [], start: [], end: [], range: [] };
      for (let f = 0; f < d.fieldCount; f++) {
        const type = fieldMap[f];
        if (!type || type === 'ignore' || !vals.hasOwnProperty(type)) continue;
        const v = cellAt(r, f, d);
        if (v) vals[type].push(v);
      }
      if (!vals.subject.length && !vals.start.length && !vals.range.length) continue;

      const name = (vals.subject.find(v => v.trim()) || '').trim();
      const dateText = vals.date.find(v => parseDate(v)) || '';
      const baseDate = parseDate(dateText);
      let start = null, end = null;

      if (vals.range.length) {
        const rg = parseRange(vals.range[0]);
        if (rg) {
          const rd = parseDate(vals.range[0]) || baseDate;
          start = makeDT(rd, rg[0]);
          end = makeDT(rd, rg[1]);
        }
      }
      if (!start && vals.start.length) start = cellDT(vals.start[0], baseDate);
      if (!end && vals.end.length) end = cellDT(vals.end[0], baseDate);

      if (!start) start = cellDT(vals.subject[0] || '', baseDate);
      if (start && !end) {
        // 结束时间未指定时，默认开始后 2 小时（仅占位，用户可再编辑）
        const dt = new Date(start);
        if (!isNaN(dt.getTime())) {
          dt.setHours(dt.getHours() + 2);
          end = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()) +
                'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes());
        }
      }

      if (!name || !start || !end) {
        errors.push('第 ' + (d.lo + r) + (d.horizontal ? ' 列' : ' 行') + '：缺少' +
          (!name ? '科目 ' : '') + (!start ? '开始时间 ' : '') + (!end ? '结束时间' : ''));
        continue;
      }
      out.push({ name, start, end });
    }
    return { records: out, errors };
  }

  /* ---------- 渲染用户指定列的下拉 ---------- */
  function renderColumns() {
    const d = dims();
    if (!d.fieldCount) { columnsBox.innerHTML = '<div class="import-msg err">未解析到任何字段</div>'; return; }
    while (fieldMap.length < d.fieldCount) fieldMap.push('ignore');
    fieldMap.length = d.fieldCount;

    let html = '';
    for (let f = 0; f < d.fieldCount; f++) {
      const label = escapeHtml(fieldLabel(f, d));
      const sample = escapeHtml(sampleFor(f, d));
      const opts = FIELD_TYPES.map(([v, t]) =>
        '<mdui-menu-item value="' + v + '"' + (fieldMap[f] === v ? ' selected' : '') + '>' + t + '</mdui-menu-item>'
      ).join('');
      html += '<div class="import-col-item">' +
        '<div class="import-col-name">' + label + (sample ? '<br><span style="opacity:.7">' + sample + '</span>' : '') + '</div>' +
        '<mdui-select class="imp-field-type" data-f="' + f + '" variant="outlined" label="这一列是" value="' + fieldMap[f] + '">' +
        opts + '</mdui-select></div>';
    }
    columnsBox.innerHTML = html;
    columnsBox.querySelectorAll('.imp-field-type').forEach(sel => {
      sel.addEventListener('change', () => {
        fieldMap[+sel.dataset.f] = sel.value || 'ignore';
        renderPreview();
      });
    });
  }

  /* ---------- 渲染预览 ---------- */
  function renderPreview() {
    const res = buildRecords();
    parsedRecords = res.records;
    let html = '<table><thead><tr><th>科目</th><th>开始</th><th>结束</th></tr></thead><tbody>';
    if (!parsedRecords.length) {
      html += '<tr><td colspan="3" style="color:rgb(var(--mdui-color-on-surface-variant))">请在上方为每一列指定含义后查看预览</td></tr>';
    } else {
      parsedRecords.slice(0, 12).forEach(x => {
        html += '<tr><td>' + escapeHtml(x.name) + '</td><td>' + fmtDT(x.start) + '</td><td>' + fmtDT(x.end) + '</td></tr>';
      });
    }
    html += '</tbody></table>';
    if (parsedRecords.length > 12) html += '<div class="import-msg">仅显示前 12 条，共 ' + parsedRecords.length + ' 条</div>';
    previewBox.innerHTML = html;

    const msgs = [];
    if (!parsedRecords.length) msgs.push('尚未生成有效记录。');
    else msgs.push('可导入 ' + parsedRecords.length + ' 条。');
    if (res.errors.length) msgs.push('跳过 ' + res.errors.length + ' 行：' + res.errors.slice(0, 3).join('；'));
    setMsg(resultMsg, msgs.join(' '), parsedRecords.length ? 'ok' : 'err');
    if (confirmBtn) confirmBtn.disabled = parsedRecords.length === 0;
  }

  function refreshConfig() {
    const d = dims();
    const unit = d.horizontal ? '列' : '行';
    if (headerField) headerField.setAttribute('label', '表头在第几' + unit);
    if (startField) startField.setAttribute('label', '实际内容从第几' + unit);
    if (endField) endField.setAttribute('label', '实际内容到第几' + unit);
    renderColumns();
    renderPreview();
  }

  [orientSel, headerField, startField, endField].forEach(el => {
    if (!el) return;
    el.addEventListener('change', refreshConfig);
    el.addEventListener('input', refreshConfig);
  });

  /* ---------- 解析（选择文件 / 拖入文件 / 粘贴文本共用） ---------- */
  function runParse(fileOverride, showDelay) {
    const tf = $('importText');
    const hasText = !!(tf && String(tf.value || '').trim());
    const f = fileOverride || (fileInput && fileInput.files && fileInput.files[0]);
    // 显式拖入/选中的文件优先；否则文本框有内容就解析文本
    const isFile = !!fileOverride || (!hasText && !!f);
    if (isFile) {
      const bad = validateFile(f);
      if (bad) { setMsg(parseMsg, bad, 'err'); cfg.hidden = true; snack(bad); return; }
    }
    const done = (matrix, err) => {
      if (err) { setMsg(parseMsg, err, 'err'); cfg.hidden = true; return; }
      if (!matrix || !matrix.length) { setMsg(parseMsg, '表格内容为空', 'err'); cfg.hidden = true; return; }
      rawMatrix = matrix;
      fieldMap = [];
      setMsg(parseMsg, '已解析 ' + matrix.length + ' 行 × ' +
        matrix.reduce((m, r) => Math.max(m, r.length), 0) + ' 列，请在弹出的窗口中审阅。', 'ok');
      cfg.hidden = false;
      if (isFile && f) snack('已导入：' + f.name + '。');
      // 解析成功后弹出审阅对话框（拖入场景延迟到涟漪动画结束）
      if (showDelay) setTimeout(() => openReview(matrix), showDelay);
      else openReview(matrix);
    };
    if (isFile) parseFile(done, f); else parseFromText(done);
  }
  parseBtn.addEventListener('click', () => runParse());

  if (cancelBtn) cancelBtn.addEventListener('click', () => {
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
  });

  /* =========================================================
     表格审阅对话框：自动猜测 + 可视化 + 行列功能由用户审阅
     - 程序只预填选项框，绝不自动导入
     ========================================================= */
  // “数据（一条记录）”不再是逐行/逐列选项，而由 dialog 顶部的表格方向统一决定，
  // 因此与字段角色天然互斥；表头也提升为顶层选项。逐项只保留字段角色与忽略。
  const ROLES = [
    ['ignore', '忽略'], ['subject', '科目名称'], ['date', '日期'],
    ['start', '开始时间'], ['end', '结束时间'], ['range', '起止时间段']
  ];
  const FIELD_ROLES = ['subject', 'date', 'start', 'end', 'range'];
  const ROLE_LABEL = Object.fromEntries(ROLES);
  function roleOpts(sel) {
    return ROLES.map(([v, t]) =>
      '<mdui-menu-item value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + t + '</mdui-menu-item>'
    ).join('');
  }
  function cellStr(r, c) {
    const row = rawMatrix[r];
    const v = row ? row[c] : '';
    return v === undefined || v === null ? '' : String(v).trim();
  }
  function guessOne(samples) {
    const vals = samples.map(v => String(v || '').trim()).filter(Boolean);
    if (!vals.length) return 'ignore';
    const need = Math.max(1, Math.ceil(vals.length / 2));
    if (vals.filter(v => parseRange(v)).length >= need) return 'range';
    if (vals.filter(v => parseDate(v)).length >= need) return 'date';
    if (vals.filter(v => parseTime(v)).length >= need) return 'time';
    if (vals.filter(v => !/^\d+$/.test(v) && v.length <= 12).length >= need) return 'subject';
    return 'ignore';
  }
  // 猜测整张表的结构：默认纵向，检测到首列为表头则横向。
  // force 用于用户手动切换方向后重新预填字段（'vertical' / 'horizontal'）。
  function guessLayout(force) {
    const maxCols = rawMatrix.reduce((m, r) => Math.max(m, r.length), 0);
    const isData = v => !!(parseDate(v) || parseTime(v) || parseRange(v));
    const rowHits = rawMatrix.map(row => row.reduce((n, v) => n + (isData(String(v || '').trim()) ? 1 : 0), 0));
    const colHits = Array.from({ length: maxCols }, (_, c) =>
      rawMatrix.reduce((n, row) => n + (isData(String((row[c] === undefined ? '' : row[c])).trim()) ? 1 : 0), 0));
    const firstRowHits = rowHits[0] || 0, restRowHits = rowHits.slice(1).reduce((a, b) => a + b, 0);
    const firstColHits = colHits[0] || 0, restColHits = colHits.slice(1).reduce((a, b) => a + b, 0);
    // 字段名判据：首列多为“科目/日期/起止时间”等标签 → 横向；首行多为标签 → 纵向
    const LABEL_RE = /科目|学科|课程|日期|时间|时段|起止|开始|结束|subject|date|time|start|end|range/i;
    const labelHit = v => LABEL_RE.test(String(v === undefined || v === null ? '' : v).trim());
    const rowLabelScore = (rawMatrix[0] || []).filter(labelHit).length;
    const colLabelScore = rawMatrix.filter(row => labelHit(row[0])).length;
    let autoHorizontal;
    if (rowLabelScore !== colLabelScore) autoHorizontal = colLabelScore > rowLabelScore;
    else autoHorizontal = firstColHits === 0 && restColHits > 0 && firstRowHits > 0;
    const horizontal = force === 'horizontal' ? true : (force === 'vertical' ? false : autoHorizontal);

    const rowRoles = rawMatrix.map(() => 'ignore');
    const colRoles = Array.from({ length: maxCols }, () => 'ignore');
    const guessCells = [];
    const nonEmptyRow = r => rawMatrix[r].some(v => String(v === undefined || v === null ? '' : v).trim() !== '');

    function assignFields(axisRoles, fieldCount, getSample, markCell) {
      const guesses = [];
      for (let f = 0; f < fieldCount; f++) guesses.push(guessOne(getSample(f)));
      let timeSeen = 0;
      for (let f = 0; f < fieldCount; f++) {
        let g = guesses[f];
        if (g === 'time') { g = timeSeen === 0 ? 'start' : 'end'; timeSeen++; }
        axisRoles[f] = FIELD_ROLES.indexOf(g) >= 0 ? g : 'ignore';
        if (FIELD_ROLES.indexOf(g) >= 0) {
          const sample = getSample(f).find(v => String(v || '').trim());
          if (sample) markCell(f, sample);
        }
      }
    }

    if (!horizontal) {
      if (rawMatrix.length) rowRoles[0] = 'header';
      for (let r = 1; r < rawMatrix.length; r++) if (nonEmptyRow(r)) rowRoles[r] = 'record';
      assignFields(colRoles, maxCols,
        f => rawMatrix.slice(1).map(row => row[f]),
        (f, sample) => {
          const r = rawMatrix.slice(1).findIndex(row => String(row[f] || '').trim() === String(sample).trim());
          guessCells.push({ r: r + 1, c: f });
        });
    } else {
      if (maxCols) colRoles[0] = 'header';
      for (let c = 1; c < maxCols; c++) {
        if (rawMatrix.some(row => String(row[c] === undefined ? '' : row[c]).trim())) colRoles[c] = 'record';
      }
      assignFields(rowRoles, rawMatrix.length,
        r => Array.from({ length: maxCols }, (_, c) => rawMatrix[r][c]),
        (r, sample) => {
          const c = Array.from({ length: maxCols }, (_, i) => i)
            .find(i => String(rawMatrix[r][i] || '').trim() === String(sample).trim());
          guessCells.push({ r, c });
        });
    }
    const header = horizontal
      ? (colRoles.length > 0 && colRoles[0] === 'header')
      : (rowRoles.length > 0 && rowRoles[0] === 'header');
    return { rowRoles, colRoles, guessCells, horizontal, maxCols, header };
  }

  /* ---------- 审阅表格：mdui-dropdown 角色选项 + 顶层方向/表头选项 ---------- */
  function rvOrientationValue() {
    const seg = $('rvOrientation');
    if (!seg) return 'vertical';
    let v = seg.value || seg.getAttribute('data-orientation');
    if (!v) {
      const btn = seg.querySelector('mdui-segmented-button[selected]');
      if (btn) v = btn.getAttribute('value');
    }
    return v === 'horizontal' ? 'horizontal' : 'vertical';
  }
  function rvHeaderChecked() {
    const el = $('rvHeader');
    if (!el) return true;
    if (typeof el.checked === 'boolean') return el.checked;
    return el.hasAttribute('checked');
  }
  function roleDropdown(axis, index, value, disabled) {
    const v = FIELD_ROLES.indexOf(value) >= 0 ? value : 'ignore';
    const cls = axis === 'col' ? 'rv-col-role' : 'rv-row-role';
    const idxAttr = axis === 'col' ? 'data-c' : 'data-r';
    const trigText = disabled ? (axis === 'col' ? '数据记录（按列）' : '数据记录（按行）') : ROLE_LABEL[v];
    return '<mdui-dropdown class="rv-role-dd ' + cls + '" ' + idxAttr + '="' + index + '"'
      + ' data-value="' + v + '"' + (disabled ? ' disabled' : '') + '>'
      + '<button type="button" slot="trigger" class="rv-role-trigger">' + trigText + '</button>'
      + '<mdui-menu selects="single" value="' + v + '" class="rv-role-menu">' + roleOpts(v) + '</mdui-menu>'
      + '</mdui-dropdown>';
  }
  function rvRoleValue(dd) {
    if (!dd) return 'ignore';
    const menu = dd.querySelector('mdui-menu');
    let v = menu && menu.value;
    if (!v && menu) v = menu.getAttribute('value');
    if (!v && menu) {
      const selected = menu.querySelector('mdui-menu-item[selected]');
      if (selected) v = selected.getAttribute('value');
    }
    if (!v) v = dd.getAttribute('data-value');
    return FIELD_ROLES.indexOf(v) >= 0 || v === 'ignore' ? v : 'ignore';
  }
  function setRvRoleValue(dd, value) {
    if (!dd) return;
    const v = FIELD_ROLES.indexOf(value) >= 0 ? value : 'ignore';
    dd.setAttribute('data-value', v);
    const menu = dd.querySelector('mdui-menu');
    if (menu) {
      menu.setAttribute('value', v);
      try { menu.value = v; } catch (_) {}
      menu.querySelectorAll('mdui-menu-item').forEach(item => {
        if (item.getAttribute('value') === v) item.setAttribute('selected', '');
        else item.removeAttribute('selected');
      });
    }
    const trig = dd.querySelector('.rv-role-trigger');
    if (trig) trig.textContent = ROLE_LABEL[v];
  }
  // 把审阅结果同步回老配置区（保留原有手动配置流程，不让其失效）
  function syncLegacyConfigFromReview() {
    const rvTable = $('rvTable');
    if (!rvTable || !rawMatrix.length) return;
    const horizontal = rvOrientationValue() === 'horizontal';
    const roles = Array.from(rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role')).map(rvRoleValue);
    if (orientSel) orientSel.value = horizontal ? 'horizontal' : 'vertical';
    if (headerField) headerField.value = '1';
    if (startField) startField.value = '2';
    if (endField) endField.value = String(horizontal ? roles.length : rawMatrix.length);
    fieldMap = roles.map(v => FIELD_ROLES.indexOf(v) >= 0 ? v : 'ignore');
    try { refreshConfig(); } catch (_) {}
  }
  // 方向切换：非字段侧 dropdown 禁用；字段侧按新方向重新预填（或保留用户已选）
  function applyReviewOrientation(reguess) {
    const rvTable = $('rvTable');
    if (!rvTable) return;
    const ori = rvOrientationValue();
    const horizontal = ori === 'horizontal';
    const seg = $('rvOrientation');
    if (seg) {
      seg.setAttribute('data-orientation', ori);
      if (seg.value !== ori) seg.value = ori;
    }
    const headerEl = $('rvHeader');
    if (headerEl) headerEl.textContent = horizontal ? '首列是表头' : '首行是表头';
    if (reguess) {
      const g = guessLayout(ori);
      const roles = horizontal ? g.rowRoles : g.colRoles;
      rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role')
        .forEach((dd, i) => setRvRoleValue(dd, roles[i]));
    }
    rvTable.querySelectorAll('.rv-col-role').forEach(dd => {
      const off = horizontal;
      dd.disabled = off;
      if (off) dd.setAttribute('disabled', ''); else dd.removeAttribute('disabled');
      const trig = dd.querySelector('.rv-role-trigger');
      if (trig) trig.textContent = off ? '数据记录（按列）' : ROLE_LABEL[rvRoleValue(dd)];
    });
    rvTable.querySelectorAll('.rv-row-role').forEach(dd => {
      const off = !horizontal;
      dd.disabled = off;
      if (off) dd.setAttribute('disabled', ''); else dd.removeAttribute('disabled');
      const trig = dd.querySelector('.rv-role-trigger');
      if (trig) trig.textContent = off ? '数据记录（按行）' : ROLE_LABEL[rvRoleValue(dd)];
    });
    syncLegacyConfigFromReview();
    updateReviewCount();
  }

  function openReview(matrix) {
    rawMatrix = matrix;
    const rvTable = $('rvTable');
    if (!rvTable) return;
    const g = guessLayout();
    let html = '<thead><tr><th class="rv-corner"><span class="rv-idx">行 ＼ 列</span></th>';
    for (let c = 0; c < g.maxCols; c++) {
      html += '<th><div class="rv-idx">列 ' + (c + 1) + '</div>'
        + roleDropdown('col', c, g.colRoles[c], g.horizontal) + '</th>';
    }
    html += '</tr></thead><tbody>';
    rawMatrix.forEach((row, r) => {
      html += '<tr><th class="rv-rowhead"><div class="rv-idx">第 ' + (r + 1) + ' 行</div>'
        + roleDropdown('row', r, g.rowRoles[r], !g.horizontal) + '</th>';
      for (let c = 0; c < g.maxCols; c++) {
        const marked = g.guessCells.some(x => x.r === r && x.c === c);
        const v = cellStr(r, c);
        html += '<td' + (marked ? ' class="rv-cell-guess"' : '') + ' title="' + escapeHtml(v) + '">' + escapeHtml(v) + '</td>';
      }
      html += '</tr>';
    });
    html += '</tbody>';
    rvTable.innerHTML = html;
    rvTable.querySelectorAll('.rv-role-dd').forEach(dd => {
      const menu = dd.querySelector('mdui-menu');
      if (!menu) return;
      menu.addEventListener('change', () => {
        setRvRoleValue(dd, rvRoleValue(dd));
        syncLegacyConfigFromReview();
        updateReviewCount();
      });
    });
    const seg = $('rvOrientation');
    if (seg) {
      const ori = g.horizontal ? 'horizontal' : 'vertical';
      seg.setAttribute('data-orientation', ori);
      if (seg.value !== ori) seg.value = ori;
    }
    const headerEl = $('rvHeader');
    if (headerEl) {
      if (typeof headerEl.checked === 'boolean') headerEl.checked = !!g.header;
      if (g.header) headerEl.setAttribute('checked', '');
      else headerEl.removeAttribute('checked');
    }
    applyReviewOrientation(false);
    const dlg = $('tableReviewDialog');
    if (dlg) dlg.open = true;
  }

  function assembleVals(vals) {
    const name = (vals.subject.find(v => v.trim()) || '').trim();
    const dateText = vals.date.find(v => parseDate(v)) || '';
    const baseDate = parseDate(dateText);
    let start = null, end = null;
    if (vals.range.length) {
      const rg = parseRange(vals.range[0]);
      if (rg) {
        const rd = parseDate(vals.range[0]) || baseDate;
        start = makeDT(rd, rg[0]); end = makeDT(rd, rg[1]);
      }
    }
    if (!start && vals.start.length) start = cellDT(vals.start[0], baseDate);
    if (!end && vals.end.length) end = cellDT(vals.end[0], baseDate);
    if (!start) start = cellDT(vals.subject[0] || '', baseDate);
    if (start && !end) {
      const dt = new Date(start);
      if (!isNaN(dt.getTime())) {
        dt.setHours(dt.getHours() + 2);
        end = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate())
          + 'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes());
      }
    }
    return (name && start && end) ? { name, start, end } : null;
  }

  function collectReview() {
    const rvTable = $('rvTable');
    if (!rvTable) return { records: [], errors: 0 };
    // 记录由顶层方向决定；字段角色只从可用的一侧 dropdown 读取，两者互斥
    const horizontal = rvOrientationValue() === 'horizontal';
    const withHeader = rvHeaderChecked();
    const fields = Array.from(rvTable.querySelectorAll(horizontal ? '.rv-row-role' : '.rv-col-role'))
      .map((dd, f) => ({ f, type: rvRoleValue(dd) }))
      .filter(x => FIELD_ROLES.indexOf(x.type) >= 0);
    const records = [];
    let errors = 0;
    function addFrom(getValue) {
      const vals = { subject: [], date: [], start: [], end: [], range: [] };
      fields.forEach(({ f, type }) => {
        const v = getValue(f);
        if (v) vals[type].push(v);
      });
      const rec = assembleVals(vals);
      if (rec) records.push(rec); else errors++;
    }
    const nonEmpty = arr => arr.some(v => String(v === undefined || v === null ? '' : v).trim() !== '');
    if (horizontal) {
      const maxCols = rvTable.querySelectorAll('thead th').length - 1;
      for (let c = 0; c < maxCols; c++) {
        if (withHeader && c === 0) continue;
        if (!nonEmpty(rawMatrix.map(row => row[c]))) continue;
        addFrom(f => cellStr(f, c));
      }
    } else {
      for (let r = 0; r < rawMatrix.length; r++) {
        if (withHeader && r === 0) continue;
        if (!nonEmpty(rawMatrix[r])) continue;
        addFrom(f => cellStr(r, f));
      }
    }
    return { records, errors };
  }

  function updateReviewCount() {
    const el = $('rvCount');
    if (!el) return;
    const { records, errors } = collectReview();
    el.textContent = '按当前选项可导入 ' + records.length + ' 条考试'
      + (errors ? '（' + errors + ' 行/列信息不足，将被跳过）' : '');
    const btn = $('rvConfirm');
    if (btn) {
      btn.disabled = records.length === 0;
      if (records.length === 0) btn.setAttribute('disabled', '');
      else btn.removeAttribute('disabled');
    }
  }

  /* ---------- 确认导入（追加到现有日程） ---------- */
  if (confirmBtn) confirmBtn.addEventListener('click', () => {
    const res = buildRecords();
    if (!res.records.length) { mdui.snackbar({ message: '没有可导入的记录' }); return; }
    const list = getExams();
    res.records.forEach(x => {
      list.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: x.name, start: x.start, end: x.end
      });
    });
    saveExams(list);
    mdui.snackbar({ message: '已导入 ' + res.records.length + ' 条考试日程' });
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
    fileInput && (fileInput.value = '');
    if (fileNameEl) fileNameEl.textContent = '未选择文件';
    render();
    // 让“按天添加”视图立即显示刚导入的考试
    if (typeof window.refreshExamDays === 'function') window.refreshExamDays();
  });

  /* ---------- 审阅对话框：用户手动确认导入（程序绝不自动确认） ---------- */
  const rvDialog = $('tableReviewDialog');
  const rvCancelBtn = $('rvCancel'), rvConfirmBtn = $('rvConfirm');
  if (rvCancelBtn) rvCancelBtn.addEventListener('click', () => {
    if (rvDialog) rvDialog.open = false;
  });
  // 顶层方向 / 表头选项：方向决定哪一侧 dropdown 被禁用，并重新预填字段
  const rvOriSeg = $('rvOrientation'), rvHeaderEl = $('rvHeader');
  if (rvOriSeg) rvOriSeg.addEventListener('change', () => applyReviewOrientation(true));
  if (rvHeaderEl) rvHeaderEl.addEventListener('change', () => {
    syncLegacyConfigFromReview();
    updateReviewCount();
  });
  if (rvConfirmBtn) rvConfirmBtn.addEventListener('click', () => {
    const res = collectReview();
    if (!res.records.length) { mdui.snackbar({ message: '请在可用一侧指定字段，或调整表格方向，生成至少一条记录' }); return; }
    const list = getExams();
    res.records.forEach(x => {
      list.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: x.name, start: x.start, end: x.end
      });
    });
    saveExams(list);
    mdui.snackbar({ message: '已导入 ' + res.records.length + ' 条考试日程' });
    if (rvDialog) rvDialog.open = false;
    cfg.hidden = true;
    rawMatrix = []; fieldMap = []; parsedRecords = [];
    setMsg(parseMsg, '');
    fileInput && (fileInput.value = '');
    if (fileNameEl) fileNameEl.textContent = '未选择文件';
    render();
    if (typeof window.refreshExamDays === 'function') window.refreshExamDays();
  });

  if (fileInput) fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0];
    if (fileNameEl) fileNameEl.textContent = f ? f.name : '未选择文件';
    setMsg(parseMsg, '');
    // 选定文件即自动解析并弹出审阅对话框
    if (f) runParse(f);
  });

  /* ---------- 拖动文件导入（仅计划管理页） + 涟漪动画 ---------- */
  const planOverlay = $('planPageOverlay');
  const dropRipple = $('dropRipple');
  const dropRippleMask = $('dropRippleMask');
  const dropCursorGlow = $('dropCursorGlow');

  function isPlanVisible() {
    return !!(planOverlay && planOverlay.classList.contains('active') &&
      planOverlay.getAttribute('aria-hidden') !== 'true');
  }

  let rippleDragDepth = 0, ripplePhase = 'idle', rippleRaf = 0;
  let rippleCX = 0, rippleCY = 0, rippleR = 0;
  let rippleStartR = 0, rippleStartCX = 0, rippleStartCY = 0;
  let rippleTargetX = 0, rippleTargetY = 0, rippleStartTime = 0;
  let glowTimer = null, rippleDelayTimer = null;
  let lastDragX = 0, lastDragY = 0, lastDragT = 0;
  let velocityX = 0, velocityY = 0;
  const VELOCITY_SMOOTH = 0.5, MIN_SPEED = 150;
  const RIPPLE_DELAY_MS = 80, RIPPLE_EXPAND_MS = 720;
  const RIPPLE_SHRINK_MS = 520, RIPPLE_COLLAPSE_MS = 640, GLOW_DELAY_MS = 100;
  const EDGE_FEATHER = 2;

  function resetVelocity() { velocityX = 0; velocityY = 0; lastDragT = 0; }
  function rippleMaxRadius(x, y) {
    const w = window.innerWidth, h = window.innerHeight;
    return Math.max(
      Math.hypot(x, y), Math.hypot(w - x, y),
      Math.hypot(x, h - y), Math.hypot(w - x, h - y)
    );
  }
  function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  let rippleLastClip = '', rippleLastMask = '';
  function applyRippleMask() {
    if (!dropRippleMask) return;
    const r = Math.max(0, rippleR);

    // 松手收尾：反向涟漪。深色蒙版保持铺满，但从中挖出随松手点长大的透明圆，
    // 圆内变清晰、圆外仍是深色；不是再扩散一次同色圆。
    if (ripplePhase === 'collapse') {
      const grad = `radial-gradient(circle at ${rippleCX}px ${rippleCY}px,`
        + ` transparent 0px, transparent ${r}px, #000 ${r + EDGE_FEATHER}px)`;
      if (grad === rippleLastMask) return;
      rippleLastMask = grad;
      rippleLastClip = '';
      dropRippleMask.style.clipPath = 'none';
      dropRippleMask.style.webkitMaskImage = grad;
      dropRippleMask.style.maskImage = grad;
      return;
    }

    // 进入/拖动/离开阶段：正向 clip，深色圆从指针处扩散或收回
    if (rippleLastMask) {
      rippleLastMask = '';
      rippleLastClip = '';
      dropRippleMask.style.webkitMaskImage = '';
      dropRippleMask.style.maskImage = '';
    }
    const clip = `circle(${r}px at ${rippleCX}px ${rippleCY}px)`;
    if (clip === rippleLastClip) return;
    rippleLastClip = clip;
    dropRippleMask.style.clipPath = clip;
  }
  function resetRipple() {
    ripplePhase = 'idle'; rippleRaf = 0; rippleStartTime = 0;
    rippleLastClip = ''; rippleLastMask = '';
    if (dropRippleMask) {
      dropRippleMask.style.clipPath = '';
      dropRippleMask.style.webkitMaskImage = '';
      dropRippleMask.style.maskImage = '';
    }
    if (dropRipple) dropRipple.classList.remove('visible', 'covered');
  }
  function rippleLoop(ts) {
    if (ripplePhase === 'idle') { rippleRaf = 0; rippleStartTime = 0; return; }
    if (!rippleStartTime) rippleStartTime = ts;
    const elapsed = ts - rippleStartTime;
    if (ripplePhase === 'expand') {
      const t = Math.min(1, elapsed / RIPPLE_EXPAND_MS);
      rippleR = easeOutExpo(t) * (rippleMaxRadius(rippleCX, rippleCY) + 60);
      applyRippleMask();
      if (t >= 1) { ripplePhase = 'hold'; rippleRaf = 0; rippleStartTime = 0; return; }
    } else if (ripplePhase === 'hold') {
      rippleRaf = 0; return;
    } else if (ripplePhase === 'shrink') {
      const t = Math.min(1, elapsed / RIPPLE_SHRINK_MS);
      const eased = easeInOutCubic(t);
      rippleCX = rippleStartCX + (rippleTargetX - rippleStartCX) * eased;
      rippleCY = rippleStartCY + (rippleTargetY - rippleStartCY) * eased;
      rippleR = rippleStartR * (1 - eased);
      applyRippleMask();
      if (t >= 1) { resetRipple(); return; }
    } else if (ripplePhase === 'collapse') {
      const maxR = rippleMaxRadius(rippleCX, rippleCY) + 90;
      const t = Math.min(1, elapsed / RIPPLE_COLLAPSE_MS);
      rippleR = easeOutExpo(t) * maxR;
      applyRippleMask();
      if (t >= 1) { resetRipple(); return; }
    }
    rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function startRippleExpand(x, y) {
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    ripplePhase = 'expand';
    rippleCX = x; rippleCY = y; rippleR = 0; rippleStartTime = 0; rippleLastClip = '';
    lastDragX = x; lastDragY = y; resetVelocity();
    if (dropRipple) {
      dropRipple.classList.add('visible');
      dropRipple.classList.remove('covered');
    }
    if (dropCursorGlow) {
      dropCursorGlow.style.left = x + 'px';
      dropCursorGlow.style.top = y + 'px';
    }
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
    glowTimer = setTimeout(() => {
      glowTimer = null;
      if ((ripplePhase === 'expand' || ripplePhase === 'hold') && dropRipple) {
        dropRipple.classList.add('covered');
      }
    }, GLOW_DELAY_MS);
  }
  function updateRippleCursor(x, y) {
    if ((ripplePhase === 'expand' || ripplePhase === 'hold') && dropCursorGlow) {
      dropCursorGlow.style.left = x + 'px';
      dropCursorGlow.style.top = y + 'px';
    }
  }
  function startRippleShrink() {
    if (ripplePhase === 'idle') { if (dropRipple) dropRipple.classList.remove('visible', 'covered'); return; }
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    rippleStartCX = rippleCX; rippleStartCY = rippleCY; rippleStartR = rippleR;
    let ux = 0, uy = 0, hasDir = false;
    const speed = Math.hypot(velocityX, velocityY);
    if (speed >= MIN_SPEED) { ux = velocityX / speed; uy = velocityY / speed; hasDir = true; }
    if (!hasDir) {
      const dx = lastDragX - rippleStartCX, dy = lastDragY - rippleStartCY;
      const len = Math.hypot(dx, dy);
      if (len >= 8) { ux = dx / len; uy = dy / len; hasDir = true; }
    }
    if (!hasDir) {
      const w = window.innerWidth, h = window.innerHeight;
      const dL = lastDragX, dR = w - lastDragX, dT = lastDragY, dB = h - lastDragY;
      const minD = Math.min(dL, dR, dT, dB);
      if (minD === dL) { ux = -1; uy = 0; } else if (minD === dR) { ux = 1; uy = 0; }
      else if (minD === dT) { ux = 0; uy = -1; } else { ux = 0; uy = 1; }
    }
    const screenDiag = Math.hypot(window.innerWidth, window.innerHeight);
    const slideDist = Math.max(screenDiag * 0.5, rippleStartR * 0.8, 200);
    rippleTargetX = rippleStartCX + ux * slideDist;
    rippleTargetY = rippleStartCY + uy * slideDist;
    ripplePhase = 'shrink'; rippleStartTime = 0;
    if (dropRipple) dropRipple.classList.remove('covered');
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function startRippleCollapse(x, y) {
    if (ripplePhase === 'idle') { if (dropRipple) dropRipple.classList.remove('visible', 'covered'); return; }
    if (glowTimer) { clearTimeout(glowTimer); glowTimer = null; }
    ripplePhase = 'collapse'; rippleCX = x; rippleCY = y; rippleR = 0;
    rippleStartTime = 0; rippleLastClip = ''; rippleLastMask = '';
    if (dropRipple) dropRipple.classList.remove('covered');
    applyRippleMask();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(rippleLoop);
  }
  function isFileDrag(e) {
    const dt = e.dataTransfer;
    if (!dt || !dt.types) return false;
    for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
    return false;
  }

  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    rippleDragDepth++;
    if (rippleDragDepth === 1) {
      const startX = e.clientX, startY = e.clientY;
      if (rippleDelayTimer) clearTimeout(rippleDelayTimer);
      rippleDelayTimer = setTimeout(() => {
        rippleDelayTimer = null;
        if (isPlanVisible()) startRippleExpand(startX, startY);
      }, RIPPLE_DELAY_MS);
    }
  });
  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    const now = performance.now();
    if (lastDragT > 0) {
      const dt = (now - lastDragT) / 1000;
      if (dt > 0.001 && dt < 0.3) {
        velocityX = velocityX * VELOCITY_SMOOTH + ((e.clientX - lastDragX) / dt) * (1 - VELOCITY_SMOOTH);
        velocityY = velocityY * VELOCITY_SMOOTH + ((e.clientY - lastDragY) / dt) * (1 - VELOCITY_SMOOTH);
      }
    }
    lastDragT = now; lastDragX = e.clientX; lastDragY = e.clientY;
    updateRippleCursor(e.clientX, e.clientY);
  });
  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    rippleDragDepth = Math.max(0, rippleDragDepth - 1);
    if (rippleDragDepth === 0) {
      if (rippleDelayTimer) { clearTimeout(rippleDelayTimer); rippleDelayTimer = null; return; }
      startRippleShrink();
    }
  });
  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    if (!isPlanVisible()) { e.preventDefault(); return; }
    e.preventDefault();
    rippleDragDepth = 0;
    if (rippleDelayTimer) { clearTimeout(rippleDelayTimer); rippleDelayTimer = null; }
    startRippleCollapse(e.clientX, e.clientY);

    const files = e.dataTransfer && e.dataTransfer.files;
    const file = files && files[0];
    if (!file) return;
    // 扩展名/体积校验与 snackbar 提示统一由 runParse 处理
    if (fileNameEl) fileNameEl.textContent = file.name;
    setMsg(parseMsg, '');
    // 延迟到涟漪收尾动画结束再弹审阅对话框
    runParse(file, 700);
  });
  window.addEventListener('resize', () => {
    if (ripplePhase === 'expand' || ripplePhase === 'hold') {
      rippleR = rippleMaxRadius(rippleCX, rippleCY) + 60;
      applyRippleMask();
    }
  });
})();
