"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Users,
  Clock,
  ReceiptText,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Building2,
  UserCheck,
  AlertTriangle,
  Sparkles,
  Download,
  Plus,
  Calendar,
  ExternalLink,
  GraduationCap,
  BookOpen,
  MapPin,
  Check,
  X,
  Coins,
} from "lucide-react"

import { TARIF_JENJANG, type WilayahBudgetItem, type BudgetOverviewData } from "@/lib/budget"
export type { WilayahBudgetItem, BudgetOverviewData }

export interface QuickAuditPendingItem {
  id: number
  tanggal: string
  nominal: number | null
  student: {
    id: number
    fullName: string
    schoolName: string
    wilayah: string
  }
  pengawas: {
    id: number
    name: string
    wilayah: string
  }
}

interface AdminDashboardOverviewProps {
  adminName: string
  stats: {
    totalStudents: number
    approvedStudents: number
    activePercentage: number
    pendingStudents: number
    totalPengawas: number
    distinctWilayahCount: number
    pendingAuditCount: number
    totalDanaVerifiedAll: number
    raporBelumDiunggahCount: number
    perluPerhatianAcademicCount: number
  }
  budgetOverview: BudgetOverviewData
  quickAuditItems: QuickAuditPendingItem[]
  scholarshipRates?: Record<string, number>
}

function formatRupiah(amount: number): string {
  return "Rp " + amount.toLocaleString("id-ID")
}

