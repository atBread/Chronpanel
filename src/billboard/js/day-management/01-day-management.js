
/* =========================================================
   分天管理：日期卡在前 + 科目小卡堆叠在后 + 侧边栏管理当天科目
   视觉/交互参考 AstroBox 创作者主页「合集」的卡片堆叠：
   卡片错层、轻微旋转、悬停/激活时向后展开；动画只改 transform / opacity。
   ========================================================= */
(function initExamDays() {
  const examDays = document.getElementById('examDays');
  if (!examDays) return;

  const BASE_SUBJECTS = [
    ['语文', '语'], ['数学', '数'], ['英语', '英'],
    ['物理', '物'], ['化学', '化'], ['生物', '生'],
    ['政治', '政'], ['历史', '史'], ['地理', '地']
  ];

  const drawer = document.getElementById('daySubjectDrawer');
  const scrim = document.getElementById('dayDrawerScrim');
  const drawerDate = document.getElementById('dayDrawerDate');
  const drawerList = document.getElementById('dayDrawerList');
  const drawerEditor = document.getElementById('dayDrawerEditor');
  const drawerAddBtn = document.getElementById('drawerAddSubjectBtn');
  let activeDayId = null;
  let highlightExamId = null;

  function dayLocalDateString(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }
  function dayExamDateString(exam) {
    const date = new Date(exam.start);
    return Number.isNaN(date.getTime()) ? '' : dayLocalDateString(date);
  }
  function createExamDayRecord(date) {
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date };
  }
  function formatDayExamTime(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : pad(date.getHours()) + ':' + pad(date.getMinutes());
  }
  function getDaySubjects() {
    const stored = (typeof getStoredCustomSubjects === 'function') ? getStoredCustomSubjects() : [];
    return BASE_SUBJECTS.concat(stored.map(name => [name, (name || '科').slice(0, 1)]));
  }
  function subjectGridHtml() {
    return getDaySubjects().map(([name, label]) =>
      `<button class="subject-grid-button" type="button" data-subject="${escapeHtml(name)}">${escapeHtml(label)}</button>`
    ).join('');
  }
  function subjectLabel(name) {
    const found = getDaySubjects().find(item => item[0] === name);
    return found ? found[1] : (name || '科').slice(0, 1);
  }
  if (drawer) {
    const grid = drawer.querySelector('.subject-grid');
    if (grid) grid.innerHTML = subjectGridHtml();
  }

  // 九宫格 fixed 定位：锚定到当前 picker，浮出滚动容器之外
  function positionSubjectDropdown(picker, dropdown) {
    if (!picker || !dropdown) return;
    const rect = picker.getBoundingClientRect();
    const width = Math.max(rect.width, 260);
    const left = Math.min(Math.max(rect.left, 8), Math.max(8, window.innerWidth - width - 8));
    dropdown.style.setProperty('--dd-width', width + 'px');
    dropdown.style.setProperty('--dd-left', left + 'px');
    const wasOpen = dropdown.classList.contains('open');
    if (!wasOpen) dropdown.classList.add('open');
    const h = dropdown.offsetHeight;
    let top = rect.bottom + 6;
    if (top + h > window.innerHeight - 8) {
      const above = rect.top - h - 6;
      top = above > 8 ? above : Math.max(8, window.innerHeight - h - 8);
    }
    dropdown.style.setProperty('--dd-top', Math.max(8, top) + 'px');
    if (!wasOpen) dropdown.classList.remove('open');
  }
  function repositionOpenDropdowns() {
    document.querySelectorAll('.subject-dropdown.open').forEach(dd => {
      const picker = dd.parentElement.querySelector('.subject-picker');
      if (picker) positionSubjectDropdown(picker, dd);
    });
  }
  function toggleSubjectPicker(picker) {
    const dropdown = picker.parentElement.querySelector('.subject-dropdown');
    if (!dropdown) return;
    const shouldOpen = !dropdown.classList.contains('open');
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
    if (shouldOpen) {
      dropdown.querySelectorAll('.subject-grid-button').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.subject === picker.dataset.subject);
      });
      positionSubjectDropdown(picker, dropdown);
      dropdown.classList.add('open');
    }
  }

  function getDayExams(day) {
    return getExams()
      .filter(exam => dayExamDateString(exam) === day.date)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }
  function smallCardHtml(exam, index) {
    const i = Math.min(index, 4);
    const highlighted = String(exam.id) === highlightExamId ? ' highlight' : '';
    return `<button type="button" class="stack-subject-card${highlighted}" style="--i:${i}; z-index:${40 - i}" data-exam-id="${escapeHtml(String(exam.id))}">
      <span class="stack-subject-badge">${escapeHtml(subjectLabel(exam.name))}</span>
      <span class="stack-subject-info">
        <span class="stack-subject-name">${escapeHtml(exam.name)}</span>
        <span class="stack-subject-time">${escapeHtml(formatDayExamTime(exam.start))} — ${escapeHtml(formatDayExamTime(exam.end))}</span>
      </span>
    </button>`;
  }
  function drawerSubjectHtml(exam) {
    const highlighted = String(exam.id) === highlightExamId ? ' highlight' : '';
    return `<div class="drawer-subject${highlighted}" data-exam-id="${escapeHtml(String(exam.id))}">
      <span class="stack-subject-badge">${escapeHtml(subjectLabel(exam.name))}</span>
      <div class="drawer-subject-info">
        <div class="drawer-subject-name">${escapeHtml(exam.name)}</div>
        <div class="drawer-subject-time">${escapeHtml(formatDayExamTime(exam.start))} — ${escapeHtml(formatDayExamTime(exam.end))}</div>
      </div>
      <mdui-button-icon class="day-subject-delete" data-id="${escapeHtml(String(exam.id))}" icon="delete_outline" title="删除科目"></mdui-button-icon>
    </div>`;
  }
  function renderDrawerList(day) {
    if (!drawerList) return;
    const exams = getDayExams(day);
    drawerList.innerHTML = exams.length
      ? exams.map(drawerSubjectHtml).join('')
      : '<div class="empty day-empty">当天暂无科目，点下方按钮添加</div>';
    if (drawerDate) drawerDate.textContent = day.date || '--';
  }
  function renderDaySubjectCards(day) {
    const stack = Array.from(examDays.querySelectorAll('.exam-day-column'))
      .find(item => item.dataset.dayId === day.id);
    if (!stack) return;
    const exams = getDayExams(day);
    const layer = stack.querySelector('.stack-subject-layer');
    if (layer) layer.innerHTML = exams.map(smallCardHtml).join('');
    const count = stack.querySelector('.stack-count');
    if (count) count.textContent = exams.length + ' 个科目';
    if (activeDayId === day.id) renderDrawerList(day);
  }

  function renderExamDays() {
    examDays.innerHTML = examDayRecords.map((day, index) => `
      <div class="exam-day-column exam-day-stack${activeDayId === day.id ? ' drawer-active' : ''}" data-day-id="${escapeHtml(day.id)}">
        <div class="stack-deck">
          <div class="stack-subject-layer"></div>
          <div class="stack-front-card">
            <div class="stack-front-head">
              <span class="stack-front-title">第${index + 1}个考试日</span>
              <mdui-button-icon class="day-delete" data-day-id="${escapeHtml(day.id)}" icon="delete_outline" title="删除该考试日" variant="standard"></mdui-button-icon>
            </div>
            <mdui-text-field class="day-date-input" label="考试日期" variant="outlined" type="date" value="${escapeHtml(day.date)}"></mdui-text-field>
            <div class="stack-front-foot">
              <span class="stack-count">0 个科目</span>
              <mdui-button class="stack-view-btn" variant="text" data-view-day="${escapeHtml(day.id)}">查看全部</mdui-button>
            </div>
            <mdui-button class="day-add-subject" variant="tonal" icon="add">添加科目</mdui-button>
          </div>
        </div>
      </div>
    `).join('')
      + '<mdui-button id="addExamDayBtn" class="add-exam-day-column" variant="tonal" icon="add">增加考试日</mdui-button>';
    examDayRecords.forEach(renderDaySubjectCards);
    if (window.updatePlanColumnScroll) window.updatePlanColumnScroll();
  }

  function openDrawerEditor() {
    if (!drawerEditor || !drawerAddBtn) return;
    drawerEditor.classList.add('open');
    drawerAddBtn.classList.add('is-hidden');
  }
  function closeDrawerEditor() {
    if (!drawerEditor || !drawerAddBtn) return;
    drawerEditor.classList.remove('open');
    drawerAddBtn.classList.remove('is-hidden');
    drawerEditor.querySelectorAll('.day-time-input').forEach(input => { input.value = ''; });
    const picker = drawerEditor.querySelector('.subject-picker');
    if (picker) { picker.dataset.subject = ''; picker.textContent = '选择科目'; }
    const dropdown = drawerEditor.querySelector('.subject-dropdown');
    if (dropdown) dropdown.classList.remove('open');
  }
  function openDrawer(dayId, examId, openEditor) {
    const day = examDayRecords.find(item => item.id === dayId);
    if (!day || !drawer || !scrim) return;
    activeDayId = dayId;
    highlightExamId = examId || null;
    examDays.querySelectorAll('.exam-day-column').forEach(stack => {
      stack.classList.toggle('drawer-active', stack.dataset.dayId === dayId);
    });
    renderDrawerList(day);
    if (openEditor) openDrawerEditor();
    else closeDrawerEditor();
    drawer.classList.add('open');
    scrim.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer() {
    if (!drawer || !scrim) return;
    examDays.querySelectorAll('.exam-day-column.drawer-active').forEach(stack => {
      stack.classList.remove('drawer-active');
    });
    examDays.querySelectorAll('.stack-subject-card.highlight').forEach(card => {
      card.classList.remove('highlight');
    });
    drawer.classList.remove('open');
    scrim.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('.subject-dropdown').forEach(dd => dd.classList.remove('open'));
    closeDrawerEditor();
    activeDayId = null;
    highlightExamId = null;
  }

  function refreshDayRecords() {
    const dates = Array.from(new Set(getExams().map(dayExamDateString).filter(Boolean))).sort();
    examDayRecords = dates.map(createExamDayRecord);
    if (!examDayRecords.length) examDayRecords.push(createExamDayRecord(dayLocalDateString(new Date())));
  }

  let examDayRecords = [];
  refreshDayRecords();
  renderExamDays();

  // 对外暴露：导入/删除等改变考试数据后立即重建分天视图
  window.refreshExamDays = () => {
    refreshDayRecords();
    renderExamDays();
    closeDrawer();
  };
  const openPlanBtn = document.getElementById('openPlanBtn');
  if (openPlanBtn) openPlanBtn.addEventListener('click', () => {
    refreshDayRecords();
    renderExamDays();
    closeDrawer();
  });
  if (scrim) scrim.addEventListener('click', closeDrawer);
  const drawerCloseBtn = document.getElementById('dayDrawerClose');
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);

  // 复用已有自定义科目对话框：仅记录“从分天编辑器打开的自定义”，不改主科目下拉原有逻辑
  const dayDialog = document.getElementById('customSubjectDialog');
  const dayCustomInput = document.getElementById('customSubjectInput');
  const dayConfirm = document.getElementById('customSubjectConfirm');
  const dayCancel = document.getElementById('customSubjectCancel');
  let dayPickerAwaitingCustom = false, dayActivePicker = null, dayPendingCustomName = '';

  if (dayConfirm) dayConfirm.addEventListener('click', () => {
    if (!dayPickerAwaitingCustom) return;
    dayPendingCustomName = (dayCustomInput.value || '').trim();
    if (dayPendingCustomName && dayActivePicker) {
      dayActivePicker.dataset.subject = dayPendingCustomName;
      dayActivePicker.textContent = '科目：' + dayPendingCustomName;
    }
    document.querySelectorAll('.subject-grid').forEach(grid => { grid.innerHTML = subjectGridHtml(); });
  });
  if (dayCancel) dayCancel.addEventListener('click', () => { dayPendingCustomName = ''; });
  if (dayDialog) dayDialog.addEventListener('closed', () => {
    if (dayPickerAwaitingCustom && dayActivePicker && dayPendingCustomName) {
      dayActivePicker.dataset.subject = dayPendingCustomName;
      dayActivePicker.textContent = '科目：' + dayPendingCustomName;
    }
    dayPickerAwaitingCustom = false;
    dayActivePicker = null;
    dayPendingCustomName = '';
    document.querySelectorAll('.subject-grid').forEach(grid => { grid.innerHTML = subjectGridHtml(); });
  });

  examDays.addEventListener('click', (e) => {
    const subjectCard = e.target.closest('.stack-subject-card');
    if (subjectCard) {
      const stack = subjectCard.closest('.exam-day-column');
      if (stack) openDrawer(stack.dataset.dayId, subjectCard.dataset.examId, false);
      return;
    }

    const viewBtn = e.target.closest('[data-view-day]');
    if (viewBtn) { openDrawer(viewBtn.dataset.viewDay, null, false); return; }

    const addExamDayButton = e.target.closest('.add-exam-day-column');
    if (addExamDayButton) {
      const dates = examDayRecords.map(day => day.date).sort();
      const latestDate = dates[dates.length - 1] || dayLocalDateString(new Date());
      const nextDate = new Date(latestDate + 'T12:00:00');
      nextDate.setDate(nextDate.getDate() + 1);
      examDayRecords.push(createExamDayRecord(dayLocalDateString(nextDate)));
      renderExamDays();
      return;
    }

    const deleteDayButton = e.target.closest('.day-delete');
    if (deleteDayButton) {
      const dayId = deleteDayButton.dataset.dayId;
      const day = examDayRecords.find(item => item.id === dayId);
      if (!day) return;
      const remaining = getExams().filter(exam => dayExamDateString(exam) !== day.date);
      saveExams(remaining);
      examDayRecords = examDayRecords.filter(item => item.id !== dayId);
      if (activeDayId === dayId) closeDrawer();
      renderExamDays();
      render();
      return;
    }

    const field = e.target.closest('.day-date-input');
    if (field) {
      const input = field.shadowRoot && field.shadowRoot.querySelector('input[type="date"]');
      if (input && input.showPicker) input.showPicker();
      return;
    }

    // 卡片首页的「添加科目」直接拉开侧边栏并展开编辑器
    const addButton = e.target.closest('.day-add-subject');
    if (addButton) {
      const stack = addButton.closest('.exam-day-column');
      if (stack) openDrawer(stack.dataset.dayId, null, true);
    }
  });

  if (drawer) drawer.addEventListener('click', (e) => {
    const picker = e.target.closest('.subject-picker');
    if (picker) { toggleSubjectPicker(picker); return; }

    const subjectButton = e.target.closest('.subject-grid-button');
    if (subjectButton) {
      const dropdown = subjectButton.closest('.subject-dropdown');
      const activePicker = dropdown.parentElement.querySelector('.subject-picker');
      activePicker.dataset.subject = subjectButton.dataset.subject;
      activePicker.textContent = '科目：' + subjectButton.dataset.subject;
      dropdown.classList.remove('open');
      return;
    }

    if (e.target.closest('.subject-grid-custom')) {
      const dropdown = e.target.closest('.subject-dropdown');
      dayActivePicker = dropdown.parentElement.querySelector('.subject-picker');
      dayPickerAwaitingCustom = true;
      dayPendingCustomName = '';
      dropdown.classList.remove('open');
      dayCustomInput.value = '';
      setTimeout(() => { dayDialog.open = true; }, 80);
      return;
    }

    if (e.target.closest('#drawerAddSubjectBtn')) { openDrawerEditor(); return; }
    if (e.target.closest('.day-cancel-subject')) { closeDrawerEditor(); return; }

    const deleteButton = e.target.closest('.day-subject-delete');
    if (deleteButton) {
      const id = deleteButton.dataset.id;
      if (!id) return;
      saveExams(getExams().filter(exam => String(exam.id) !== id));
      const day = examDayRecords.find(item => item.id === activeDayId);
      if (day) renderDaySubjectCards(day);
      render();
      return;
    }

    const confirmButton = e.target.closest('.day-confirm-subject');
    if (!confirmButton || !drawerEditor) return;
    const day = examDayRecords.find(item => item.id === activeDayId);
    if (!day) return;
    const name = drawerEditor.querySelector('.subject-picker').dataset.subject;
    const timeInputs = drawerEditor.querySelectorAll('.day-time-input');
    const startTime = timeInputs[0].value;
    const endTime = timeInputs[1].value;

    if (!day.date) { mdui.snackbar({ message: '请选择考试日期' }); return; }
    if (!name) { mdui.snackbar({ message: '请选择科目' }); return; }
    if (!startTime) { mdui.snackbar({ message: '请选择开始时间' }); return; }
    if (!endTime) { mdui.snackbar({ message: '请选择结束时间' }); return; }

    const start = day.date + 'T' + startTime;
    const end = day.date + 'T' + endTime;
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      mdui.snackbar({ message: '结束时间必须晚于开始时间' });
      return;
    }

    const list = getExams();
    list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, start, end });
    saveExams(list);
    highlightExamId = null;
    renderDaySubjectCards(day);
    closeDrawerEditor();
    render();
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('.day-subject-form')) return;
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.subject-dropdown').forEach(item => item.classList.remove('open'));
    if (drawer && drawer.classList.contains('open')) closeDrawer();
  });
  // 九宫格 fixed 浮层：滚动或缩放时跟随锚点重新定位
  const planContentEl = document.querySelector('.plan-page-content');
  if (planContentEl) planContentEl.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  document.querySelectorAll('.plan-column').forEach(col => {
    col.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  });
  examDays.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  if (drawer) drawer.addEventListener('scroll', repositionOpenDropdowns, { passive: true });
  window.addEventListener('resize', repositionOpenDropdowns);

  examDays.addEventListener('change', (e) => {
    if (!e.target.matches('.day-date-input')) return;
    const card = e.target.closest('.exam-day-column');
    const day = examDayRecords.find(item => item.id === card.dataset.dayId);
    const newDate = e.target.value;
    if (!newDate) { e.target.value = day.date; return; }
    if (examDayRecords.some(item => item !== day && item.date === newDate)) {
      e.target.value = day.date;
      mdui.snackbar({ message: '该日期已存在考试日' });
      return;
    }
    const previousDate = day.date;
    const exams = getExams();
    const updatedExams = exams.map(exam => {
      if (dayExamDateString(exam) !== previousDate) return exam;
      const start = new Date(exam.start);
      const end = new Date(exam.end);
      return {
        ...exam,
        start: newDate + 'T' + formatDayExamTime(start),
        end: newDate + 'T' + formatDayExamTime(end)
      };
    });
    if (updatedExams.some((exam, index) => exam !== exams[index])) saveExams(updatedExams);
    day.date = newDate;
    renderDaySubjectCards(day);
    render();
  });
})();
