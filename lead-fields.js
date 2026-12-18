// Keep old contact addresses visible only on records that actually have one.
const FLeadFields = (() => {
  'use strict';
  const isSbir = row => row.apply_type === 'SBIR 補助諮詢';
  const sbir = [
    ['name', '姓名'], ['email', '電子信箱'], ['phone', '電話號碼'],
    ['message', '訊息'], ['warning_account', '警示戶狀態'], ['line_id', '賴ID（LINE ID）']
  ];
  const legacy = [
    ['name', '姓名'], ['age', '年齡'], ['residence', '都道府縣'], ['phone', '手機'],
    ['line_id', 'LINE ID'], ['id_number', '身分證字號'], ['apply_type', '使用目的'],
    ['apply_amount', '希望金額'], ['payout_bank', '收款銀行'], ['warning_account', '帳戶限制']
  ];
  const currentSbir = sbir.filter(([key]) => key !== 'email');
  const hasEmail = row => isSbir(row) && Boolean(row.email?.trim());
  const fields = row => isSbir(row) ? (hasEmail(row) ? sbir : currentSbir) : legacy;

  function value(row, key) {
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
    const keys = isSbir(row)
      ? ['phone', 'line_id', ...(hasEmail(row) ? ['email'] : []), 'warning_account', 'message']
      : ['phone', 'line_id', 'apply_amount', 'residence'];
    return keys.map(key => {
      const label = fields(row).find(([k]) => k === key)[1];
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
    const sbirColumns = rows.some(hasEmail) ? sbir : currentSbir;
    const columns = hasSbir ? [...common, ['apply_type', '申請類型 / 使用目的'], ...sbirColumns] : [...common, ...legacy];
    if (hasSbir && hasLegacy) {
      // Keep legacy account restrictions separate from Taiwan warning status.
      columns.push(...legacy.filter(([key]) => !columns.some(([k]) => k === key)), ['legacy_warning', '帳戶限制']);
    }
    columns.push(['status', '狀態'], ['notes', '備註']);
    const lines = [columns.map(([, label]) => csvCell(label)).join(',')];
    for (const row of rows) {
      const keys = new Set(['page_slug', 'created_at', 'apply_type', 'notes', ...fields(row).map(([k]) => k)]);
      lines.push(columns.map(([key]) => {
        if (key === 'status') return csvCell(statuses[row.status] || row.status);
        if (key === 'legacy_warning') return csvCell(isSbir(row) ? '' : value(row, 'warning_account'));
        if (key === 'warning_account' && hasSbir && !isSbir(row)) return csvCell('');
        return csvCell(keys.has(key) ? value(row, key) : '');
      }).join(','));
    }
    return '\ufeff' + lines.join('\r\n');
  }

  return { details, copyBlock, summary, searchText, csv };
})();
