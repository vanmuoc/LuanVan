import { useEffect, useState } from 'react';
import { BankAccountListCard } from '../common/BankAccountListCard';
import { BankAccountFieldsCard } from '../common/BankAccountFieldsCard';
import { SePayWebhookCard } from '../common/SePayWebhookCard';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useSepayWebhookPreview } from '../../hooks/useSepayWebhookPreview';
import { buildVietQrUrl } from '../../utils/formatters';

export function KdlSePayBankSection({ accounts = [], banks = [], onIssueWebhookToken, onSave, onDelete, onSuccess, onError }) {
  const [selectedKey, setSelectedKey] = useState(null);
  const [form, setForm] = useState({
    nhg_ma: '',
    ttnt_kdl_sotaikhoan: '',
    ttnt_kdl_tenchutaikhoan: '',
    ttnt_kdl_macdinh: true,
    ttnt_kdl_webhook_secret: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { preview, loading: webhookLoading, error: webhookError, ensure: ensureWebhook, retry: retryWebhook, reset: resetWebhook } =
    useSepayWebhookPreview(onIssueWebhookToken, accounts.length === 0);

  function selectExisting(acc) {
    setSelectedKey({ nhg_ma: acc.nhg_ma, ttnt_kdl_sotaikhoan: acc.ttnt_kdl_sotaikhoan });
    setForm({
      nhg_ma: acc.nhg_ma,
      ttnt_kdl_sotaikhoan: acc.ttnt_kdl_sotaikhoan,
      ttnt_kdl_tenchutaikhoan: acc.ttnt_kdl_tenchutaikhoan,
      ttnt_kdl_macdinh: acc.ttnt_kdl_macdinh,
      ttnt_kdl_webhook_secret: '',
    });
  }

  function startCreateNew() {
    ensureWebhook();
    setSelectedKey(null);
    setForm({
      nhg_ma: banks[0]?.nhg_ma || '',
      ttnt_kdl_sotaikhoan: '',
      ttnt_kdl_tenchutaikhoan: '',
      ttnt_kdl_macdinh: accounts.length === 0,
      ttnt_kdl_webhook_secret: '',
    });
  }

  useEffect(() => {
    if (accounts.length > 0 && !selectedKey) {
      selectExisting(accounts.find((a) => a.ttnt_kdl_macdinh) || accounts[0]);
    } else if (accounts.length === 0 && banks.length > 0 && !form.nhg_ma) {
      setForm((f) => ({ ...f, nhg_ma: banks[0].nhg_ma }));
    }
  }, [accounts, banks]);

  const activeAccount = selectedKey
    ? accounts.find((a) => a.nhg_ma === selectedKey.nhg_ma && a.ttnt_kdl_sotaikhoan === selectedKey.ttnt_kdl_sotaikhoan)
    : null;
  const selectedBank = banks.find((b) => b.nhg_ma === form.nhg_ma);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = selectedKey ? form : { ...form, ttnt_kdl_webhook_token: preview?.webhook_token };
      await onSave(selectedKey, payload);
      if (!selectedKey) resetWebhook();
      setForm((f) => ({ ...f, ttnt_kdl_webhook_secret: '' }));
      if (selectedKey) setSelectedKey({ nhg_ma: form.nhg_ma, ttnt_kdl_sotaikhoan: form.ttnt_kdl_sotaikhoan });
      onSuccess?.('Đã lưu thông tin tài khoản nhận tiền & cấu hình SePay');
    } catch (err) {
      onError?.(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <BankAccountListCard
        title="Tài khoản KDL"
        accounts={accounts}
        selectedKey={selectedKey}
        accountNoField="ttnt_kdl_sotaikhoan"
        holderNameField="ttnt_kdl_tenchutaikhoan"
        defaultFlagField="ttnt_kdl_macdinh"
        accentColor="brand"
        qrPreviewUrl={buildVietQrUrl({
          bin: selectedBank?.nhg_bin,
          accountNo: form.ttnt_kdl_sotaikhoan,
          accountName: form.ttnt_kdl_tenchutaikhoan,
        })}
        onSelect={selectExisting}
        onCreateNew={startCreateNew}
        onRequestDelete={setDeleteTarget}
      />

      <form onSubmit={handleSubmit} className="xl:col-span-8 space-y-5">
        <BankAccountFieldsCard
          heading={selectedKey ? 'Chi tiết Tài khoản nhận tiền KDL' : 'Thêm Tài khoản nhận tiền mới'}
          banks={banks}
          bankCode={form.nhg_ma}
          accountNo={form.ttnt_kdl_sotaikhoan}
          holderName={form.ttnt_kdl_tenchutaikhoan}
          isDefault={form.ttnt_kdl_macdinh}
          defaultCheckboxLabel="Đặt làm tài khoản nhận tiền mặc định để sinh VietQR đơn hàng & nhận trợ giá Sàn"
          accentColor="brand"
          onChangeBank={(val) => setForm((f) => ({ ...f, nhg_ma: val }))}
          onChangeAccountNo={(val) => setForm((f) => ({ ...f, ttnt_kdl_sotaikhoan: val }))}
          onChangeHolderName={(val) => setForm((f) => ({ ...f, ttnt_kdl_tenchutaikhoan: val }))}
          onChangeDefault={(val) => setForm((f) => ({ ...f, ttnt_kdl_macdinh: val }))}
        />

        <SePayWebhookCard
          actorLabel="Khách hàng hoặc Admin Sàn"
          webhookUrl={selectedKey ? (activeAccount?.webhook_url || '') : (preview?.webhook_url || '')}
          webhookLoading={!selectedKey && webhookLoading}
          webhookError={!selectedKey ? webhookError : ''}
          onRetryWebhook={selectedKey ? undefined : retryWebhook}
          secretValue={form.ttnt_kdl_webhook_secret}
          onSecretChange={(val) => setForm((f) => ({ ...f, ttnt_kdl_webhook_secret: val }))}
          daLuuSecret={Boolean(activeAccount?.da_luu_secret)}
          thoiDiemLuuSecret={activeAccount?.ttnt_kdl_thoidiemluusecret || null}
          submitting={submitting}
        />
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản nhận tiền KDL"
        message={`Bạn có chắc muốn xóa tài khoản ${deleteTarget?.ttnt_kdl_sotaikhoan} khỏi Khu du lịch?`}
        loading={submitting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setSubmitting(true);
          try {
            await onDelete(deleteTarget.nhg_ma, deleteTarget.ttnt_kdl_sotaikhoan);
            setDeleteTarget(null);
            startCreateNew();
            onSuccess?.('Đã xóa tài khoản nhận tiền');
          } catch (err) {
            onError?.(err);
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </div>
  );
}
