'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import AnimatedNumber from './components/AnimatedNumber';
import DataTable from './components/DataTable';
import styles from './page.module.css';
import { DashboardData } from './api/data/route';

// Lazy load charts to avoid SSR issues with recharts
const Charts = dynamic(() => import('./components/Charts'), { ssr: false });

const REFRESH_INTERVAL = 30_000; // 30 seconds

function formatRupiah(val: number) {
  return 'Rp' + val.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = useCallback(async (isManual = false) => {
    try {
      if (isManual) setIsRefreshing(true);
      const res = await fetch('/api/data', { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Gagal mengambil data');
      }
      const json: DashboardData = await res.json();
      setData(json);
      setError(null);
      setLastRefresh(json.lastUpdated);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
      if (isManual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  const totalNilaiMiliar = data ? (data.totalNilaiRupiah / 1_000_000_000).toFixed(3) : '0.000';

  return (
    <main className={styles.main}>
      {/* === HEADER === */}
      <header className={styles.header}>
        <div className={styles.headerGlow} />
        <div className={styles.headerContent}>
          <div className={styles.logoSection}>
            <div className={styles.logoWrapper}>
              <Image
                src="/logo-wika.png"
                alt="Logo WIKA Beton"
                width={120}
                height={60}
                style={{ objectFit: 'contain' }}
                priority
              />
            </div>
            <div className={styles.headerDivider} />
            <div className={styles.headerText}>
              <h1 className={styles.headerTitle}>Dashboard Material Strategis</h1>
              <p className={styles.headerSub}>PT Wijaya Karya Beton — Monitoring Nilai Rupiah Real-time</p>
            </div>
          </div>
          <div className={styles.headerRight}>
            <div className={styles.liveIndicator}>
              <span className={`${styles.liveDot} ${isRefreshing ? styles.liveDotSync : ''}`} />
              <span className={styles.liveText}>LIVE</span>
            </div>
            <button
              className={styles.refreshBtn}
              onClick={() => fetchData(true)}
              disabled={isRefreshing}
              id="refresh-button"
              aria-label="Refresh data"
            >
              <span className={`${styles.refreshIcon} ${isRefreshing ? styles.spinning : ''}`}>⟳</span>
              {isRefreshing ? 'Memperbarui...' : 'Perbarui Data'}
            </button>
          </div>
        </div>
        {lastRefresh && (
          <div className={styles.lastUpdate}>
            Terakhir diperbarui: {formatDate(lastRefresh)} WIB
            &nbsp;·&nbsp; Auto-refresh setiap {REFRESH_INTERVAL / 1000} detik
          </div>
        )}
      </header>

      {/* === LOADING STATE === */}
      {loading && (
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>Mengambil data dari Google Sheets...</p>
        </div>
      )}

      {/* === ERROR STATE === */}
      {error && !loading && (
        <div className={styles.errorBanner}>
          <span>⚠️</span>
          <div>
            <strong>Gagal memuat data</strong>
            <p>{error}</p>
          </div>
          <button className={styles.retryBtn} onClick={() => fetchData(true)}>Coba Lagi</button>
        </div>
      )}

      {/* === MAIN CONTENT === */}
      {data && !loading && (
        <>
          {/* HERO — Total Nilai */}
          <section className={styles.heroSection}>
            <div className={styles.heroCard}>
              <div className={styles.heroGlow} />
              <div className={styles.heroTopRow}>
                <div className={styles.heroBadge}>💰 Total Nilai Rupiah</div>
                <div className={styles.heroSheetBadge}>
                  <span className={styles.sheetDot} />
                  Google Sheets Sync
                </div>
              </div>
              <div className={styles.heroValue}>
                <span className={styles.heroPrefix}>Rp</span>
                <AnimatedNumber
                  value={data.totalNilaiRupiah}
                  duration={2000}
                />
              </div>
              <div className={styles.heroMiliar}>{totalNilaiMiliar} Miliar</div>
              <p className={styles.heroDesc}>
                Total keseluruhan nilai HarSat × Saldo Stok dari {data.materials.length} item material strategis
              </p>
            </div>
          </section>

          {/* STAT CARDS */}
          <section className={styles.statsSection}>
            <div className={styles.statCard} id="stat-total-material">
              <div className={styles.statIcon} style={{ background: 'rgba(30,136,229,0.12)', color: '#42a5f5' }}>📦</div>
              <div className={styles.statBody}>
                <p className={styles.statLabel}>Total Material</p>
                <p className={styles.statValue}>
                  <AnimatedNumber value={data.materials.length} duration={1200} />
                  <span className={styles.statUnit}> item</span>
                </p>
              </div>
            </div>

            <div className={styles.statCard} id="stat-total-stok">
              <div className={styles.statIcon} style={{ background: 'rgba(0,200,83,0.12)', color: '#00e676' }}>🗃️</div>
              <div className={styles.statBody}>
                <p className={styles.statLabel}>Total Saldo Stok</p>
                <p className={styles.statValue}>
                  <AnimatedNumber value={data.totalStok} duration={1400} />
                </p>
              </div>
            </div>

            <div className={styles.statCard} id="stat-pemakaian">
              <div className={styles.statIcon} style={{ background: 'rgba(255,109,0,0.12)', color: '#ff9100' }}>⚡</div>
              <div className={styles.statBody}>
                <p className={styles.statLabel}>Total Pemakaian/Hari</p>
                <p className={styles.statValue}>
                  <AnimatedNumber value={data.totalPemakaian} decimals={2} duration={1600} />
                </p>
              </div>
            </div>

            <div className={styles.statCard} id="stat-kategori">
              <div className={styles.statIcon} style={{ background: 'rgba(124,77,255,0.12)', color: '#b388ff' }}>🏷️</div>
              <div className={styles.statBody}>
                <p className={styles.statLabel}>Kategori Material</p>
                <p className={styles.statValue}>
                  <AnimatedNumber value={data.kategoriData.length} duration={1000} />
                  <span className={styles.statUnit}> kategori</span>
                </p>
              </div>
            </div>

            {/* Nilai terbesar */}
            {data.materials.length > 0 && (() => {
              const top = [...data.materials].sort((a, b) => b.totalNilai - a.totalNilai)[0];
              return (
                <div className={`${styles.statCard} ${styles.statCardWide}`} id="stat-top-material">
                  <div className={styles.statIcon} style={{ background: 'rgba(201,162,39,0.12)', color: '#e8c04a' }}>🥇</div>
                  <div className={styles.statBody}>
                    <p className={styles.statLabel}>Material Nilai Tertinggi</p>
                    <p className={styles.statValueSm}>{top.namaMaterial}</p>
                    <p className={styles.statValueGold}>{formatRupiah(top.totalNilai)}</p>
                  </div>
                </div>
              );
            })()}

            {/* Stok kritis */}
            {(() => {
              const kritis = data.materials.filter(m => m.hari > 0 && m.hari < 7).length;
              return (
                <div className={`${styles.statCard} ${styles.statCardWide}`} id="stat-stok-kritis">
                  <div className={styles.statIcon} style={{ background: kritis > 0 ? 'rgba(255,82,82,0.12)' : 'rgba(0,200,83,0.12)', color: kritis > 0 ? '#ff5252' : '#00e676' }}>
                    {kritis > 0 ? '⚠️' : '✅'}
                  </div>
                  <div className={styles.statBody}>
                    <p className={styles.statLabel}>Material Stok Kritis (&lt; 7 Hari)</p>
                    <p className={styles.statValue} style={{ color: kritis > 0 ? '#ff5252' : '#00e676' }}>
                      <AnimatedNumber value={kritis} duration={1000} />
                      <span className={styles.statUnit}> item</span>
                    </p>
                    <p className={styles.statSub}>
                      {kritis > 0 ? 'Perlu perhatian segera' : 'Semua stok aman'}
                    </p>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* CHARTS */}
          <Charts kategoriData={data.kategoriData} materials={data.materials} />

          {/* DATA TABLE */}
          <DataTable materials={data.materials} />
        </>
      )}

      {/* === FOOTER === */}
      <footer className={styles.footer}>
        <p>© {new Date().getFullYear()} PT Wijaya Karya Beton — Dashboard Material Strategis</p>
        <p>Data real-time dari Google Sheets · Auto-refresh setiap 30 detik</p>
      </footer>
    </main>
  );
}
