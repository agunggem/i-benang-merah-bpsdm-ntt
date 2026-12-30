import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

export interface FieldOption {
  value: string;
  label: string;
}

export interface ModalField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'date';
  required?: boolean;
  readOnlyOnEdit?: boolean;
  placeholder?: string;
  options?: FieldOption[];
  helpText?: string;
  allowEmptyOption?: boolean;
  emptyOptionLabel?: string;
}

interface EntityModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  mode: 'create' | 'edit';
  fields: ModalField[];
  initialValues: Record<string, string | number | null | undefined>;
  onClose: () => void;
  onSubmit: (values: Record<string, string | number | null>) => { ok: boolean; errors: string[] };
}

export const EntityModal: React.FC<EntityModalProps> = ({
  isOpen,
  title,
  subtitle,
  mode,
  fields,
  initialValues,
  onClose,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const prevOpenRef = useRef(false);

  // Hanya inisialisasi ulang saat modal baru dibuka (transisi false -> true),
  // agar re-render dari parent (misalnya toast auto-close) tidak menghapus ketikan pengguna.
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      const mapped: Record<string, string> = {};
      for (const f of fields) {
        const val = initialValues[f.name];
        mapped[f.name] = val === null || val === undefined ? '' : String(val);
      }
      setFormData(mapped);
      setErrors([]);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, fields, initialValues]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed: Record<string, string | number | null> = {};
    const clientErrors: string[] = [];

    for (const f of fields) {
      const raw = (formData[f.name] ?? '').trim();
      if (f.type === 'number') {
        if (raw === '') {
          if (f.required) {
            clientErrors.push(`Kolom wajib "${f.label}" harus diisi dengan angka.`);
            continue;
          }
          parsed[f.name] = 0;
        } else {
          const num = Number(raw);
          if (!Number.isFinite(num)) {
            clientErrors.push(`Kolom "${f.label}" harus berupa angka yang valid.`);
            continue;
          }
          parsed[f.name] = num;
        }
      } else if (f.allowEmptyOption && raw === '') {
        parsed[f.name] = null;
      } else {
        if (f.required && raw === '') {
          // Biarkan FK wajib Kunci 1 tetap diteruskan ke validator domain agar pesan BLOKIR KUNCI 1 tetap tampil spesifik
          const isKunci1Field =
            f.name === 'id_pokin' || f.name === 'id_pk' || f.name === 'id_rhk_mph';
          if (!isKunci1Field) {
            clientErrors.push(`Kolom wajib "${f.label}" harus diisi.`);
          }
        }
        parsed[f.name] = raw;
      }
    }

    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    const result = onSubmit(parsed);
    if (!result.ok) {
      setErrors(result.errors);
    } else {
      setErrors([]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entity-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="entity-modal-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {errors.length > 0 && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <div className="space-y-1">
                    <p className="font-semibold text-red-900">
                      Penyimpanan Diblokir — Validasi Relasional Gagal
                    </p>
                    <ul className="list-disc space-y-0.5 pl-4">
                      {errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((field) => {
                const isFullWidth = field.type === 'textarea' || field.type === 'select';
                const disabled = mode === 'edit' && field.readOnlyOnEdit;
                const inputId = `field-${field.name}`;

                return (
                  <div key={field.name} className={isFullWidth ? 'sm:col-span-2' : ''}>
                    <label
                      htmlFor={inputId}
                      className="mb-1.5 block text-sm font-medium text-slate-800"
                    >
                      {field.label}
                      {field.required && <span className="ml-1 text-red-600">*</span>}
                    </label>

                    {field.type === 'select' ? (
                      <select
                        id={inputId}
                        name={field.name}
                        disabled={disabled}
                        value={formData[field.name] ?? ''}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        <option value="">
                          {field.emptyOptionLabel ?? '-- Pilih data relasional --'}
                        </option>
                        {(field.options ?? []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        id={inputId}
                        name={field.name}
                        rows={3}
                        disabled={disabled}
                        placeholder={field.placeholder}
                        value={formData[field.name] ?? ''}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:bg-slate-100"
                      />
                    ) : (
                      <input
                        id={inputId}
                        name={field.name}
                        type={field.type}
                        step={field.type === 'number' ? 'any' : undefined}
                        disabled={disabled}
                        placeholder={field.placeholder}
                        value={formData[field.name] ?? ''}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    )}

                    {field.helpText && (
                      <p className="mt-1 text-xs text-slate-500">{field.helpText}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="whitespace-nowrap rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
            >
              {mode === 'create' ? 'Simpan Data' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