export function AdminDashboardOverview({
  adminName,
  stats,
  budgetOverview,
  quickAuditItems,
  scholarshipRates,
}: AdminDashboardOverviewProps) {
  const rates = scholarshipRates || TARIF_JENJANG
  const [exportNotice, setExportNotice] = useState(false)
  const [selectedWilayahDetail, setSelectedWilayahDetail] = useState<WilayahBudgetItem | null>(null)

  // Quick Export Summary to CSV
  const handleExportSummary = () => {
    const lines = [
      ["RINGKASAN EKSEKUTIF PORTAL ADIK ASUH PVVD", ""],
      ["Tanggal Ekspor", new Date().toLocaleDateString("id-ID", { dateStyle: "full" })],
      ["", ""],
      ["INDIKATOR KUNCI", "NILAI"],
      ["Total Adik Asuh Terdaftar", stats.totalStudents],
      ["Adik Asuh Aktif (Approved)", `${stats.approvedStudents} (${stats.activePercentage}%)`],
      ["Menunggu Konfirmasi Status", stats.pendingStudents],
      ["Total Pengawas Lapangan", stats.totalPengawas],
      ["Jumlah Wilayah Tugas", stats.distinctWilayahCount],
      ["Audit Finansial Menunggu Verifikasi", stats.pendingAuditCount],
      ["Total Dana Tersalurkan Terverifikasi", stats.totalDanaVerifiedAll],
      ["Adik Asuh Belum Ada Rapor", stats.raporBelumDiunggahCount],
      ["Adik Asuh Perlu Perhatian Akademik", stats.perluPerhatianAcademicCount],
      ["", ""],
      ["KEBUTUHAN ANGGARAN BEASISWA (BULANAN)", ""],
      ["Total Anggaran Diperlukan", formatRupiah(budgetOverview.totalAnggaran)],
      ["Siswa Approved Terhitung", `${budgetOverview.totalApprovedStudents - budgetOverview.unassignedCount} Siswa`],
      ["Siswa Belum Ditentukan Jenjang", `${budgetOverview.unassignedCount} Siswa`],
      ["", ""],
      ["RINCIAN PER WILAYAH", "JUMLAH SISWA", "TOTAL ANGGARAN (RP)"],
      ...budgetOverview.items.map((b) => [
        `"${b.wilayah}"`,
        b.studentCount,
        b.subtotal,
      ]),
    ]

    const csvContent =
      "data:text/csv;charset=utf-8," +
      lines.map((e) => e.join(",")).join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute(
      "download",
      `ringkasan-dashboard-admin-${new Date().toISOString().slice(0, 10)}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setExportNotice(true)
    setTimeout(() => setExportNotice(false), 4000)
  }

  // Max subtotal in wilayah for progress bar
  const maxSubtotalInWilayah = Math.max(
    ...budgetOverview.items.map((w) => w.subtotal),
    1
  )

  return (
    <div className="space-y-8">
      {/* 1. Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-xs">
            Selamat Datang, {adminName}!
          </h1>
          <p className="text-xs sm:text-sm text-white/90 max-w-2xl font-medium">
            Ringkasan holistik penyaluran beasiswa, pengawasan lapangan, dan status
            perkembangan adik asuh Vihara Vimala Dharma.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 px-4 py-2 text-xs sm:text-sm font-bold text-black shadow-xs transition cursor-pointer"
          >
            <Download className="size-4 text-black" />
            <span>Export Ringkasan</span>
          </button>

          <a
            href="https://drive.google.com/drive/folders/1Ye-JFlKU449cSGmSRfEfsnSK4Ff630_j?usp=drive_link"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 px-4 py-2 text-xs sm:text-sm font-bold text-black shadow-xs transition cursor-pointer"
          >
            <ExternalLink className="size-4 text-black" />
            <span>Lihat Data UKA</span>
          </a>
        </div>
      </div>

      {exportNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
          <span>Laporan ringkasan eksekutif berhasil diexport ke file CSV.</span>
        </div>
      )}

      {/* 2. 2 KARTU STATISTIK UTAMA */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Kartu 1: Adik Asuh Aktif */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-white p-5.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Adik Asuh Aktif
            </span>
            <div className="flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Users className="size-5" />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <p className="text-3xl font-black text-stone-900 tracking-tight">
              {stats.approvedStudents}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
              <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
              <span>
                {stats.activePercentage}% dari total {stats.totalStudents} siswa
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
            <span>Status Approved</span>
            <Link
              href="/admin/dashboard/data-anak-asuh"
              className="font-bold text-orange-600 hover:underline flex items-center gap-0.5"
            >
              Lihat Data <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>

        {/* Kartu 2: Menunggu Konfirmasi (CLICKABLE -> Kontrol Status) */}
        <Link
          href="/admin/dashboard/kontrol-status"
          className="group relative overflow-hidden rounded-3xl border border-amber-200/90 bg-white p-5.5 shadow-xs flex flex-col justify-between transition hover:border-amber-400 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Menunggu Konfirmasi
            </span>
            <div className="flex size-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="size-5 animate-pulse" />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-stone-900 tracking-tight">
                {stats.pendingStudents}
              </p>
              {stats.pendingStudents > 0 && (
                <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                  Perlu Tindakan
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 font-medium">
              Pendaftaran baru siap diverifikasi
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px]">
            <span className="text-amber-800 font-semibold">Kontrol Status</span>
            <span className="font-bold text-amber-700 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
              Buka Review <ArrowRight className="size-3" />
            </span>
          </div>
        </Link>
      </div>

      {/* 3. AUDIT CEPAT BUKTI TRANSFER (FULL WIDTH LEBAR KE KANAN) */}
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <ReceiptText className="size-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-stone-900">
                Audit Cepat Bukti Transfer
              </h3>
              <p className="text-xs text-stone-500">
                3 berkas penyaluran dana pending terbaru
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-700">
              {stats.pendingAuditCount} Pending
            </span>
            <Link
              href="/admin/dashboard/audit-finansial"
              className="text-xs font-bold text-orange-600 hover:text-orange-700 hidden sm:inline-flex items-center gap-1.5"
            >
              <span>Lihat Seluruh Berkas</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>

        {quickAuditItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-400 rounded-2xl bg-stone-50 border border-dashed border-stone-200">
            <CheckCircle2 className="size-7 text-emerald-500 mx-auto mb-1.5" />
            <p className="font-bold text-stone-800 text-sm">
              Semua Bukti Telah Diaudit
            </p>
            <p className="text-stone-400 mt-0.5">
              Tidak ada antrean verifikasi bukti transfer saat ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {quickAuditItems.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border border-stone-200/80 bg-stone-50/50 hover:bg-orange-50/40 transition flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 text-white font-bold text-sm shadow-2xs">
                    {item.student.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                      {item.student.fullName}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {item.pengawas.name} • Wilayah {item.student.wilayah}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-stone-200/60">
                  <span className="font-mono font-bold text-xs sm:text-sm text-orange-600">
                    {item.nominal ? formatRupiah(item.nominal) : "-"}
                  </span>
                  <Link
                    href="/admin/dashboard/audit-finansial"
                    className="inline-flex items-center gap-1 rounded-xl bg-orange-500 hover:bg-orange-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                  >
                    <span>Validasi</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Link to Full Audit on Mobile */}
        <div className="pt-2 text-center border-t border-stone-100 sm:hidden">
          <Link
            href="/admin/dashboard/audit-finansial"
            className="text-xs font-bold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1.5"
          >
            <span>Lihat Seluruh {stats.pendingAuditCount} Berkas Pending</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* 4. SEJAJAR DESKTOP: Kebutuhan Anggaran Beasiswa (Kiri) & Kondisi & Status Binaan (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* KEBUTUHAN ANGGARAN BEASISWA (BREAKDOWN PER WILAYAH) */}
        <div className="max-sm:order-2 lg:col-span-7 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                    <Coins className="size-4" />
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-stone-900">
                    Kebutuhan Anggaran Beasiswa
                  </h2>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  Estimasi kebutuhan alokasi dana beasiswa per bulan berdasarkan wilayah operasional
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-stone-600">
                  <span className="text-stone-400 font-medium">Standar per jenjang:</span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-800">
                    SD: Rp {(rates.SD ?? 250000).toLocaleString("id-ID")}
                  </span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-800">
                    SMP: Rp {(rates.SMP ?? 300000).toLocaleString("id-ID")}
                  </span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-800">
                    SMA/SMK: Rp {(rates.SMA ?? 400000).toLocaleString("id-ID")}
                  </span>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-800">
                    Kuliah: Rp {(rates.Kuliah ?? 500000).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right bg-orange-50/70 border border-orange-200/80 rounded-2xl px-4 py-2.5 shrink-0">
                <span className="text-[11px] font-bold uppercase text-stone-500 block">
                  Total Anggaran Diperlukan
                </span>
                <span className="text-base sm:text-xl font-black text-orange-600 font-mono">
                  {formatRupiah(budgetOverview.totalAnggaran)}
                </span>
              </div>
            </div>

            {/* List Breakdown per Wilayah */}
            <div className="space-y-4">
              {budgetOverview.items.map((item) => {
                const percentage =
                  maxSubtotalInWilayah > 0
                    ? Math.round((item.subtotal / maxSubtotalInWilayah) * 100)
                    : 0

                return (
                  <div key={item.wilayah} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center justify-center font-extrabold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-lg border border-stone-200/80">
                          {item.wilayah}
                        </span>
                        <span className="text-stone-700 font-semibold">
                          {item.studentCount} Anak Asuh
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-stone-900 text-xs sm:text-sm">
                          {formatRupiah(item.subtotal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedWilayahDetail(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-orange-700 font-bold px-2 py-1 text-[11px] transition shadow-2xs cursor-pointer hover:border-orange-300"
                        >
                          Lihat Detail
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar Container */}
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-500"
                        style={{
                          width: `${Math.max(percentage, item.subtotal > 0 ? 6 : 0)}%`,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Baris tambahan jika ada siswa approved dengan jenjang = NULL */}
          {budgetOverview.unassignedCount > 0 && (
            <div className="rounded-2xl border border-stone-200/90 bg-stone-50/90 p-3.5 flex items-start sm:items-center gap-3 text-xs text-stone-600 animate-in fade-in mt-4">
              <AlertCircle className="size-4.5 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
              <div className="flex-1">
                <p className="font-semibold text-stone-800">
                  Belum Ditentukan Jenjangnya:{" "}
                  <strong className="text-amber-800 font-bold">
                    {budgetOverview.unassignedCount} Anak Asuh
                  </strong>{" "}
                  <span className="text-stone-500 font-normal">
                    (tidak termasuk dalam total anggaran)
                  </span>
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Data terdaftar sebelum fitur jenjang ditambahkan. Silakan lengkapi pada modul Kontrol Status / Data Anak Asuh.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* KONDISI & STATUS BINAAN */}
        <div className="max-sm:order-1 lg:col-span-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-stone-900">
                Kondisi & Status Binaan
              </h2>
              <p className="text-xs text-stone-500">
                Pemantauan kedisiplinan rapor dan standar nilai adik asuh
              </p>
            </div>

            <div className="space-y-3">
              {/* Kategori 1: Rapor Belum Diunggah */}
              <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-amber-600" />
                    <span className="text-xs font-bold text-amber-950">
                      Rapor Belum Diunggah
                    </span>
                  </div>
                  <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-black text-amber-900">
                    {stats.raporBelumDiunggahCount} Siswa
                  </span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Adik asuh belum pernah memperbarui berkas nilai rapor semester di sistem.
                </p>
              </div>

              {/* Kategori 2: Perlu Perhatian (Nilai di Bawah Standar) */}
              <div className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="size-4 text-rose-600" />
                    <span className="text-xs font-bold text-rose-950">
                      Perlu Perhatian Nilai
                    </span>
                  </div>
                  <span className="rounded-full bg-rose-200/70 px-2.5 py-0.5 text-xs font-black text-rose-900">
                    {stats.perluPerhatianAcademicCount} Siswa
                  </span>
                </div>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  Rapor semester terbaru berada di bawah ambang batas (IPK &lt; 2.75 atau Rapor &lt; 75).
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/admin/dashboard/kontrol-status"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 hover:bg-stone-800 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <span>Buka Kontrol Status</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* MODAL DETAIL ANGGARAN WILAYAH */}
      {selectedWilayahDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-xs animate-in fade-in"
          onClick={() => setSelectedWilayahDetail(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-stone-200 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between p-5 sm:p-6 border-b border-stone-100 bg-gradient-to-r from-orange-50/70 via-amber-50/40 to-white">
              <div className="flex items-center gap-3.5">
                <div className="flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 font-black text-white shadow-md shadow-orange-500/20">
                  <Coins className="size-5 sm:size-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-stone-900">
                    Detail Anggaran Wilayah {selectedWilayahDetail.wilayah}
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {selectedWilayahDetail.studentCount} Anak Asuh Aktif • Total Anggaran:{" "}
                    <strong className="text-orange-600 font-mono font-bold">
                      {formatRupiah(selectedWilayahDetail.subtotal)}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedWilayahDetail(null)}
                className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Body (Scrollable List) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {selectedWilayahDetail.students.length === 0 ? (
                <div className="py-12 text-center text-stone-400 space-y-2">
                  <Coins className="size-10 text-stone-300 mx-auto" />
                  <p className="text-sm font-bold text-stone-700">
                    Belum Ada Adik Asuh Aktif
                  </p>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto">
                    Belum ada adik asuh dengan status disetujui (approved) yang tercatat di wilayah {selectedWilayahDetail.wilayah}.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-stone-200/90 overflow-hidden shadow-2xs">
                  <table className="w-full text-left border-collapse border border-stone-200 text-xs">
                    <thead>
                      <tr className="bg-stone-50/90 text-black font-extrabold uppercase border-b border-stone-200">
                        <th className="py-3 px-3.5 text-center w-12 border-r border-stone-200">No</th>
                        <th className="py-3 px-3.5 border-r border-stone-200">Nama Lengkap</th>
                        <th className="py-3 px-3.5 border-r border-stone-200">Jenjang</th>
                        <th className="py-3 px-3.5 text-right">Kebutuhan Anggaran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 bg-white">
                      {selectedWilayahDetail.students.map((student, idx) => (
                        <tr
                          key={student.id}
                          className="hover:bg-orange-50/30 transition"
                        >
                          <td className="py-3 px-3.5 text-center text-stone-400 font-mono font-medium border-r border-stone-200">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3.5 font-bold text-stone-900 border-r border-stone-200">
                            <Link
                              href={`/admin/dashboard/data-anak-asuh/${student.id}`}
                              className="hover:text-orange-600 hover:underline transition"
                              title="Lihat profil anak asuh"
                            >
                              {student.fullName}
                            </Link>
                          </td>
                          <td className="py-3 px-3.5 border-r border-stone-200">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold text-[10px] ${student.jenjang === "Kuliah"
                                    ? "bg-purple-100 text-purple-800"
                                    : student.jenjang === "SMA" || student.jenjang === "SMK"
                                      ? "bg-blue-100 text-blue-800"
                                      : student.jenjang === "SMP"
                                        ? "bg-amber-100 text-amber-800"
                                        : student.jenjang === "SD"
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-stone-100 text-stone-600"
                                  }`}
                              >
                                {student.jenjang}
                              </span>
                              {student.formattedJenjangKelas && student.formattedJenjangKelas !== "-" && (
                                <span className="text-[10px] text-stone-400 font-medium">
                                  ({student.formattedJenjangKelas})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono font-bold text-stone-900">
                            {student.nominal > 0 ? (
                              <span className="text-orange-600">
                                {formatRupiah(student.nominal)}
                              </span>
                            ) : (
                              <span className="text-stone-400 font-normal italic">
                                Belum Ditentukan
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-stone-50 border-t border-stone-200 font-bold text-stone-800">
                      <tr>
                        <td colSpan={3} className="py-3 px-3.5 text-right border-r border-stone-200">
                          Total Anggaran Wilayah:
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-sm text-orange-600 font-black">
                          {formatRupiah(selectedWilayahDetail.subtotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between p-4 sm:px-6 border-t border-stone-100 bg-stone-50/50">
              <span className="text-[11px] text-stone-500">
                Tarif resmi per jenjang: SD Rp {(rates.SD ?? 250000).toLocaleString("id-ID")} • SMP Rp {(rates.SMP ?? 300000).toLocaleString("id-ID")} • SMA/SMK Rp {(rates.SMA ?? 400000).toLocaleString("id-ID")} • Kuliah Rp {(rates.Kuliah ?? 500000).toLocaleString("id-ID")}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWilayahDetail(null)}
                className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
