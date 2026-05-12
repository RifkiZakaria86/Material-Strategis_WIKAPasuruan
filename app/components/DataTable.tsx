'use client';

import { useState, useMemo } from 'react';
import { MaterialRow } from '../api/data/route';
import styles from './DataTable.module.css';

interface DataTableProps {
  materials: MaterialRow[];
}

const formatRupiah = (val: number) =>
  'Rp' + val.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

const formatNumber = (val: number) =>
  val.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

type SortKey = keyof MaterialRow;
type SortDir = 'asc' | 'desc';

export default function DataTable({ materials }: DataTableProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>('totalNilai');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const pageSize = 15;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return materials.filter(m =>
      m.namaMaterial.toLowerCase().includes(q) ||
      m.ksd.toLowerCase().includes(q) ||
      m.satuan.toLowerCase().includes(q)
    );
  }, [materials, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortDir === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.ceil(sorted.length / pageSize);
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const getSortIcon = (key: SortKey) => {
    if (sortKey !== key) return '⇅';
    return sortDir === 'asc' ? '↑' : '↓';
  };

  const getStokClass = (hari: number) => {
    if (hari === 0 || !hari) return styles.stockCritical;
    if (hari < 7) return styles.stockWarning;
    if (hari < 30) return styles.stockOk;
    return styles.stockGood;
  };

  return (
    <div className={styles.tableSection}>
      <div className={styles.tableHeader}>
        <div className={styles.tableHeaderLeft}>
          <span className={styles.tableIcon}>📋</span>
          <div>
            <h3 className={styles.tableTitle}>Data Material Strategis</h3>
            <p className={styles.tableSubtitle}>{filtered.length} dari {materials.length} material</p>
          </div>
        </div>
        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            placeholder="Cari material, KSD..."
            value={search}
            onChange={handleSearch}
            className={styles.searchInput}
            id="search-material"
          />
          {search && (
            <button className={styles.clearBtn} onClick={() => { setSearch(''); setPage(1); }}>✕</button>
          )}
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.thNo}>No.</th>
              <th className={styles.thKsd} onClick={() => handleSort('ksd')}>
                KSD <span className={styles.sortIcon}>{getSortIcon('ksd')}</span>
              </th>
              <th className={styles.thName} onClick={() => handleSort('namaMaterial')}>
                Nama Material <span className={styles.sortIcon}>{getSortIcon('namaMaterial')}</span>
              </th>
              <th onClick={() => handleSort('satuan')}>
                Sat. <span className={styles.sortIcon}>{getSortIcon('satuan')}</span>
              </th>
              <th className={styles.thNumber} onClick={() => handleSort('stokAkhir')}>
                Saldo Stok <span className={styles.sortIcon}>{getSortIcon('stokAkhir')}</span>
              </th>
              <th className={styles.thNumber} onClick={() => handleSort('pemakaianHari')}>
                Pemakaian/Hari <span className={styles.sortIcon}>{getSortIcon('pemakaianHari')}</span>
              </th>
              <th className={styles.thNumber} onClick={() => handleSort('hari')}>
                Hari <span className={styles.sortIcon}>{getSortIcon('hari')}</span>
              </th>
              <th className={styles.thNumber} onClick={() => handleSort('hargaSatuan')}>
                Harga Satuan <span className={styles.sortIcon}>{getSortIcon('hargaSatuan')}</span>
              </th>
              <th className={styles.thNilai} onClick={() => handleSort('totalNilai')}>
                Total Nilai <span className={styles.sortIcon}>{getSortIcon('totalNilai')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((m, i) => (
              <tr key={`${m.ksd}-${i}`} className={styles.tableRow}>
                <td className={styles.tdNo}>{(page - 1) * pageSize + i + 1}</td>
                <td className={styles.tdKsd}>{m.ksd}</td>
                <td className={styles.tdName}>{m.namaMaterial}</td>
                <td className={styles.tdCenter}>{m.satuan}</td>
                <td className={styles.tdNumber}>{formatNumber(m.stokAkhir)}</td>
                <td className={styles.tdNumber}>{formatNumber(m.pemakaianHari)}</td>
                <td className={styles.tdCenter}>
                  {m.hari > 0 ? (
                    <span className={`${styles.hariBadge} ${getStokClass(m.hari)}`}>
                      {Math.round(m.hari)}h
                    </span>
                  ) : '-'}
                </td>
                <td className={styles.tdNumber}>{m.hargaSatuan > 0 ? formatRupiah(m.hargaSatuan) : '-'}</td>
                <td className={styles.tdNilai}>
                  {m.totalNilai > 0 ? (
                    <span className={styles.nilaiValue}>{formatRupiah(m.totalNilai)}</span>
                  ) : '-'}
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={9} className={styles.emptyRow}>
                  <div className={styles.emptyState}>
                    <span>🔍</span>
                    <p>Tidak ada material yang ditemukan</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
          {sorted.length > 0 && (
            <tfoot>
              <tr className={styles.footerRow}>
                <td colSpan={4} className={styles.footerLabel}>
                  Total ({filtered.length} material)
                </td>
                <td className={styles.footerNumber}>
                  {formatNumber(filtered.reduce((s, m) => s + m.stokAkhir, 0))}
                </td>
                <td className={styles.footerNumber}>
                  {formatNumber(filtered.reduce((s, m) => s + m.pemakaianHari, 0))}
                </td>
                <td></td>
                <td></td>
                <td className={styles.footerNilai}>
                  {formatRupiah(filtered.reduce((s, m) => s + m.totalNilai, 0))}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {totalPages > 1 && (
        <div className={styles.pagination}>
          <button
            className={styles.pageBtn}
            onClick={() => setPage(1)}
            disabled={page === 1}
            aria-label="Halaman pertama"
          >«</button>
          <button
            className={styles.pageBtn}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            aria-label="Halaman sebelumnya"
          >‹</button>

          {(() => {
            const count = Math.min(5, totalPages);
            let start = Math.max(1, page - 2);
            if (start + count - 1 > totalPages) {
              start = Math.max(1, totalPages - count + 1);
            }
            return Array.from({ length: count }, (_, i) => {
              const pageNum = start + i;
              return (
                <button
                  key={`page-${pageNum}`}
                  className={`${styles.pageBtn} ${page === pageNum ? styles.pageBtnActive : ''}`}
                  onClick={() => setPage(pageNum)}
                  aria-label={`Halaman ${pageNum}`}
                >
                  {pageNum}
                </button>
              );
            });
          })()}

          <button
            className={styles.pageBtn}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            aria-label="Halaman berikutnya"
          >›</button>
          <button
            className={styles.pageBtn}
            onClick={() => setPage(totalPages)}
            disabled={page === totalPages}
            aria-label="Halaman terakhir"
          >»</button>
        </div>
      )}
    </div>
  );
}
