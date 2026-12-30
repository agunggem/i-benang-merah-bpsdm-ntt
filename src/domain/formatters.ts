import type { PredikatKinerja, RatingKinerja } from './types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberId(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatRatingLabel(rating: RatingKinerja): string {
  switch (rating) {
    case 'DI_ATAS_EKSPEKTASI':
      return 'Di Atas Ekspektasi';
    case 'SESUAI_EKSPEKTASI':
      return 'Sesuai Ekspektasi';
    case 'DI_BAWAH_EKSPEKTASI':
      return 'Di Bawah Ekspektasi';
  }
}

export function formatPredikatLabel(predikat: PredikatKinerja): string {
  switch (predikat) {
    case 'SANGAT_BAIK':
      return 'Sangat Baik';
    case 'BAIK':
      return 'Baik';
    case 'BUTUH_PERBAIKAN':
      return 'Butuh Perbaikan';
    case 'KURANG':
      return 'Kurang';
    case 'SANGAT_KURANG':
      return 'Sangat Kurang';
  }
}
