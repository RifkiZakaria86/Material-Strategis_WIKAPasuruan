'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
  RadialBarChart, RadialBar, LabelList
} from 'recharts';
import { KategoriSummary } from '../api/data/route';
import styles from './Charts.module.css';

interface ChartsProps {
  kategoriData: KategoriSummary[];
  materials: {
    namaMaterial: string;
    stokAkhir: number;
    pemakaianHari: number;
    totalNilai: number;
    hargaSatuan: number;
  }[];
}

const COLORS = [
  '#c9a227', '#1e88e5', '#00c853', '#ff6d00',
  '#7c4dff', '#00bcd4', '#ff5252', '#69f0ae',
];

const formatRupiah = (val: number) => {
  if (val >= 1_000_000_000) return `Rp${(val / 1_000_000_000).toFixed(1)}M`;
  if (val >= 1_000_000) return `Rp${(val / 1_000_000).toFixed(1)}Jt`;
  if (val >= 1_000) return `Rp${(val / 1_000).toFixed(0)}Rb`;
  return `Rp${val.toFixed(0)}`;
};

const formatNumber = (val: number) => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}Jt`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}Rb`;
  return val.toLocaleString('id-ID', { maximumFractionDigits: 0 });
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

const CustomBarTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className={styles.tooltip}>
        <p className={styles.tooltipLabel}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: {p.name.includes('Nilai') || p.name.includes('Rupiah')
              ? `Rp${p.value.toLocaleString('id-ID')}`
              : p.value.toLocaleString('id-ID')}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const CustomPieTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className={styles.tooltip}>
        <p className={styles.tooltipLabel}>{item.name}</p>
        <p style={{ color: item.color }}>
          Rp{item.value.toLocaleString('id-ID')}
        </p>
      </div>
    );
  }
  return null;
};

