import { useKdlCatalog } from '../../hooks/useKdlConfig';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../common/PageSkeleton';
import { ErrorState } from '../common/EmptyState';
import { CrudSection } from '../common/CrudSection';

/** Tab CRUD danh mục nội bộ của KDL (dữ liệu luôn cô lập theo kdl_ma trong token). */
export function KdlCatalogTab({ kind, maKey, itemLabel, addLabel, columns, fields, emptyDescription, card }) {
  const { items, loading, error, reload, create, update, remove } = useKdlCatalog(kind);
  const toast = useToast();

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <CrudSection
      items={items}
      columns={columns}
      fields={fields}
      idKey={maKey}
      nameKey={columns[0]?.key}
      itemLabel={itemLabel}
      addLabel={addLabel}
      emptyDescription={emptyDescription}
      cardView
      card={card}
      cardTone="ocean"
      onCreate={async (payload) => {
        await create(payload);
      }}
      onUpdate={async (item, payload) => {
        await update(item[maKey], payload);
      }}
      onDelete={async (item) => remove(item[maKey])}
      onSuccess={(msg) => toast.success(msg)}
      onError={(err) => toast.error(toApiError(err).message)}
    />
  );
}
