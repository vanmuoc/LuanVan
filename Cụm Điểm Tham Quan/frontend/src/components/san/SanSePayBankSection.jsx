import { useEffect, useState } from 'react';
import { BankAccountListCard } from '../common/BankAccountListCard';
import { BankAccountFieldsCard } from '../common/BankAccountFieldsCard';
import { SePayWebhookCard } from '../common/SePayWebhookCard';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useSepayWebhookPreview } from '../../hooks/useSepayWebhookPreview';
import { buildVietQrUrl } from '../../utils/formatters';

export function SanSePayBankSection({ accounts = [], banks = [], onIssueWebhookToken, onSave, onDelete, onSuccess, onError }) {
  const [selectedKey, setSelectedKey] = useState(null);
  const [form, setForm] = useState({
    nhg_ma: '',
    ttnt_stmdtdl_sotaikhoan: '',
    ttnt_stmdtdl_tentaikhoan: '',
    ttnt_stmdtdl_macdinh: true,
    ttnt_stmdtdl_webhook_secret: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { preview, loading: webhookLoading, error: webhookError, ensure: ensureWebhook, retry: retryWebhook, reset: resetWebhook } = useSepayWebhookPreview(onIssueWebhookToken, accounts.length === 0);
  function selectExisting(acc) {
    setSelectedKey({ nhg_ma: acc.nhg_ma, ttnt_stmdtdl_sotaikhoan: acc.ttnt_stmdtdl_sotaikhoan });
    setForm({
      nhg_ma: acc.nhg_ma,
      ttnt_stmdtdl_sotaikhoan: acc.ttnt_stmdtdl_sotaikhoan,
      ttnt_stmdtdl_tentaikhoan: acc.ttnt_stmdtdl_tentaikhoan,
      ttnt_stmdtdl_macdinh: acc.ttnt_stmdtdl_macdinh,
      ttnt_stmdtdl_webhook_secret: '',
    });
  }

  function startCreateNew() {
    ensureWebhook();
    setSelectedKey(null);
    setForm({
      nhg_ma: banks[0]?.nhg_ma || '',
      ttnt_stmdtdl_sotaikhoan: '',
      ttnt_stmdtdl_tentaikhoan: '',
      ttnt_stmdtdl_macdinh: accounts.length === 0,
      ttnt_stmdtdl_webhook_secret: '',
    });
  }

  useEffect(() => {
    if (accounts.length > 0 && !selectedKey) {
      selectExisting(accounts.find((a) => a.ttnt_stmdtdl_macdinh) || accounts[0]);
    } else if (accounts.length === 0 && banks.length > 0 && !form.nhg_ma) {
      setForm((f) => ({ ...f, nhg_ma: banks[0].nhg_ma }));
    }
  }, [accounts, banks]);

  const activeAccount = selectedKey ? accounts.find((a) => a.nhg_ma === selectedKey.nhg_ma && a.ttnt_stmdtdl_sotaikhoan === selectedKey.ttnt_stmdtdl_sotaikhoan) : null;
  const selectedBank = banks.find((b) => b.nhg_ma === form.nhg_ma);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = selectedKey ? form : { ...form, ttnt_stmdtdl_webhook_token: preview?.webhook_token };
      await onSave(selectedKey, payload);
      if (!selectedKey) resetWebhook();
      setForm((f) => ({ ...f, ttnt_stmdtdl_webhook_secret: '' }));
      if (selectedKey) setSelectedKey({ nhg_ma: form.nhg_ma, ttnt_stmdtdl_sotaikhoan: form.ttnt_stmdtdl_sotaikhoan });
      onSuccess?.('Đã lưu tài khoản nhận tiền của Sàn & cấu hình SePay');
    } catch (err) {
      onError?.(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <BankAccountListCard
        title="Tài khoản Sàn"
        accounts={accounts}
        selectedKey={selectedKey}
        accountNoField="ttnt_stmdtdl_sotaikhoan"
        holderNameField="ttnt_stmdtdl_tentaikhoan"
        defaultFlagField="ttnt_stmdtdl_macdinh"
        defaultBadgeLabel="Mặc định Phí sàn"
        accentColor="ocean"
        qrCaption="Xem trước VietQR nhận phí sàn"
        qrPreviewUrl={buildVietQrUrl({
          bin: selectedBank?.nhg_bin,
          accountNo: form.ttnt_stmdtdl_sotaikhoan,
          accountName: form.ttnt_stmdtdl_tentaikhoan,
        })}
        onSelect={selectExisting}
        onCreateNew={startCreateNew}
        onRequestDelete={setDeleteTarget}
      />

      <form onSubmit={handleSubmit} className="xl:col-span-8 space-y-5">
        <BankAccountFieldsCard
          heading={selectedKey ? 'Chi tiết Tài khoản nhận phí chiết khấu Sàn' : 'Thêm Tài khoản mới cho Sàn'}
          banks={banks}
          bankCode={form.nhg_ma}
          accountNo={form.ttnt_stmdtdl_sotaikhoan}
          holderName={form.ttnt_stmdtdl_tentaikhoan}
          isDefault={form.ttnt_stmdtdl_macdinh}
          accountNoLabel="Số tài khoản Sàn"
          holderNameLabel="Tên tài khoản Sàn (IN HOA không dấu)"
          defaultCheckboxLabel="Đặt làm tài khoản mặc định của Sàn để sinh VietQR khi các Khu du lịch tất toán phí sàn"
          accentColor="ocean"
          onChangeBank={(val) => setForm((f) => ({ ...f, nhg_ma: val }))}
          onChangeAccountNo={(val) => setForm((f) => ({ ...f, ttnt_stmdtdl_sotaikhoan: val }))}
          onChangeHolderName={(val) => setForm((f) => ({ ...f, ttnt_stmdtdl_tentaikhoan: val }))}
          onChangeDefault={(val) => setForm((f) => ({ ...f, ttnt_stmdtdl_macdinh: val }))}
        />

        <SePayWebhookCard
          actorLabel="các Khu du lịch"
          webhookUrl={selectedKey ? (activeAccount?.webhook_url || '') : (preview?.webhook_url || '')}
          webhookLoading={!selectedKey && webhookLoading}
          webhookError={!selectedKey ? webhookError : ''}
          onRetryWebhook={selectedKey ? undefined : retryWebhook}
          secretValue={form.ttnt_stmdtdl_webhook_secret}
          onSecretChange={(val) => setForm((f) => ({ ...f, ttnt_stmdtdl_webhook_secret: val }))}
          daLuuSecret={Boolean(activeAccount?.da_luu_secret)}
          thoiDiemLuuSecret={activeAccount?.ttnt_stmdtdl_thoidiemluusecret || null}
          submitting={submitting}
        />
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản nhận tiền của Sàn"
        message={`Bạn có chắc muốn xóa tài khoản ${deleteTarget?.ttnt_stmdtdl_sotaikhoan} khỏi Sàn?`}
        loading={submitting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setSubmitting(true);
          try {
            await onDelete(deleteTarget.nhg_ma, deleteTarget.ttnt_stmdtdl_sotaikhoan);
            setDeleteTarget(null);
            startCreateNew();
            onSuccess?.('Đã xóa tài khoản nhận tiền của Sàn');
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
