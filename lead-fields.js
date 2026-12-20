// Display only the fields available on each version of the form.
const FLeadFields = (() => {
  'use strict';
  const isSbir = row => row.apply_type === 'SBIR 補助諮詢';
  const sbir = [
    ['apply_purpose', '申請用途'], ['apply_amount', '申請金額'],
    ['name', '姓名'], ['email', '電子信箱'], ['phone', '電話號碼'],
    ['message', '訊息'], ['warning_account', '警示戶狀態'], ['line_id', '賴ID（LINE ID）']
  ];
  const legacy = [
    ['name', '姓名'], ['age', '年齡'], ['residence', '都道府縣'], ['phone', '手機'],
    ['line_id', 'LINE ID'], ['id_number', '身分證字號'], ['apply_type', '使用目的'],
    ['apply_amount', '希望金額'], ['payout_bank', '收款銀行'], ['warning_account', '帳戶限制']
  ];
  function selectedPurpose(row) {
    // Historical SBIR submissions have no amount. A matching old note is still a note.
    if (!isSbir(row) || row.page_slug !== 'main' || !row.apply_amount?.trim()) return '';
    return /^申請用途：(失業補助|就業補助|國民年金|低收入戶家庭補助|育嬰留職停薪津貼)$/u.exec(row.message || '')?.[1] || '';
  }
  function showSbirField(row, key) {
    if (key === 'apply_purpose') return Boolean(selectedPurpose(row));
    if (key === 'apply_amount') return row.page_slug === 'main' && Boolean(row.apply_amount?.trim());
    if (key === 'email') return Boolean(row.email?.trim());
    if (key === 'message' && row.page_slug === 'main') return !selectedPurpose(row) && Boolean(row.message?.trim());
    return true;
  }
  const fields = row => isSbir(row) ? sbir.filter(([key]) => showSbirField(row, key)) : legacy;

  function value(row, key) {
    if (key === 'apply_purpose') return selectedPurpose(row);
    const raw = row[key] ?? '';
    if (key === 'warning_account') {
      if (raw === 'yes' || raw === true) return isSbir(row) ? '警示戶' : '是';
      if (raw === 'no' || raw === false) return isSbir(row) ? '非警示戶' : '否';
    }
    return String(raw);
  }

  function details(row) {
    return [
      ['申請編號', 'F-' + row.id.slice(0, 8).toUpperCase()],
      ...fields(row).map(([key, label]) => [label, value(row, key) || '未填寫'])
    ];
  }

  function copyBlock(row, notes = row.notes || '') {
    return details(row).map(([label, v]) => label + '：' + v).join('\n') + '\n\n備註：' + notes;
  }

  function summary(row, escapeHtml) {
    const labels = new Map(fields(row));
    const keys = isSbir(row)
      ? ['phone', 'line_id', 'apply_purpose', 'apply_amount', 'email', 'warning_account', 'message']
      : ['phone', 'line_id', 'apply_amount', 'residence'];
    return keys.filter(key => labels.has(key)).map(key => {
      const label = labels.get(key);
      const cls = key === 'message' ? ' class="message-preview"' : '';
      return '<span' + cls + '>' + label + ' <strong>' +
        escapeHtml(value(row, key) || '未填寫') + '</strong></span>';
    }).join('');
  }

  function searchText(row) {
    return [row.apply_type, ...fields(row).map(([key]) => value(row, key))].join(' ');
  }

  // CSV quoting escapes delimiters but does not prevent spreadsheet formula evaluation.
  function csvCell(input) {
    let s = String(input ?? '');
    if (/^[\t\r\n]|^[\s\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function csv(rows, statuses) {
    const hasSbir = rows.some(isSbir);
    const hasLegacy = rows.some(row => !isSbir(row));
    const common = [['page_slug', '來源 Page'], ['created_at', '提交時間']];
    const sbirColumns = sbir.filter(([key]) => rows.some(row => isSbir(row) && showSbirField(row, key)));
    const columns = hasSbir ? [...common, ['apply_type', '申請類型 / 使用目的'], ...sbirColumns] : [...common, ...legacy];
    // A Japanese amount and account restriction have different meanings from the new form.
    if (hasSbir && hasLegacy) {
      for (const [key, label] of legacy) {
        const index = columns.findIndex(([k]) => k === key);
        if (index === -1) columns.push([key, label]);
        else if (key === 'apply_amount' || key === 'warning_account') {
          columns[index] = [key, columns[index][1], 'sbir'];
          columns.push([key, label, 'legacy']);
        }
      }
    }
    columns.push(['status', '狀態'], ['notes', '備註']);
    const lines = [columns.map(([, label]) => csvCell(label)).join(',')];
    for (const row of rows) {
      const rowScope = isSbir(row) ? 'sbir' : 'legacy';
      const keys = new Set(['page_slug', 'created_at', 'apply_type', 'notes', ...fields(row).map(([k]) => k)]);
      lines.push(columns.map(([key, , scope]) => {
        if (key === 'status') return csvCell(statuses[row.status] || row.status);
        if (scope && scope !== rowScope) return csvCell('');
        return csvCell(keys.has(key) ? value(row, key) : '');
      }).join(','));
    }
    return '\ufeff' + lines.join('\r\n');
  }

  return { details, copyBlock, summary, searchText, csv };
})();
