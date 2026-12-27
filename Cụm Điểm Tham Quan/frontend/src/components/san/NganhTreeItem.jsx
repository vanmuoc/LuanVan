import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderTree,
  Leaf,
  Plus,
  Pencil,
  Trash2,
  Percent,
} from 'lucide-react';

import { CatalogIconCell } from '../common/CatalogIconCell';
import { formatShortDateVN } from '../../utils/formatters';

const ICON_BTN =
  'touch-target p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed';

export function NganhTreeItem({
  node,
  childrenMap,
  depth = 0,
  asOf = null,
  onAddChild,
  onEdit,
  onDelete,
  onDiscount,
}) {
  const [open, setOpen] = useState(true);
  const children = childrenMap.get(node.ndv_ma) || [];
  const isLeaf = children.length === 0;
  const phantram = node.pcks_phantram_hien_hanh;

  return (
    <div>
      <div
        className="flex items-start gap-2 py-2.5 border-b border-slate-100"
        style={{ paddingLeft: depth * 20 }}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          disabled={isLeaf}
          className={ICON_BTN}
          aria-label={isLeaf ? 'Ngành lá' : open ? 'Thu gọn' : 'Mở rộng'}
        >
          {isLeaf ? (
            <span className="block w-4 h-4" />
          ) : open ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {node.ndv_icon && <CatalogIconCell value={node.ndv_icon} alt={node.ndv_ten} sizeClass="w-6 h-6" />}
            <span className="font-semibold text-slate-800">{node.ndv_ten}</span>
            {isLeaf ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <Leaf className="w-3 h-3" /> Ngành lá (Cho phép gán SP &amp; đặt % phí sàn)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                <FolderTree className="w-3 h-3" /> Ngành cha · {node.so_con} ngành con
              </span>
            )}
          </div>
          {node.ndv_mota && <p className="text-xs text-slate-500 mt-0.5">{node.ndv_mota}</p>}
          {isLeaf && (
            <p className="text-xs text-slate-500 mt-0.5">
              {asOf ? '% chiết khấu tại mốc xem:' : '% chiết khấu hiện hành:'}{' '}
              <span className="font-semibold text-slate-700">
                {phantram === null || phantram === undefined
                  ? asOf
                    ? 'Chưa có phí tại mốc này'
                    : 'Chưa cấu hình'
                  : `${Number(phantram).toFixed(2)}%`}
              </span>
            </p>
          )}
          {isLeaf && node.pcks_phantram_sap_ap_dung !== null && node.pcks_phantram_sap_ap_dung !== undefined && (
            <p className="text-xs text-amber-600 mt-0.5">
              Mốc kế tiếp: <span className="font-semibold">{Number(node.pcks_phantram_sap_ap_dung).toFixed(2)}%</span>{' '}
              từ {formatShortDateVN(node.pcks_thoidiem_sap_ap_dung)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button type="button" onClick={() => onAddChild(node)} className={ICON_BTN} title="Thêm ngành con">
            <Plus className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onEdit(node)} className={ICON_BTN} title="Sửa ngành dịch vụ">
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node)}
            className={`${ICON_BTN} text-rose-600 hover:bg-rose-50`}
            title="Xóa ngành dịch vụ"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {isLeaf && (
            <button
              type="button"
              onClick={() => onDiscount(node)}
              className={`${ICON_BTN} text-brand-700 hover:bg-brand-50`}
              title="Cập nhật % chiết khấu & xem lịch sử"
            >
              <Percent className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {open &&
        children.map((child) => (
          <NganhTreeItem
            key={child.ndv_ma}
            node={child}
            childrenMap={childrenMap}
            depth={depth + 1}
            asOf={asOf}
            onAddChild={onAddChild}
            onEdit={onEdit}
            onDelete={onDelete}
            onDiscount={onDiscount}
          />
        ))}
    </div>
  );
}
