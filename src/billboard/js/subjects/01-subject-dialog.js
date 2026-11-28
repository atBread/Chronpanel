
/* =========================================================
   科目选择 & 自定义对话框【修复版】
   ========================================================= */
const subjectSelect = document.getElementById('subjectSelect');
const customDialog = document.getElementById('customSubjectDialog');
const customSubjectInput = document.getElementById('customSubjectInput');
const customSubjectCancel = document.getElementById('customSubjectCancel');
const customSubjectConfirm = document.getElementById('customSubjectConfirm');

let lastSubjectValue = '语文';
let pendingCustomSubject = null;

subjectSelect.value = '语文';

subjectSelect.addEventListener('change', (e) => {
  const val = e.target.value;
  if (val === '__custom__') {
    pendingCustomSubject = null;
    customSubjectInput.value = '';
    // 原生mdui-select 用 open=false 关闭下拉，不能调用 .close()
    subjectSelect.open = false;
    // 加微小延时，避开动画/菜单的时序竞争（解决你之前dialog弹不出的联动问题）
    setTimeout(() => {
      customDialog.open = true;
    }, 80);
  } else {
    lastSubjectValue = val;
  }
});


customDialog.addEventListener('closed', () => {
  if (pendingCustomSubject) {
    let customItem = subjectSelect.querySelector('mdui-menu-item[value="__custom_value__"]');
    if (!customItem) {
      customItem = document.createElement('mdui-menu-item');
      customItem.setAttribute('value', '__custom_value__');
      const customOption = subjectSelect.querySelector('mdui-menu-item[value="__custom__"]');
      subjectSelect.insertBefore(customItem, customOption);
    }
    customItem.textContent = pendingCustomSubject;
    subjectSelect.value = '__custom_value__';
    lastSubjectValue = '__custom_value__';
    pendingCustomSubject = null;
  } else {
    // 取消，回退到上一个合法选项
    subjectSelect.value = lastSubjectValue;
  }
});

customSubjectConfirm.addEventListener('click', () => {
  const name = (customSubjectInput.value || '').trim();
  if (!name) {
    mdui.snackbar({ message: '请输入科目名称' });
    return;
  }
  pendingCustomSubject = name;
  customDialog.open = false;
});

customSubjectCancel.addEventListener('click', () => {
  pendingCustomSubject = null;
  customDialog.open = false;
});

customDialog.addEventListener('cancel', () => {
  pendingCustomSubject = null;
});

document.getElementById('examList').addEventListener('click', (e) => {
  const delBtn = e.target.closest('.del-btn');
  if (!delBtn) return;
  const id = delBtn.dataset.id;
  if (!id) return;
  saveExams(getExams().filter(x => x.id !== id));
  render();
});
