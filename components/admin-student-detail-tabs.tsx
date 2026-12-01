"use client"

import { useState, useTransition, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  GraduationCap,
  ReceiptText,
  UserCheck,
  Calendar,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  Clock,
  FileText,
  ExternalLink,
  Phone,
  AlertCircle,
  MapPin,
  Heart,
  TrendingUp,
  ShieldCheck,
  Plus,
  Coins,
  History,
  UserRound,
  FileCheck,
  Eye,
  Award,
  Home,
  UploadCloud,
  Trash2,
  X,
} from "lucide-react"
import {
  createAdminNoteAction,
  verifyDisbursementAction,
  uploadRumahAdikAsuhAction,
  deleteRumahAdikAsuhAction,
} from "@/app/actions/admin"
import { formatGradeWithJenjang } from "@/lib/academic"
import { getTarifForJenjang } from "@/lib/budget"

export interface AdminStudentDetailData {
  student: {
    id: number
    username: string
    nik: string
    fullName: string
    dateOfBirth: string
    gender: string
    citaCita: string
    wilayah: string
    alamatLengkap: string
    noHp: string
    riwayatPenyakit: string
    schoolName: string
    jenjang?: string | null
    gradeLevel: string
    programAkselerasi?: boolean
    nilaiRataRata: string
    jumlahSaudara: number
    status: string
    createdAt: string
  }
  pengawas: {
    id: number
    name: string
    wilayah: string
    noHp: string | null
  } | null
  latestNilai: string
  hasAcademicUpdate: boolean
  latestAcademicDate: string | null
  father: {
    name: string
    status: string
    occupation: string
    incomePerMonth: string
    address: string
    phone: string
    medicalHistory: string
  } | null
  mother: {
    name: string
    status: string
    occupation: string
    incomePerMonth: string
    address: string
    phone: string
    medicalHistory: string
  } | null
  guardian: {
    name: string
    status: string
    occupation: string
    incomePerMonth: string
    address: string
    phone: string
    medicalHistory: string
  } | null
  academicUpdates: Array<{
    id: number
    tanggalInput: string
    kelasSaatItu: string
    semester?: string | null
    nilaiRataRata: string
    namaSekolahBaru: string | null
    dokumenRaporUrl: string | null
    dokumenRaporUrls?: string[]
  }>
  disbursements: Array<{
    id: number
    tanggal: string
    pengawasName: string
    fileUrl: string
    status: string
    processedAt: string | null
    keterangan?: string | null
    nominal?: number | null
  }>
  adminNotes: Array<{
    id: number
    adminName: string
    note: string
    createdAt: string
  }>
  bantuanAdjustments: Array<{
    id: number
    adminName: string
    nominalLama: number
    nominalBaru: number
    catatan: string | null
    createdAt: string
  }>
  latestVisit: {
    tanggal: string
    visitorName: string
    visitorRole: string
    catatan: string | null
  } | null
  educationCosts: Array<{
    id: number
    label: string
    amount: number
  }>
  documents?: Array<{
    id: number
    type: string
    fileUrl: string
    keterangan?: string | null
    uploadedAt?: string
    kelas?: string | null
    jenjang?: string | null
    semester?: string | null
  }>
}

function formatRaporTitle(kelas?: string | null, jenjang?: string | null): string {
  const rawKelas = (kelas || "").trim()
  const rawJenjang = (jenjang || "").trim()

  if (!rawKelas && !rawJenjang) return "Rapor Adik Asuh"

  // Kasus Kuliah
  if (
    rawJenjang.toUpperCase() === "KULIAH" ||
    rawKelas.toUpperCase().includes("SEMESTER")
  ) {
    const digitMatch = rawKelas.match(/\d+/)
    return digitMatch ? `Kuliah - Semester ${digitMatch[0]}` : (rawKelas || "Kuliah")
  }

  // Kasus Sekolah (SD, SMP, SMA, SMK)
  const digitMatch = rawKelas.match(/\d+/)
  const kelasLabel = digitMatch ? `Kelas ${digitMatch[0]}` : (rawKelas || "Kelas")

  if (rawJenjang) {
    return `${kelasLabel} - ${rawJenjang}`
  }
  return kelasLabel
}