export default function Charts({ kategoriData, materials }: ChartsProps) {
  // Top 10 materials by totalNilai for bar chart
  const topMaterials = [...materials]
    .sort((a, b) => b.totalNilai - a.totalNilai)
    .slice(0, 10)
    .map(m => ({
      name: m.namaMaterial.length > 15 ? m.namaMaterial.substring(0, 13) + '…' : m.namaMaterial,
      fullName: m.namaMaterial,
      'Nilai Rupiah': m.totalNilai,
      'Stok': m.stokAkhir,
    }));

  // Pie data from kategori
  const pieData = kategoriData.map((k, i) => ({
    name: k.nama,
    value: k.totalNilai,
    color: COLORS[i % COLORS.length],
  }));

  // Top materials by stok for consumption chart
  const topByStok = [...materials]
    .filter(m => m.stokAkhir > 0)
    .sort((a, b) => b.stokAkhir - a.stokAkhir)
    .slice(0, 8)
    .map(m => ({
      name: m.namaMaterial.length > 18 ? m.namaMaterial.substring(0, 16) + '…' : m.namaMaterial,
      'Saldo Stok': Math.round(m.stokAkhir),
      'Pemakaian/Hari': Math.round(m.pemakaianHari),
    }));

  return (
    <div className={styles.chartsGrid}>
      {/* Pie Chart — Distribusi Nilai per Kategori */}
      <div className={`${styles.chartCard} ${styles.pieCard}`}>
        <div className={styles.chartHeader}>
          <div className={styles.chartTitleGroup}>
            <span className={styles.chartIcon}>🍩</span>
            <div>
              <h3 className={styles.chartTitle}>Distribusi Nilai per Kategori</h3>
              <p className={styles.chartSubtitle}>Persentase nilai rupiah tiap kelompok material</p>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={110}
              paddingAngle={3}
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip content={<CustomPieTooltip />} />
            <Legend
              formatter={(value) => (
                <span className={styles.legendLabel}>{value}</span>
              )}
              iconType="circle"
              iconSize={8}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Bar Chart — Top 10 Material by Nilai */}
      <div className={`${styles.chartCard} ${styles.barCard}`}>
        <div className={styles.chartHeader}>
          <div className={styles.chartTitleGroup}>
            <span className={styles.chartIcon}>📊</span>
            <div>
              <h3 className={styles.chartTitle}>Top 10 Material — Nilai Tertinggi</h3>
              <p className={styles.chartSubtitle}>Berdasarkan total nilai rupiah (HarSat × Stok)</p>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={topMaterials} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#8fa3c8', fontSize: 10 }}
              angle={-35}
              textAnchor="end"
              interval={0}
              height={70}
            />
            <YAxis
              tick={{ fill: '#8fa3c8', fontSize: 10 }}
              tickFormatter={formatRupiah}
              width={65}
            />
            <Tooltip content={<CustomBarTooltip />} />
            <Bar dataKey="Nilai Rupiah" radius={[4, 4, 0, 0]}>
              {topMaterials.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
              <LabelList
                dataKey="Nilai Rupiah"
                position="top"
                formatter={(val: unknown) => formatRupiah(Number(val))}
                style={{ fill: '#8fa3c8', fontSize: 9 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Bar Chart — Stok vs Pemakaian */}
      <div className={`${styles.chartCard} ${styles.stockCard}`}>
        <div className={styles.chartHeader}>
          <div className={styles.chartTitleGroup}>
            <span className={styles.chartIcon}>📦</span>
            <div>
              <h3 className={styles.chartTitle}>Saldo Stok vs Pemakaian/Hari</h3>
              <p className={styles.chartSubtitle}>8 material dengan stok tertinggi</p>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={topByStok} margin={{ top: 5, right: 20, left: 10, bottom: 70 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#8fa3c8', fontSize: 10 }}
              angle={-35}
              textAnchor="end"
              interval={0}
              height={75}
            />
            <YAxis
              tick={{ fill: '#8fa3c8', fontSize: 10 }}
              tickFormatter={formatNumber}
              width={60}
            />
            <Tooltip content={<CustomBarTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: 8, color: '#8fa3c8', fontSize: 12 }}
              iconType="circle"
              iconSize={8}
            />
            <Bar dataKey="Saldo Stok" fill="#c9a227" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Pemakaian/Hari" fill="#1e88e5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Radial Bar — Kategori Nilai */}
      <div className={`${styles.chartCard} ${styles.radialCard}`}>
        <div className={styles.chartHeader}>
          <div className={styles.chartTitleGroup}>
            <span className={styles.chartIcon}>🎯</span>
            <div>
              <h3 className={styles.chartTitle}>Nilai Rupiah per Kategori</h3>
              <p className={styles.chartSubtitle}>Perbandingan proporsi nilai antar kategori</p>
            </div>
          </div>
        </div>
        <div className={styles.kategoriList}>
          {kategoriData.slice(0, 6).map((k, i) => {
            const maxVal = kategoriData[0]?.totalNilai || 1;
            const pct = (k.totalNilai / maxVal) * 100;
            return (
              <div key={k.nama} className={styles.kategoriItem}>
                <div className={styles.kategoriHeader}>
                  <div className={styles.kategoriBadge} style={{ backgroundColor: COLORS[i % COLORS.length] + '22', color: COLORS[i % COLORS.length] }}>
                    {k.nama}
                  </div>
                  <span className={styles.kategoriValue}>
                    {k.totalNilai >= 1_000_000_000
                      ? `Rp${(k.totalNilai / 1_000_000_000).toFixed(2)}M`
                      : `Rp${(k.totalNilai / 1_000_000).toFixed(1)}Jt`}
                  </span>
                </div>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: COLORS[i % COLORS.length],
                      boxShadow: `0 0 8px ${COLORS[i % COLORS.length]}66`,
                    }}
                  />
                </div>
                <div className={styles.kategoriMeta}>
                  <span>{k.jumlahItem} item</span>
                  <span>{pct.toFixed(1)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
