// Bản GitHub Pages lưu tiến độ trong trình duyệt. File này cho phép chép sang máy khác.
{
  const KEY = 'fde26-v1', $ = i => document.getElementById(i);
  $('bk').onclick = () => {
    const data = localStorage.getItem(KEY) || JSON.stringify({ store: { progress: {}, jobs: {} }, ops: [] });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'fde-tien-do.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('bm').textContent = 'Đã tạo file fde-tien-do.json.';
  };
  $('rs').onclick = () => $('rf').click();
  $('rf').onchange = async e => {
    try {
      const o = JSON.parse(await e.target.files[0].text());
      if (!o.store || !o.store.progress || !o.store.jobs) throw 0;
      localStorage.setItem(KEY, JSON.stringify({ store: o.store, ops: [] }));
      location.reload();
    } catch { $('bm').textContent = 'File này không phải bản sao lưu của lộ trình. Tiến độ hiện tại không đổi.'; }
  };
}
