/**
 * Thuật toán dựng Bảng Ma trận Đa cấp (rowSpan × colSpan) cho Cây Ngành Dịch Vụ & Phí Chiết Khấu.
 * Mỗi hàng <tr> tương ứng với 1 nhánh từ Ngành gốc đến Nút lá cuối (nơi đặt % phí chiết khấu sàn).
 */
export function buildNganhMatrix(rawNodes = [], searchQuery = '', minLevelCols = 4) {
  const q = String(searchQuery || '').trim().toLowerCase();
  const byId = new Map();
  for (const n of rawNodes) byId.set(n.ndv_ma, n);

  const fullChildren = new Map();
  for (const n of rawNodes) {
    const pKey = n.ndv_ma_cha && byId.has(n.ndv_ma_cha) ? n.ndv_ma_cha : '__root__';
    if (!fullChildren.has(pKey)) fullChildren.set(pKey, []);
    fullChildren.get(pKey).push(n);
  }
  for (const list of fullChildren.values()) {
    list.sort((a, b) => String(a.ndv_ten || '').localeCompare(String(b.ndv_ten || ''), 'vi'));
  }

  // Khi có từ khóa tìm kiếm: giữ nút khớp + toàn bộ cha lên tới gốc + toàn bộ con cháu của nút khớp
  let allowedIds = null;
  if (q) {
    allowedIds = new Set();
    const addDescendants = (ma) => {
      allowedIds.add(ma);
      for (const c of fullChildren.get(ma) || []) addDescendants(c.ndv_ma);
    };
    const addAncestors = (node) => {
      let cur = node;
      while (cur) {
        allowedIds.add(cur.ndv_ma);
        cur = cur.ndv_ma_cha ? byId.get(cur.ndv_ma_cha) : null;
      }
    };
    for (const n of rawNodes) {
      const text = `${n.ndv_ten || ''} ${n.ndv_mota || ''}`.toLowerCase();
      if (text.includes(q)) {
        addAncestors(n);
        addDescendants(n.ndv_ma);
      }
    }
  }

  const getChildren = (pKey) => {
    const arr = fullChildren.get(pKey) || [];
    return allowedIds ? arr.filter((n) => allowedIds.has(n.ndv_ma)) : arr;
  };

  let maxDepth = 0;
  const leafCountMap = new Map();

  const measure = (node, depth) => {
    if (depth > maxDepth) maxDepth = depth;
    const kids = getChildren(node.ndv_ma);
    if (kids.length === 0) {
      leafCountMap.set(node.ndv_ma, 1);
      return 1;
    }
    let sum = 0;
    for (const k of kids) sum += measure(k, depth + 1);
    leafCountMap.set(node.ndv_ma, sum);
    return sum;
  };

  const roots = getChildren('__root__');
  for (const r of roots) measure(r, 0);

  const levelCols = Math.max(minLevelCols, maxDepth + 1);
  const headers = Array.from({ length: levelCols }, (_, idx) =>
    idx === 0 ? 'Ngành dịch vụ' : `Ngành dịch vụ cấp ${idx}`
  );

  const rows = [];
  let pending = [];

  const emitRows = (node, depth) => {
    const kids = getChildren(node.ndv_ma);
    // Dùng trạng thái lá thực tế trên toàn cây để không cho đặt phí nhầm lên ngành cha
    const realIsLeaf = (fullChildren.get(node.ndv_ma) || []).length === 0;
    if (kids.length === 0) {
      pending.push({
        node,
        depth,
        rowSpan: 1,
        colSpan: levelCols - depth,
        isLeaf: realIsLeaf,
      });
      rows.push({
        key: node.ndv_ma,
        leaf: node,
        isRealLeaf: realIsLeaf,
        cells: pending,
      });
      pending = [];
      return;
    }
    pending.push({
      node,
      depth,
      rowSpan: leafCountMap.get(node.ndv_ma) || 1,
      colSpan: 1,
      isLeaf: false,
    });
    for (const k of kids) emitRows(k, depth + 1);
  };

  for (const r of roots) emitRows(r, 0);

  return { headers, levelCols, rows, totalNodes: rawNodes.length };
}
