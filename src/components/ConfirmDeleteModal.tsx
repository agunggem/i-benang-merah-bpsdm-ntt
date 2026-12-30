import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  entityLabel: string;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  entityLabel,
  itemName,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          <div>
            <h2 id="confirm-delete-title" className="text-base font-semibold text-slate-900">
              Hapus Data {entityLabel}?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Anda akan menghapus <strong className="font-mono text-slate-900">{itemName}</strong>{' '}
              dari tabel <span className="font-medium text-slate-800">{entityLabel}</span>. Jika
              data masih dirujuk oleh entitas anak, penghapusan akan diblokir otomatis oleh validasi
              integritas referensial.
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="whitespace-nowrap rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
          >
            Ya, Hapus Data
          </button>
        </div>
      </div>
    </div>
  );
};
