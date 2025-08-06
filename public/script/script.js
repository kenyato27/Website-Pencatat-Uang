document.addEventListener("DOMContentLoaded", function () {
  // === Format Nominal Otomatis (dengan titik ribuan) ===
  const nominalInput = document.getElementById("nominalInput");
  if (nominalInput) {
    nominalInput.addEventListener("input", function () {
      let value = this.value.replace(/\D/g, "");
      if (!value) {
        this.value = "";
        return;
      }
      this.value = new Intl.NumberFormat("id-ID").format(value);
    });
  }

  // === Toggle Saldo ===
  const toggleBtn = document.getElementById("toggleSaldo");
  const saldoDisplay = document.getElementById("saldoDisplay");
  const iconEye = document.getElementById("iconEye");
  const saldoAsli = saldoDisplay ? saldoDisplay.dataset.saldo : "Rp. 0";
  let isVisible = false;
  if (toggleBtn && saldoDisplay) {
    toggleBtn.addEventListener("click", () => {
      isVisible = !isVisible;
      saldoDisplay.textContent = isVisible ? saldoAsli : "Rp. •••••";
    });
  }

  //  === Ubah Warna Jenis Transaksi ===
  const select = document.getElementById("jenisTransaksiSelect");
  if (select) {
    function updateTextColor() {
      if (select.value === "pengeluaran") {
        select.classList.remove("text-blue-600");
        select.classList.add("text-red-600");
      } else {
        select.classList.remove("text-red-600");
        select.classList.add("text-blue-600");
      }
    }
    updateTextColor(); // warna awal saat load
    select.addEventListener("change", updateTextColor); // saat user ubah pilihan
  }

  setTimeout(() => {
    document.querySelectorAll(".bg-green-200, .bg-red-200").forEach((el) => {
      el.style.display = "none";
    });
  }, 3000); // 3 detik

  // === Tampilkan Tanggal Hari Ini ===
  function updateTanggalHari() {
    const hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const now = new Date();
    const namaHari = hari[now.getDay()];
    const tanggal = now.getDate();
    const namaBulan = bulan[now.getMonth()];
    const tahun = now.getFullYear();
    const teksTanggal = `${namaHari}, ${tanggal} ${namaBulan} ${tahun}`;
    const tanggalEl = document.getElementById("tanggalHari");
    if (tanggalEl) tanggalEl.textContent = teksTanggal;
  }

  updateTanggalHari();
});