export function AdminStudentDetailTabs({
  data,
  scholarshipRates,
}: {
  data: AdminStudentDetailData
  scholarshipRates?: Record<string, number>
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<
    "ringkasan" | "identitas" | "akademik" | "dana" | "dokumen_catatan"
  >("ringkasan")

  // Note form state
  const [newNote, setNewNote] = useState("")
  const [noteError, setNoteError] = useState<string | null>(null)
  const [isSubmittingNote, startNoteTransition] = useTransition()

  // Verify disbursement state
  const [verifyingId, setVerifyingId] = useState<number | null>(null)
  const [isVerifying, startVerifyTransition] = useTransition()

  // Rumah Adik Asuh upload state (input manual multi-foto dengan catatan per foto)
  const rumahFileInputRef = useRef<HTMLInputElement>(null)
  const [showRumahForm, setShowRumahForm] = useState(false)
  const [rumahFiles, setRumahFiles] = useState<
    Array<{
      id: string
      file: File
      name: string
      size: number
      previewUrl: string | null
      keterangan: string
    }>
  >([])
  const [rumahError, setRumahError] = useState<string | null>(null)
  const [isUploadingRumah, startRumahTransition] = useTransition()
  const [deletingRumahId, setDeletingRumahId] = useState<number | null>(null)
  const [isDeletingRumah, startDeleteRumahTransition] = useTransition()

  const handleRumahFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setRumahError(null)
    const selectedFiles = Array.from(e.target.files || [])
    e.target.value = ""
    if (selectedFiles.length === 0) return

    const validToAdd: Array<{
      id: string
      file: File
      name: string
      size: number
      previewUrl: string | null
      keterangan: string
    }> = []

    for (const rawFile of selectedFiles) {
      if (rawFile.size > 15 * 1024 * 1024) {
        setRumahError(
          `Ukuran file "${rawFile.name}" terlalu besar (maksimal 15 MB). Silakan pilih file yang lebih kecil.`
        )
        continue
      }

      const processedFile =
        rawFile.type.startsWith("image/") &&
        !rawFile.type.includes("pdf") &&
        rawFile.size > 500 * 1024
          ? await compressImageClientSide(rawFile)
          : rawFile

      const previewUrl = processedFile.type.startsWith("image/")
        ? URL.createObjectURL(processedFile)
        : null

      validToAdd.push({
        id: `rumah-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: processedFile,
        name: rawFile.name,
        size: processedFile.size,
        previewUrl,
        keterangan: "",
      })
    }

    if (validToAdd.length > 0) {
      setRumahFiles((prev) => [...prev, ...validToAdd])
    }
  }

  const handleUpdateRumahFileKeterangan = (id: string, value: string) => {
    setRumahFiles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, keterangan: value } : item))
    )
  }

  const handleRemoveRumahFile = (id: string) => {
    setRumahFiles((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((item) => item.id !== id)
    })
  }

  const resetRumahForm = () => {
    setRumahFiles((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      })
      return []
    })
    setRumahError(null)
    if (rumahFileInputRef.current) {
      rumahFileInputRef.current.value = ""
    }
  }

  const handleUploadRumah = (e: React.FormEvent) => {
    e.preventDefault()
    setRumahError(null)

    if (rumahFiles.length === 0) {
      setRumahError("Silakan pilih minimal satu foto rumah adik asuh terlebih dahulu.")
      return
    }

    const totalSize = rumahFiles.reduce((sum, item) => sum + item.size, 0)

    startRumahTransition(async () => {
      try {
        if (totalSize <= 12 * 1024 * 1024) {
          const formData = new FormData()
          formData.append("studentId", String(data.student.id))
          rumahFiles.forEach((item) => {
            formData.append("files", item.file)
            formData.append("keterangans", item.keterangan.trim())
          })
          const res = await uploadRumahAdikAsuhAction(formData)
          if (!res.success) {
            setRumahError(res.error || "Gagal mengunggah foto rumah adik asuh.")
            return
          }
        } else {
          // Jika total ukuran > 12 MB, unggah satu per satu agar tidak melebihi batas body server action
          for (const item of rumahFiles) {
            const formData = new FormData()
            formData.append("studentId", String(data.student.id))
            formData.append("files", item.file)
            formData.append("keterangans", item.keterangan.trim())
            const res = await uploadRumahAdikAsuhAction(formData)
            if (!res.success) {
              setRumahError(res.error || `Gagal mengunggah "${item.name}".`)
              return
            }
          }
        }

        resetRumahForm()
        setShowRumahForm(false)
        router.refresh()
      } catch (err) {
        console.error("[handleUploadRumah error]", err)
        setRumahError("Terjadi kesalahan koneksi saat mengunggah foto rumah.")
      }
    })
  }

  const handleDeleteRumah = (documentId: number) => {
    setDeletingRumahId(documentId)
    setRumahError(null)
    startDeleteRumahTransition(async () => {
      const res = await deleteRumahAdikAsuhAction(documentId, data.student.id)
      setDeletingRumahId(null)
      if (res.success) {
        router.refresh()
      } else {
        setRumahError(res.error || "Gagal menghapus foto rumah.")
      }
    })
  }

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNote.trim()) return

    setNoteError(null)
    startNoteTransition(async () => {
      const res = await createAdminNoteAction(data.student.id, newNote)
      if (res.success) {
        setNewNote("")
      } else {
        setNoteError(res.error || "Gagal menyimpan catatan.")
      }
    })
  }

  const handleVerifyDisbursement = (proofId: number) => {
    setVerifyingId(proofId)
    startVerifyTransition(async () => {
      await verifyDisbursementAction(proofId, data.student.id)
      setVerifyingId(null)
    })
  }

  // Format clean WhatsApp phone
  const cleanPengawasPhone = data.pengawas?.noHp
    ? data.pengawas.noHp.replace(/\D/g, "").replace(/^0/, "62")
    : null

  const waPengawasUrl = cleanPengawasPhone
    ? `https://wa.me/${cleanPengawasPhone}?text=${encodeURIComponent(
        `Halo ${data.pengawas?.name || "Pengawas"}, kami dari Admin Portal Kakak Asuh ingin berkoordinasi terkait adik asuh ${data.student.fullName}.`
      )}`
    : null

  const totalEducationCost = data.educationCosts.reduce(
    (sum, c) => sum + c.amount,
    0
  )

  const tabs = [
    { id: "ringkasan", label: "Ringkasan", icon: Sparkles },
    { id: "identitas", label: "Identitas", icon: UserRound },
    { id: "akademik", label: "Akademik", icon: GraduationCap },
    { id: "dana", label: "Log Dana", icon: ReceiptText },
    { id: "dokumen_catatan", label: "Dokumen & Catatan", icon: FileText },
  ] as const

  const documents = data.documents || []
  const fotoDocs = documents.filter((d) => d.type === "FOTO_ANAK")
  const raporDocs = documents.filter((d) => d.type === "RAPOR")
  const prestasiDocs = documents.filter((d) => d.type === "PRESTASI")
  const kkDocs = documents.filter((d) => d.type === "KK")
  const sktmDocs = documents.filter((d) => d.type === "SKTM")
  const rumahDocs = documents.filter((d) => d.type === "RUMAH_ADIK_ASUH")
  const otherDocs = documents.filter(
    (d) =>
      ![
        "FOTO_ANAK",
        "RAPOR",
        "PRESTASI",
        "KK",
        "SKTM",
        "RUMAH_ADIK_ASUH",
      ].includes(d.type)
  )

  return (
    <div className="space-y-6">
      {/* Tab Header Navigation */}
      <div className="flex border-b border-stone-200/90 bg-white rounded-2xl p-1.5 shadow-xs overflow-x-auto print:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 min-w-[130px] items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isActive
                  ? "bg-orange-500 text-white shadow-xs shadow-orange-500/25"
                  : "text-stone-600 hover:text-stone-900 hover:bg-stone-50"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: RINGKASAN */}
      {/* ========================================================================= */}
      {activeTab === "ringkasan" && (
        <div className="space-y-6">
          {data.student.programAkselerasi && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs sm:text-sm font-semibold">
              <Sparkles className="size-4 text-purple-600 shrink-0" />
              <span>
                Adik Asuh ini terdaftar dalam <strong>Program Akselerasi (1 Tahun 3 Semester)</strong>.
              </span>
            </div>
          )}

          {/* 2 Metric Summary Cards: Rata-rata Semester & Pengawas Pendamping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Rata-rata Semester */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Rata-rata Semester
                  </span>
                  <div className="flex size-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <TrendingUp className="size-4.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-black text-stone-900">
                  {data.latestNilai}
                </p>
              </div>
              <p className="mt-3 pt-3 border-t border-stone-100 text-xs text-stone-500">
                {data.hasAcademicUpdate
                  ? `Rapor terbaru (${new Date(
                      data.latestAcademicDate!
                    ).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })})`
                  : "Nilai awal pendaftaran (belum ada update)"}
              </p>
            </div>

            {/* 2. Pengawas Pendamping */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Pengawas Pendamping
                  </span>
                  <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <UserCheck className="size-4.5" />
                  </div>
                </div>
                <p className="mt-2 text-base font-bold text-stone-900 truncate">
                  {data.pengawas?.name || "Belum Ditugaskan"}
                </p>
                <p className="text-xs text-stone-500">
                  Wilayah: {data.pengawas?.wilayah || data.student.wilayah}
                </p>
                <p className="mt-1 text-xs font-mono text-stone-600 flex items-center gap-1">
                  <Phone className="size-3 text-stone-400" />
                  {data.pengawas?.noHp || "Nomor belum tersedia"}
                </p>
              </div>

              {waPengawasUrl ? (
                <div className="mt-3 pt-3 border-t border-stone-100">
                  <a
                    href={waPengawasUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
                  >
                    <span>Hubungi via WhatsApp</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              ) : (
                <div className="mt-3 pt-3 border-t border-stone-100 text-[11px] text-stone-400">
                  Kontak WhatsApp belum diatur
                </div>
              )}
            </div>
          </div>

          {/* Section: Data Orang Tua & Wali (Termasuk Gaji / Penghasilan Orang Tua) */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <Heart className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    Data Orang Tua &amp; Wali
                  </h3>
                  <p className="text-xs text-stone-500">
                    Kondisi keluarga, pekerjaan, dan rincian gaji / penghasilan bulanan
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Ayah */}
              <div className="rounded-2xl border border-stone-200/90 bg-stone-50/50 p-5 space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200/70">
                  <span className="font-bold text-stone-900 text-sm">Data Ayah</span>
                  <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                    {data.father?.status || "Belum Diisi"}
                  </span>
                </div>
                {data.father ? (
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <span className="text-stone-400 block mb-0.5 font-medium">Nama Lengkap</span>
                      <strong className="text-sm font-bold text-stone-900">{data.father.name}</strong>
                    </div>

                    {/* Highlight Gaji / Penghasilan Ayah */}
                    <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-0.5">
                      <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                        Gaji / Penghasilan Bulanan
                      </span>
                      <p className="text-sm font-extrabold text-amber-950">
                        {data.father.incomePerMonth || "Tidak Berpenghasilan / Belum Diisi"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-stone-400 block mb-0.5 font-medium">Pekerjaan</span>
                        <span className="font-semibold text-stone-800">{data.father.occupation || "-"}</span>
                      </div>
                      <div>
                        <span className="text-stone-400 block mb-0.5 font-medium">No. Telepon</span>
                        <span className="font-semibold text-stone-800">{data.father.phone || "-"}</span>
                      </div>
                    </div>

                    <div className="pt-1">
                      <span className="text-stone-400 block mb-0.5 font-medium">Alamat Tinggal</span>
                      <span className="text-stone-700 leading-relaxed">{data.father.address || "-"}</span>
                    </div>

                    {data.father.medicalHistory && (
                      <div className="pt-1">
                        <span className="text-stone-400 block mb-0.5 font-medium">Riwayat Penyakit</span>
                        <span className="text-stone-700">{data.father.medicalHistory}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-stone-400">Data ayah belum diinput.</p>
                )}
              </div>

              {/* Ibu */}
              <div className="rounded-2xl border border-stone-200/90 bg-stone-50/50 p-5 space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200/70">
                  <span className="font-bold text-stone-900 text-sm">Data Ibu</span>
                  <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                    {data.mother?.status || "Belum Diisi"}
                  </span>
                </div>
                {data.mother ? (
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <span className="text-stone-400 block mb-0.5 font-medium">Nama Lengkap</span>
                      <strong className="text-sm font-bold text-stone-900">{data.mother.name}</strong>
                    </div>

                    {/* Highlight Gaji / Penghasilan Ibu */}
                    <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-0.5">
                      <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                        Gaji / Penghasilan Bulanan
                      </span>
                      <p className="text-sm font-extrabold text-amber-950">
                        {data.mother.incomePerMonth || "Tidak Berpenghasilan / Belum Diisi"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-stone-400 block mb-0.5 font-medium">Pekerjaan</span>
                        <span className="font-semibold text-stone-800">{data.mother.occupation || "-"}</span>
                      </div>
                      <div>
                        <span className="text-stone-400 block mb-0.5 font-medium">No. Telepon</span>
                        <span className="font-semibold text-stone-800">{data.mother.phone || "-"}</span>
                      </div>
                    </div>

                    <div className="pt-1">
                      <span className="text-stone-400 block mb-0.5 font-medium">Alamat Tinggal</span>
                      <span className="text-stone-700 leading-relaxed">{data.mother.address || "-"}</span>
                    </div>

                    {data.mother.medicalHistory && (
                      <div className="pt-1">
                        <span className="text-stone-400 block mb-0.5 font-medium">Riwayat Penyakit</span>
                        <span className="text-stone-700">{data.mother.medicalHistory}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-stone-400">Data ibu belum diinput.</p>
                )}
              </div>

              {/* Wali (Jika ada) */}
              {data.guardian && data.guardian.name && data.guardian.name.trim() !== "" && data.guardian.name.trim() !== "-" && (
                <div className="rounded-2xl border border-stone-200/90 bg-stone-50/50 p-5 space-y-3.5 md:col-span-2">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-200/70">
                    <span className="font-bold text-stone-900 text-sm">Data Wali</span>
                    <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                      {data.guardian.status || "Wali"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-stone-400 block mb-0.5 font-medium">Nama Wali</span>
                      <strong className="text-sm font-bold text-stone-900">{data.guardian.name}</strong>
                    </div>

                    {/* Highlight Gaji / Penghasilan Wali */}
                    <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-0.5">
                      <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                        Gaji / Penghasilan Bulanan
                      </span>
                      <p className="text-sm font-extrabold text-amber-950">
                        {data.guardian.incomePerMonth || "Tidak Berpenghasilan / Belum Diisi"}
                      </p>
                    </div>

                    <div>
                      <span className="text-stone-400 block mb-0.5 font-medium">Pekerjaan &amp; Telepon</span>
                      <p className="font-semibold text-stone-800">{data.guardian.occupation || "-"}</p>
                      <p className="text-stone-600 mt-0.5">{data.guardian.phone || "-"}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: IDENTITAS (WALI & TEMPAT TINGGAL) */}
      {/* ========================================================================= */}
      {activeTab === "identitas" && (
        <div className="space-y-6">
          {/* Identitas Pribadi & Alamat Siswa */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-stone-900">
              Profil Domisili &amp; Pribadi Siswa
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60 sm:col-span-2 md:col-span-3">
                <span className="text-stone-400 text-xs block font-medium">Alamat Lengkap</span>
                <p className="mt-0.5 font-semibold text-stone-800 leading-relaxed">
                  {data.student.alamatLengkap || "-"}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block font-medium">Nomor Telepon Siswa</span>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {data.student.noHp || "-"}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block font-medium">Tanggal Lahir &amp; Usia</span>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {new Date(data.student.dateOfBirth).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block font-medium">Jenis Kelamin</span>
                <p className="mt-0.5 font-semibold text-stone-800">{data.student.gender}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block font-medium">Jumlah Saudara</span>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {data.student.jumlahSaudara} Orang
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block font-medium">Cita-cita</span>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {data.student.citaCita || "-"}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/60 sm:col-span-2 md:col-span-3">
                <span className="text-stone-400 text-xs block font-medium">Riwayat Penyakit</span>
                <p className="mt-0.5 font-semibold text-stone-800">
                  {data.student.riwayatPenyakit || "Tidak ada riwayat penyakit khusus"}
                </p>
              </div>
            </div>
          </div>

          {/* Data Orang Tua & Wali Lengkap */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Ayah */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <h4 className="font-bold text-stone-900 text-sm">Data Ayah</h4>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                  {data.father?.status || "Belum Diisi"}
                </span>
              </div>
              {data.father ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-stone-400">Nama:</span>{" "}
                    <strong className="text-stone-800">{data.father.name}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400">Pekerjaan:</span>{" "}
                    <span className="text-stone-700">{data.father.occupation || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Penghasilan / Gaji:</span>{" "}
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {data.father.incomePerMonth || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400">Telepon:</span>{" "}
                    <span className="text-stone-700">{data.father.phone || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Alamat:</span>{" "}
                    <span className="text-stone-700">{data.father.address || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Riwayat Medis:</span>{" "}
                    <span className="text-stone-700">{data.father.medicalHistory || "-"}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-stone-400">Data ayah belum diinput.</p>
              )}
            </div>

            {/* Ibu */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <h4 className="font-bold text-stone-900 text-sm">Data Ibu</h4>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                  {data.mother?.status || "Belum Diisi"}
                </span>
              </div>
              {data.mother ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-stone-400">Nama:</span>{" "}
                    <strong className="text-stone-800">{data.mother.name}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400">Pekerjaan:</span>{" "}
                    <span className="text-stone-700">{data.mother.occupation || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Penghasilan / Gaji:</span>{" "}
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {data.mother.incomePerMonth || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400">Telepon:</span>{" "}
                    <span className="text-stone-700">{data.mother.phone || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Alamat:</span>{" "}
                    <span className="text-stone-700">{data.mother.address || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Riwayat Medis:</span>{" "}
                    <span className="text-stone-700">{data.mother.medicalHistory || "-"}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-stone-400">Data ibu belum diinput.</p>
              )}
            </div>

            {/* Wali (Jika ada) */}
            {data.guardian && data.guardian.name && (
              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs space-y-3 md:col-span-2">
                <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                  <h4 className="font-bold text-stone-900 text-sm">Data Wali</h4>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-700">
                    {data.guardian.status}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-stone-400">Nama Wali:</span>{" "}
                    <strong className="text-stone-800">{data.guardian.name}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400">Pekerjaan:</span>{" "}
                    <span className="text-stone-700">{data.guardian.occupation || "-"}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Penghasilan / Gaji:</span>{" "}
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {data.guardian.incomePerMonth || "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400">Telepon:</span>{" "}
                    <span className="text-stone-700">{data.guardian.phone || "-"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: AKADEMIK (TETAP) */}
      {/* ========================================================================= */}
      {activeTab === "akademik" && (
        <div className="space-y-6">
          {/* Info Sekolah Awal */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3">
              Informasi Pendaftaran Awal
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block">Sekolah Asal</span>
                <strong className="text-stone-800">{data.student.schoolName}</strong>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block">Jenjang / Kelas</span>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <strong className="text-stone-800">
                    {formatGradeWithJenjang(data.student.gradeLevel, data.student.jenjang)}
                  </strong>
                  {data.student.programAkselerasi && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
                      Akselerasi (1 Thn 3 Smt)
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                <span className="text-stone-400 text-xs block">Nilai Awal</span>
                <strong className="text-orange-600 font-bold">
                  {data.student.nilaiRataRata || "-"}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200/70">
                <span className="text-orange-900/70 text-xs block font-medium">Alokasi Beasiswa Bulanan</span>
                <strong className="text-orange-600 font-bold block mt-0.5">
                  Rp {getTarifForJenjang(data.student.jenjang, data.student.gradeLevel, scholarshipRates).toLocaleString("id-ID")}
                </strong>
              </div>
            </div>
          </div>

          {/* List Riwayat AcademicUpdate */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">
                Riwayat Perkembangan Nilai &amp; Rapor
              </h3>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                {data.academicUpdates.length} Update Tercatat
              </span>
            </div>

            {data.academicUpdates.length === 0 ? (
              <div className="py-10 text-center text-xs text-stone-400">
                <GraduationCap className="size-8 text-stone-300 mx-auto mb-2" />
                <p className="font-semibold text-stone-700">Belum Ada Riwayat Update Rapor</p>
                <p className="mt-1">
                  Pengawas wilayah atau adik asuh belum menginput data pembaruan semester.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 border border-stone-200/80 rounded-xl overflow-hidden">
                {data.academicUpdates.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-stone-50/50 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">
                          {(() => {
                            const formatted = formatGradeWithJenjang(
                              item.kelasSaatItu,
                              data.student.jenjang
                            )
                            if (
                              formatted.startsWith("Semester") ||
                              data.student.jenjang === "Kuliah"
                            ) {
                              return formatted
                            }
                            return item.semester
                              ? `${formatted} - Semester ${item.semester}`
                              : formatted
                          })()}
                        </span>
                        {idx === 0 && (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Terbaru
                          </span>
                        )}
                        <span className="text-xs text-stone-400 font-mono">
                          {new Date(item.tanggalInput).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      {item.namaSekolahBaru && (
                        <p className="text-xs text-stone-600">
                          Pindah ke: <strong>{item.namaSekolahBaru}</strong>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 block">
                          Nilai Rata-rata
                        </span>
                        <span className="text-lg font-black text-stone-900">
                          {item.nilaiRataRata}
                        </span>
                      </div>

                      {item.dokumenRaporUrls && item.dokumenRaporUrls.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          {item.dokumenRaporUrls.map((url, uIdx) => (
                            <a
                              key={uIdx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-orange-50 border border-orange-200 px-2.5 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-100 transition shadow-2xs"
                            >
                              <FileText className="size-3" />
                              <span>
                                {item.dokumenRaporUrls!.length > 1
                                  ? `Rapor ${uIdx + 1}`
                                  : "Lihat Rapor"}
                              </span>
                              <ExternalLink className="size-2.5 text-orange-500" />
                            </a>
                          ))}
                        </div>
                      ) : item.dokumenRaporUrl ? (
                        <a
                          href={item.dokumenRaporUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 transition shadow-2xs"
                        >
                          <FileText className="size-3.5" />
                          <span>Lihat Rapor</span>
                          <ExternalLink className="size-3 text-orange-500" />
                        </a>
                      ) : (
                        <span className="text-xs text-stone-400 italic">
                          Tanpa Lampiran
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: LOG DANA (TETAP) */}
      {/* ========================================================================= */}
      {activeTab === "dana" && (
        <div className="space-y-6">
          {/* Komponen Biaya Pendidikan */}
          {data.educationCosts.length > 0 && (
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Estimasi Biaya Pendidikan Terdaftar
                </h3>
                <span className="text-xs font-bold text-orange-600">
                  {data.educationCosts.length} Komponen
                </span>
              </div>
              <div className="divide-y divide-stone-100 text-xs sm:text-sm">
                {data.educationCosts.map((c) => (
                  <div key={c.id} className="flex justify-between py-2">
                    <span className="text-stone-600">{c.label}</span>
                    <strong className="text-stone-900">
                      Rp {c.amount.toLocaleString("id-ID")}
                    </strong>
                  </div>
                ))}
                <div className="flex justify-between pt-2.5 text-sm font-extrabold text-orange-600">
                  <span>Total Kebutuhan</span>
                  <span>Rp {totalEducationCost.toLocaleString("id-ID")}</span>
                </div>
              </div>
            </div>
          )}

          {/* List Bukti Penyaluran Dana (Disbursement Proofs) */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Bukti Penyaluran Dana Beasiswa
                </h3>
                <p className="text-xs text-stone-500">
                  Verifikasi transfer dana dan tanda terima dari Pengawas Wilayah
                </p>
              </div>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                {data.disbursements.length} Bukti
              </span>
            </div>

            {data.disbursements.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">
                Belum ada bukti penyaluran dana yang diunggah untuk siswa ini.
              </div>
            ) : (
              <div className="divide-y divide-stone-100 border border-stone-200/80 rounded-xl overflow-hidden">
                {data.disbursements.map((proof) => (
                  <div
                    key={proof.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50/50 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {proof.status === "verified" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="size-3 text-emerald-500" />
                            Terverifikasi
                          </span>
                        ) : proof.status === "rejected" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
                            <AlertCircle className="size-3 text-rose-500" />
                            Ditolak
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
                            <Clock className="size-3 text-amber-500" />
                            Menunggu Audit
                          </span>
                        )}
                        <span className="text-xs text-stone-500 font-mono">
                          {new Date(proof.tanggal).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600">
                        Diunggah oleh: <strong>{proof.pengawasName}</strong>
                        {proof.processedAt && (
                          <span className="text-stone-400 ml-1.5">
                            • Diproses:{" "}
                            {new Date(proof.processedAt).toLocaleDateString(
                              "id-ID"
                            )}
                          </span>
                        )}
                      </p>
                      {proof.keterangan && (
                        <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200/80 rounded-lg px-2.5 py-1 mt-1 inline-block">
                          <span className="font-semibold text-stone-700">Keterangan:</span>{" "}
                          {proof.keterangan}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {proof.fileUrl && (
                        <a
                          href={proof.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200 transition"
                        >
                          <FileText className="size-3.5" />
                          <span>Lihat Bukti</span>
                          <ExternalLink className="size-3 text-stone-400" />
                        </a>
                      )}

                      {proof.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => handleVerifyDisbursement(proof.id)}
                          disabled={isVerifying && verifyingId === proof.id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition cursor-pointer disabled:opacity-50 shadow-2xs"
                        >
                          {isVerifying && verifyingId === proof.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="size-3.5" />
                          )}
                          <span>Tandai Terverifikasi</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: DOKUMEN & CATATAN */}
      {/* ========================================================================= */}
      {activeTab === "dokumen_catatan" && (
        <div className="space-y-6">
          {/* 1. SECTION DOKUMEN YANG DI-UPLOAD */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <FileText className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    Dokumen Berkas yang Diunggah
                  </h3>
                  <p className="text-xs text-stone-500">
                    Daftar seluruh berkas persyaratan dan dokumen pendukung anak asuh
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 border border-orange-200">
                {documents.length} Dokumen
              </span>
            </div>

            <div className="space-y-6">
              {/* 1.0 Rumah Adik Asuh (Input Manual oleh Admin) */}
              <div className="space-y-3 rounded-2xl border border-amber-200/80 bg-amber-50/20 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-2">
                      <Home className="size-4 text-orange-600" />
                      <span>Rumah Adik Asuh</span>
                    </h4>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                      {rumahDocs.length} Foto
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (showRumahForm) {
                        resetRumahForm()
                        setShowRumahForm(false)
                      } else {
                        setShowRumahForm(true)
                        setRumahError(null)
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 text-xs font-bold shadow-2xs transition cursor-pointer print:hidden"
                    title="Tambah foto rumah adik asuh"
                  >
                    {showRumahForm ? (
                      <>
                        <X className="size-3.5" />
                        <span>Tutup Form</span>
                      </>
                    ) : (
                      <>
                        <Plus className="size-4" />
                        <span>Tambah Foto Rumah</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Form Input Manual Admin untuk Foto Rumah Adik Asuh */}
                {showRumahForm && (
                  <form
                    onSubmit={handleUploadRumah}
                    className="rounded-2xl border border-orange-200 bg-white p-4 space-y-3.5 shadow-xs animate-in fade-in slide-in-from-top-1 duration-200 print:hidden"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-stone-800">
                          Foto Rumah Adik Asuh <span className="text-rose-500">*</span>
                        </label>
                        {rumahFiles.length > 0 && (
                          <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                            {rumahFiles.length} foto dipilih
                          </span>
                        )}
                      </div>

                      <input
                        ref={rumahFileInputRef}
                        id="rumahAdikAsuhInput"
                        type="file"
                        multiple
                        accept="image/*,.pdf"
                        onChange={handleRumahFileChange}
                        className="hidden"
                      />

                      {rumahFiles.length === 0 ? (
                        <label
                          htmlFor="rumahAdikAsuhInput"
                          className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/30 p-5 text-center cursor-pointer hover:bg-orange-50/70 transition"
                        >
                          <div className="flex size-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                            <UploadCloud className="size-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-stone-800">
                              Klik untuk memilih satu atau lebih foto rumah
                            </p>
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              Bisa pilih banyak foto sekaligus • Format JPG, PNG, WEBP, HEIC, atau PDF (Maks. 15 MB/file)
                            </p>
                          </div>
                        </label>
                      ) : (
                        <div className="space-y-3">
                          {rumahFiles.map((item, idx) => (
                            <div
                              key={item.id}
                              className="flex flex-col gap-2.5 rounded-xl border border-orange-200 bg-orange-50/40 p-3"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  {item.previewUrl ? (
                                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-orange-200 bg-white">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={item.previewUrl}
                                        alt={`Preview Rumah ${idx + 1}`}
                                        className="size-full object-cover"
                                      />
                                    </div>
                                  ) : (
                                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                                      <FileText className="size-5" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-stone-900 truncate max-w-[180px] sm:max-w-xs">
                                      {idx + 1}. {item.name}
                                    </p>
                                    <p className="text-[11px] text-stone-500">
                                      {(item.size / 1024).toFixed(0)} KB • Siap diunggah
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveRumahFile(item.id)}
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                                  title="Hapus foto ini"
                                >
                                  <X className="size-4" />
                                </button>
                              </div>

                              {/* Catatan khusus untuk masing-masing foto */}
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`rumah-note-${item.id}`}
                                  className="text-[11px] font-bold text-stone-700"
                                >
                                  Catatan Foto #{idx + 1}
                                </label>
                                <input
                                  id={`rumah-note-${item.id}`}
                                  type="text"
                                  value={item.keterangan}
                                  onChange={(e) =>
                                    handleUpdateRumahFileKeterangan(item.id, e.target.value)
                                  }
                                  placeholder="Contoh: Kamar mandi, Tampak depan, Ruang tamu, Dapur..."
                                  className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs sm:text-sm font-medium text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition"
                                  disabled={isUploadingRumah}
                                />
                              </div>
                            </div>
                          ))}

                          <label
                            htmlFor="rumahAdikAsuhInput"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-orange-300 bg-white px-3.5 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer transition shadow-2xs"
                          >
                            <Plus className="size-3.5 text-orange-600" />
                            <span>Tambah Foto Lagi</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {rumahError && (
                      <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                        <AlertCircle className="size-3.5 shrink-0" />
                        <span>{rumahError}</span>
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          resetRumahForm()
                          setShowRumahForm(false)
                        }}
                        disabled={isUploadingRumah}
                        className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition cursor-pointer disabled:opacity-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isUploadingRumah || rumahFiles.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingRumah ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            <span>Mengunggah...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="size-3.5" />
                            <span>
                              Simpan Foto Rumah{rumahFiles.length > 1 ? ` (${rumahFiles.length})` : ""}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {rumahError && !showRumahForm && (
                  <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                    <AlertCircle className="size-3.5 shrink-0" />
                    <span>{rumahError}</span>
                  </p>
                )}

                {/* Daftar Foto Rumah yang Sudah Diunggah */}
                {rumahDocs.length === 0 ? (
                  !showRumahForm && (
                    <div className="py-6 text-center text-xs text-stone-400 border border-dashed border-amber-200/80 rounded-xl bg-white/70">
                      <Home className="size-6 text-amber-300 mx-auto mb-1.5" />
                      <p className="font-semibold text-stone-600">
                        Belum ada dokumentasi rumah adik asuh
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        Klik tombol <strong>+ Tambah Foto Rumah</strong> untuk mengunggah foto dan keterangan kondisi rumah.
                      </p>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {rumahDocs.map((doc, idx) => (
                      <div
                        key={doc.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl bg-white p-3.5 border border-amber-200/80 shadow-2xs hover:border-orange-300 transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {doc.fileUrl && !doc.fileUrl.toLowerCase().includes(".pdf") ? (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-amber-200 bg-amber-50 shadow-2xs group"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={doc.fileUrl}
                                alt={`Rumah Adik Asuh ${idx + 1}`}
                                className="size-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            </a>
                          ) : (
                            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                              <Home className="size-6" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 leading-snug break-words">
                                {doc.keterangan
                                  ? doc.keterangan
                                  : `Foto Rumah ${rumahDocs.length > 1 ? `#${idx + 1}` : ""}`}
                              </p>
                              {doc.uploadedAt && (
                                <span className="text-[10px] font-mono text-stone-400 shrink-0 mt-0.5">
                                  {new Date(doc.uploadedAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-amber-700">
                              {doc.keterangan
                                ? `Foto Rumah ${rumahDocs.length > 1 ? `#${idx + 1}` : ""}`
                                : "Tanpa catatan foto"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-orange-50 border border-orange-200 px-3 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-100 transition shadow-2xs"
                            >
                              <Eye className="size-3" />
                              <span>Lihat Foto</span>
                              <ExternalLink className="size-3 text-orange-500" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteRumah(doc.id)}
                            disabled={isDeletingRumah && deletingRumahId === doc.id}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50 print:hidden"
                            title="Hapus foto rumah ini"
                          >
                            {isDeletingRumah && deletingRumahId === doc.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="size-3.5" />
                            )}
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {documents.filter((d) => d.type !== "RUMAH_ADIK_ASUH").length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-400 border border-dashed border-stone-200 rounded-2xl bg-stone-50/50">
                  <FileText className="size-8 text-stone-300 mx-auto mb-2" />
                  <p className="font-semibold text-stone-700">Belum Ada Dokumen Pendaftaran / Rapor Terunggah</p>
                  <p className="mt-1">
                    Berkas foto anak, rapor, KK, atau SKTM belum diunggah untuk anak asuh ini.
                  </p>
                </div>
              ) : (
              <div className="space-y-5">
                {/* 1.1 Foto Anak */}
                {fotoDocs.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                      <Eye className="size-3.5 text-orange-500" />
                      <span>Foto Anak</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {fotoDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50/80 p-3.5 border border-stone-200/70 hover:bg-orange-50/40 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {doc.fileUrl ? (
                              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-orange-200 bg-amber-100 shadow-2xs">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={doc.fileUrl}
                                  alt="Foto Anak"
                                  className="size-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                                <Eye className="size-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                Foto Resmi Anak Asuh
                              </p>
                              <span className="text-[11px] text-stone-400 block font-mono">
                                Tipe: FOTO_ANAK
                              </span>
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition shadow-2xs shrink-0"
                            >
                              <span>Buka Foto</span>
                              <ExternalLink className="size-3 text-stone-400" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1.2 Dokumen Rapor */}
                {raporDocs.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                      <GraduationCap className="size-3.5 text-orange-500" />
                      <span>Dokumen Rapor &amp; Akademik</span>
                    </h4>
                    <div className="space-y-2">
                      {raporDocs.map((doc, idx, arr) => {
                        const docKelas = doc.kelas || data.student.gradeLevel
                        const docJenjang = doc.jenjang || data.student.jenjang
                        const title = formatRaporTitle(docKelas, docJenjang)

                        let semesterLabel = doc.semester
                        if (!semesterLabel) {
                          if (arr.length > 1) {
                            semesterLabel = idx % 2 === 0 ? "Semester Ganjil" : "Semester Genap"
                          } else {
                            const digitMatch = (docKelas || "").match(/\d+/)
                            const digit = digitMatch ? parseInt(digitMatch[0], 10) : 1
                            semesterLabel = digit % 2 === 1 ? "Semester Ganjil" : "Semester Genap"
                          }
                        }
                        if (!semesterLabel.toLowerCase().startsWith("semester")) {
                          semesterLabel = `Semester ${semesterLabel}`
                        }

                        return (
                          <div
                            key={doc.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-stone-50/80 p-3.5 border border-stone-200/70 hover:bg-orange-50/40 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600 shadow-2xs">
                                <GraduationCap className="size-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                  {title}
                                </p>
                                <span className="text-[11px] font-semibold text-orange-700 block">
                                  Tipe: {semesterLabel}
                                </span>
                              </div>
                            </div>
                            {doc.fileUrl && (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition shadow-2xs shrink-0 self-end sm:self-center"
                              >
                                <FileText className="size-3 text-orange-600" />
                                <span>Lihat Rapor</span>
                                <ExternalLink className="size-3 text-stone-400" />
                              </a>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* 1.3 Prestasi */}
                {prestasiDocs.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                      <Award className="size-3.5 text-purple-600" />
                      <span>Sertifikat &amp; Piagam Prestasi</span>
                    </h4>
                    <div className="space-y-2">
                      {prestasiDocs.map((doc, idx, arr) => (
                        <div
                          key={doc.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-purple-50/40 p-3.5 border border-purple-200/70 hover:bg-purple-50/80 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700 shadow-2xs">
                              <Award className="size-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                {arr.length > 1
                                  ? `Sertifikat / Piagam Prestasi (${idx + 1})`
                                  : "Sertifikat / Piagam Prestasi"}
                              </p>
                              <span className="text-[11px] font-semibold text-purple-700 block">
                                Tipe: PRESTASI
                              </span>
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-purple-200 px-3 py-1.5 text-xs font-bold text-purple-700 hover:bg-purple-100 transition shadow-2xs shrink-0 self-end sm:self-center"
                            >
                              <FileText className="size-3" />
                              <span>Buka Dokumen</span>
                              <ExternalLink className="size-3 text-purple-400" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1.4 Dokumen Verifikasi (KK & SKTM) */}
                {(kkDocs.length > 0 || sktmDocs.length > 0) && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                      <ShieldCheck className="size-3.5 text-emerald-600" />
                      <span>Dokumen Kependudukan &amp; Kelayakan</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {kkDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/40 p-3.5 border border-emerald-200/70 hover:bg-emerald-50/80 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs">
                              <ShieldCheck className="size-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                Kartu Keluarga (KK)
                              </p>
                              <span className="text-[11px] font-semibold text-emerald-700 block">
                                Tipe: KK
                              </span>
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-2xs shrink-0"
                            >
                              <FileText className="size-3" />
                              <span>Lihat KK</span>
                              <ExternalLink className="size-3 text-emerald-400" />
                            </a>
                          )}
                        </div>
                      ))}

                      {sktmDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/40 p-3.5 border border-emerald-200/70 hover:bg-emerald-50/80 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs">
                              <FileCheck className="size-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                Surat Keterangan Tidak Mampu
                              </p>
                              <span className="text-[11px] font-semibold text-emerald-700 block">
                                Tipe: SKTM
                              </span>
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-2xs shrink-0"
                            >
                              <FileText className="size-3" />
                              <span>Lihat SKTM</span>
                              <ExternalLink className="size-3 text-emerald-400" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1.5 Dokumen Lainnya */}
                {otherDocs.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-2">
                      <FileText className="size-3.5 text-stone-500" />
                      <span>Dokumen Lainnya</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {otherDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50/80 p-3.5 border border-stone-200/70 hover:bg-stone-100 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-stone-200 text-stone-600 shadow-2xs">
                              <FileText className="size-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                                Berkas {doc.type}
                              </p>
                              <span className="text-[11px] font-mono text-stone-400 block">
                                Tipe: {doc.type}
                              </span>
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 transition shadow-2xs shrink-0"
                            >
                              <span>Buka File</span>
                              <ExternalLink className="size-3 text-stone-400" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          </div>

          {/* 2. SECTION CATATAN EVALUASI KAKAK ASUH */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <MessageSquare className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    Catatan Evaluasi Kakak Asuh
                  </h3>
                  <p className="text-xs text-stone-500">
                    Riwayat catatan internal dan arahan pembinaan untuk anak asuh ini
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                {data.adminNotes.length} Catatan
              </span>
            </div>

            {/* Form Tambah Catatan Baru */}
            <form onSubmit={handleAddNote} className="space-y-3 print:hidden">
              <div className="relative">
                <textarea
                  rows={3}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Tulis catatan evaluasi atau instruksi pembinaan baru untuk anak asuh ini..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/60 p-3.5 text-xs sm:text-sm text-stone-800 placeholder-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition resize-none"
                  disabled={isSubmittingNote}
                />
              </div>

              {noteError && (
                <p className="text-xs font-semibold text-rose-600 flex items-center gap-1">
                  <AlertCircle className="size-3.5" />
                  {noteError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingNote || !newNote.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 transition cursor-pointer shadow-xs shadow-orange-500/20"
                >
                  {isSubmittingNote ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  <span>{isSubmittingNote ? "Menyimpan..." : "Kirim Catatan"}</span>
                </button>
              </div>
            </form>

            {/* List Riwayat Catatan */}
            <div className="space-y-3 pt-3 border-t border-stone-100">
              {data.adminNotes.length === 0 ? (
                <div className="py-6 text-center text-xs text-stone-400">
                  Belum ada catatan evaluasi untuk anak asuh ini. Tulis catatan
                  pertama di atas.
                </div>
              ) : (
                data.adminNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl bg-stone-50/80 border border-stone-200/70 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-900 flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-orange-500" />
                        {note.adminName}
                      </span>
                      <span className="text-stone-400 font-mono text-[11px]">
                        {new Date(note.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                      {note.note}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

async function compressImageClientSide(file: File): Promise<File> {
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf") ||
    file.size < 500 * 1024
  ) {
    return file
  }

  try {
    return await new Promise<File>((resolve) => {
      const img = new window.Image()
      const url = URL.createObjectURL(file)

      img.onload = () => {
        URL.revokeObjectURL(url)
        const maxDimension = 1920
        let { width, height } = img

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")

        if (!ctx) return resolve(file)

        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size < file.size) {
              const baseName = file.name.replace(/\.[^/.]+$/, "")
              resolve(
                new File([blob], `${baseName}.jpg`, {
                  type: "image/jpeg",
                  lastModified: Date.now(),
                })
              )
            } else {
              resolve(file)
            }
          },
          "image/jpeg",
          0.82
        )
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        resolve(file)
      }

      img.src = url
    })
  } catch {
    return file
  }
}
