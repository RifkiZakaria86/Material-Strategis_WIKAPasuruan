import { NextResponse } from 'next/server';

const SHEET_ID = '186oiNdNlAr-O0kDhsP7PA3lAOOl0ZCVk3DR8CG6gStw';
const SHEET_NAME = 'Update';

export interface MaterialRow {
  ksd: string;
  namaMaterial: string;
  satuan: string;
  pemakaianHari: number;
  stokAkhir: number;
  hari: number;
  hargaSatuan: number;
  totalNilai: number;
}

export interface DashboardData {
  materials: MaterialRow[];
  totalNilaiRupiah: number;
  totalStok: number;
  totalPemakaian: number;
  lastUpdated: string;
  kategoriData: KategoriSummary[];
}

export interface KategoriSummary {
  nama: string;
  totalNilai: number;
  jumlahItem: number;
  stokTotal: number;
}

function parseNumber(val: string | null | undefined): number {
  if (!val) return 0;
  const cleaned = String(val)
    .replace(/[^\d.,\-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function getKategori(nama: string): string {
  const n = nama.toLowerCase();
  if (n.includes('pc wire') || n.includes('pc strand') || n.includes('pc bar')) return 'PC Strand & Wire';
  if (n.includes('kawat spiral')) return 'Kawat Spiral';
  if (n.includes('besi beton')) return 'Besi Beton';
  if (n.includes('besi ulir')) return 'Besi Ulir';
  if (n.includes('selubung') || n.includes('ducting')) return 'Selubung/Ducting';
  if (n.includes('semen') || n.includes('cement')) return 'Semen';
  if (n.includes('batu') || n.includes('pasir') || n.includes('agregat')) return 'Agregat';
  if (n.includes('admixture') || n.includes('additive')) return 'Admixture';
  return 'Lainnya';
}

export async function GET() {
  try {
    // Use Google Sheets CSV export URL for public sheets
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_NAME)}`;

    const res = await fetch(url, {
      next: { revalidate: 30 }, // revalidate every 30 seconds
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch sheet: ${res.status}`);
    }

    const csvText = await res.text();
    const lines = csvText.split('\n').filter(line => line.trim());

    if (lines.length < 2) {
      throw new Error('No data in sheet');
    }

    // Skip header row (row 0)
    const materials: MaterialRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Parse CSV properly (handle quoted fields)
      const cols = parseCSVLine(line);

      // Skip empty rows or rows without KSD
      if (!cols[0] || cols[0].replace(/"/g, '').trim() === '') continue;

      const ksd = cols[0]?.replace(/"/g, '').trim() || '';
      const namaMaterial = cols[1]?.replace(/"/g, '').trim() || '';
      const satuan = cols[2]?.replace(/"/g, '').trim() || '';

      // Skip total/summary rows
      if (!ksd || ksd.toLowerCase().includes('total') || namaMaterial.toLowerCase().includes('total')) continue;
      // Skip rows without material name
      if (!namaMaterial) continue;

      // Kolom mapping (0-based index):
      // cols[3]=Volume Lalu, cols[4]=Pendatangan, cols[5]=Pemakaian/Hari
      // cols[6]=SALDO AKHIR, cols[7]=Hari/Umur, cols[8]=Harga Satuan, cols[9]=Total HarSat
      const pemakaianHari = parseNumber(cols[5]?.replace(/"/g, ''));
      const stokAkhir = parseNumber(cols[6]?.replace(/"/g, ''));
      const hari = parseNumber(cols[7]?.replace(/"/g, ''));
      const hargaSatuan = parseNumber(cols[8]?.replace(/"/g, ''));
      const totalNilai = parseNumber(cols[9]?.replace(/"/g, ''));

      if (namaMaterial && (hargaSatuan > 0 || totalNilai > 0 || stokAkhir > 0)) {
        materials.push({
          ksd,
          namaMaterial,
          satuan,
          pemakaianHari,
          stokAkhir,
          hari,
          hargaSatuan,
          totalNilai,
        });
      }
    }

    // Calculate totals
    const totalNilaiRupiah = materials.reduce((sum, m) => sum + m.totalNilai, 0);
    const totalStok = materials.reduce((sum, m) => sum + m.stokAkhir, 0);
    const totalPemakaian = materials.reduce((sum, m) => sum + m.pemakaianHari, 0);

    // Build kategori summary
    const kategoriMap = new Map<string, KategoriSummary>();
    for (const m of materials) {
      const kategori = getKategori(m.namaMaterial);
      if (!kategoriMap.has(kategori)) {
        kategoriMap.set(kategori, { nama: kategori, totalNilai: 0, jumlahItem: 0, stokTotal: 0 });
      }
      const k = kategoriMap.get(kategori)!;
      k.totalNilai += m.totalNilai;
      k.jumlahItem += 1;
      k.stokTotal += m.stokAkhir;
    }
    const kategoriData = Array.from(kategoriMap.values())
      .filter(k => k.totalNilai > 0)
      .sort((a, b) => b.totalNilai - a.totalNilai);

    const data: DashboardData = {
      materials,
      totalNilaiRupiah,
      totalStok,
      totalPemakaian,
      lastUpdated: new Date().toISOString(),
      kategoriData,
    };

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  } catch (error) {
    console.error('Error fetching sheets data:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data dari Google Sheets', details: String(error) },
      { status: 500 }
    );
  }
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}
