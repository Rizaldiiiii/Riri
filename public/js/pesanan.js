/* =========================================================================
   Halaman Pemesanan
   - Validasi BVA lengkap + efek Exaggeration (getar 6px, border merah, aria-invalid, pesan solid, fokus)
   - Loading bouncing dots saat mengirim pesanan
   - Panel sukses Peak-End Rule setelah POST /api/pesanan berhasil
   - Metode penerimaan (jemput / antar) dan rincian biaya
   ========================================================================= */
(function () {
  'use strict';

  var form = document.getElementById('formulirPesanan');
  var kotakPesan = document.getElementById('pesanFormulir');
  var tombolKirim = document.getElementById('tombolKirim');
  var tombolWa = document.getElementById('tombolWa');

  var namaInput = document.getElementById('nama');
  var whatsappInput = document.getElementById('whatsapp');
  var pilihanProduk = document.getElementById('produk');
  var jumlahInput = document.getElementById('jumlah');
  var bidangMetode = document.getElementById('bidangMetode');
  var metodeJemputInput = document.getElementById('metodeJemput');
  var bidangAntar = document.getElementById('bidangAntar');
  var bidangJemput = document.getElementById('bidangJemput');
  var subBidangAlamat = document.getElementById('subBidangAlamat');
  var subBidangLokasi = document.getElementById('subBidangLokasi');
  var alamatInput = document.getElementById('alamat');
  var lokasiInput = document.getElementById('lokasiUrl');
  var catatanInput = document.getElementById('catatan');
  var persetujuanInput = document.getElementById('persetujuan');
  var kotakPersetujuan = persetujuanInput ? persetujuanInput.closest('.persetujuan') : null;

  var alamatKantorKotak = document.getElementById('alamatKantor');
  var tautanLokasiKantor = document.getElementById('tautanLokasiKantor');
  var perkiraanSubtotal = document.getElementById('perkiraanSubtotal');
  var perkiraanOngkir = document.getElementById('perkiraanOngkir');
  var perkiraanTotal = document.getElementById('perkiraanTotal');

  var panelSukses = document.getElementById('panelSuksesPesanan');
  var subteksSukses = document.getElementById('subteksSuksesPesanan');
  var ringkasanSukses = document.getElementById('ringkasanSuksesPesanan');
  var tombolSelesaiSukses = document.getElementById('tombolSelesaiSukses');
  var tombolSilangSukses = document.getElementById('tombolSilangSukses');

  var varianTersimpan = [];
  var konfigTersimpan = null;

  var TEKS_ONGKIR_MENUNGGU = 'Akan dikonfirmasi pengelola';
  var TEKS_TOTAL_MENUNGGU = 'Subtotal ditambah ongkos kirim';
  var TEKS_ONGKIR_WA = 'Ongkos kirim: akan dikonfirmasi pengelola';

  function tampilkanPesan(jenis, teks) {
    kotakPesan.className = 'pesan terlihat ' + jenis;
    kotakPesan.textContent = teks;
  }

  function bersihkanPesan() {
    kotakPesan.className = 'pesan';
    kotakPesan.textContent = '';
  }

  function bersihkanPesanJikaTidakAdaSalah() {
    var masihSalah = form.querySelector('[aria-invalid="true"]');
    if (!masihSalah && kotakPesan.classList.contains('pesan-galat')) {
      bersihkanPesan();
    }
  }

  function varianTerpilih() {
    return varianTersimpan.find(function (v) { return v.id === pilihanProduk.value; }) || null;
  }

  function parseJumlahBulat(teksMentah) {
    var nilaiTeks = String(teksMentah === undefined || teksMentah === null ? '' : teksMentah).trim();
    if (!/^-?\d+$/.test(nilaiTeks)) return Number.NaN;
    return Number.parseInt(nilaiTeks, 10);
  }

  function jumlahSah() {
    var nilai = parseJumlahBulat(jumlahInput.value);
    return Number.isInteger(nilai) && nilai >= 1 && nilai <= 500 ? nilai : 0;
  }

  function metodeTerpilih() {
    var kotak = form.querySelector('input[name="metode"]:checked');
    return kotak ? kotak.value : '';
  }

  function teksAlamatKantor() {
    var konfig = konfigTersimpan && konfigTersimpan.pengiriman;
    return (konfig && konfig.alamatKantor) || '-';
  }

  function urlAlamatKantor() {
    var konfig = konfigTersimpan && konfigTersimpan.pengiriman;
    var url = konfig && typeof konfig.alamatKantorUrl === 'string' ? konfig.alamatKantorUrl.trim() : '';
    return /^https?:\/\//i.test(url) ? url : '';
  }

  function labelMetode(metode) {
    if (metode === 'antar') return 'Antar ke lokasi pembeli';
    if (metode === 'jemput') return 'Jemput sendiri di kantor';
    return '-';
  }

  function gambarLokasi() {
    var metode = metodeTerpilih();
    bidangAntar.hidden = metode !== 'antar';
    bidangJemput.hidden = metode !== 'jemput';
    alamatInput.required = metode === 'antar';

    if (metode !== 'antar') {
      BFB.hapusKolomSalah(alamatInput, { wadah: subBidangAlamat, kunci: 'alamat' });
      if (lokasiInput) BFB.hapusKolomSalah(lokasiInput, { wadah: subBidangLokasi, kunci: 'lokasiUrl' });
    }

    if (alamatKantorKotak) alamatKantorKotak.textContent = teksAlamatKantor();
    if (tautanLokasiKantor) {
      var urlKantor = urlAlamatKantor();
      if (metode === 'jemput' && urlKantor) {
        tautanLokasiKantor.href = urlKantor;
        tautanLokasiKantor.hidden = false;
      } else {
        tautanLokasiKantor.removeAttribute('href');
        tautanLokasiKantor.hidden = true;
      }
    }
  }

  function perbaruiRingkasan() {
    var v = varianTerpilih();
    var jumlah = jumlahSah();
    var subtotal = v && jumlah ? v.harga * jumlah : 0;
    var metode = metodeTerpilih();

    perkiraanSubtotal.textContent = BFB.rupiah(subtotal);

    if (metode === 'jemput') {
      perkiraanOngkir.textContent = BFB.rupiah(0);
      perkiraanTotal.textContent = BFB.rupiah(subtotal);
      return;
    }
    if (metode === 'antar') {
      perkiraanOngkir.textContent = TEKS_ONGKIR_MENUNGGU;
      perkiraanTotal.textContent = TEKS_TOTAL_MENUNGGU;
      return;
    }
    perkiraanOngkir.textContent = '—';
    perkiraanTotal.textContent = '—';
  }

  function bacaFormulir() {
    return {
      nama: namaInput.value.trim(),
      whatsapp: whatsappInput.value.trim(),
      produkId: pilihanProduk.value,
      jumlahMentah: String(jumlahInput.value || '').trim(),
      catatan: catatanInput.value.trim(),
      persetujuan: persetujuanInput.checked,
      metode: metodeTerpilih(),
      alamat: alamatInput.value.trim(),
      lokasiUrl: lokasiInput ? lokasiInput.value.trim() : ''
    };
  }

  /* --- Validasi per kolom (BVA sinkron dengan aturan backend) ----------- */
  function cekNama(nilai) {
    if (!nilai) return 'Nama lengkap wajib diisi.';
    if (nilai.length < 3) return 'Nama minimal 3 karakter.';
    if (nilai.length > 100) return 'Nama maksimal 100 karakter.';
    return null;
  }

  function cekWhatsapp(nilai) {
    if (!nilai) return 'Nomor WhatsApp wajib diisi.';
    if (nilai.length > 16) return 'Nomor WhatsApp maksimal 16 karakter.';
    var bersih = nilai.replace(/[^\d+]/g, '');
    if (bersih !== nilai || !/^\+?\d{8,16}$/.test(bersih)) {
      return 'Nomor WhatsApp tidak valid. Gunakan 8 sampai 16 digit angka, contoh 6281234567890.';
    }
    return null;
  }

  function cekProduk(produkId) {
    if (!produkId) return 'Pilihan produk wajib dipilih.';
    if (varianTersimpan.length && !varianTersimpan.some(function (v) { return v.id === produkId; })) {
      return 'Pilihan produk tidak dikenal.';
    }
    return null;
  }

  function cekJumlah(mentah) {
    if (!mentah) return 'Jumlah pesanan wajib diisi.';
    var angka = parseJumlahBulat(mentah);
    if (!Number.isInteger(angka) || angka < 1 || angka > 500) {
      return 'Jumlah pesanan harus berupa angka bulat 1 sampai 500.';
    }
    return null;
  }

  function cekMetode(metode) {
    if (metode !== 'jemput' && metode !== 'antar') {
      return 'Pilih metode penerimaan: jemput sendiri di kantor atau antar ke lokasi pembeli.';
    }
    return null;
  }

  function cekAlamat(alamat) {
    if (!alamat) return 'Alamat lengkap tujuan pengantaran wajib diisi.';
    if (alamat.length < 10) return 'Alamat lengkap untuk metode antar minimal 10 karakter.';
    if (alamat.length > 300) return 'Alamat lengkap untuk metode antar maksimal 300 karakter.';
    return null;
  }

  function cekLokasiUrl(url) {
    if (!url) return null;
    if (url.length > 500) return 'Tautan lokasi maksimal 500 karakter.';
    if (!/^https?:\/\//i.test(url)) return 'Tautan lokasi harus berawalan http:// atau https://.';
    return null;
  }

  function cekCatatan(catatan) {
    if (catatan.length > 500) return 'Catatan maksimal 500 karakter.';
    return null;
  }

  function cekPersetujuan(setuju) {
    if (!setuju) return 'Persetujuan penggunaan data pelanggan wajib dicentang.';
    return null;
  }

  function validasiSeluruhFormulir(isi) {
    var daftarSalah = [];

    function catat(kontrol, pesan, opsi) {
      if (!pesan) {
        BFB.hapusKolomSalah(kontrol, opsi);
        return;
      }
      BFB.tandaiKolomSalah(kontrol, pesan, opsi);
      daftarSalah.push({ kontrol: kontrol, pesan: pesan });
    }

    catat(namaInput, cekNama(isi.nama), { kunci: 'nama' });
    catat(whatsappInput, cekWhatsapp(isi.whatsapp), { kunci: 'whatsapp' });
    catat(pilihanProduk, cekProduk(isi.produkId), { kunci: 'produk' });
    catat(jumlahInput, cekJumlah(isi.jumlahMentah), { kunci: 'jumlah' });
    catat(metodeJemputInput, cekMetode(isi.metode), {
      kunci: 'metode',
      kelompok: true,
      kelompokEl: bidangMetode,
      wadah: bidangMetode
    });

    if (isi.metode === 'antar') {
      catat(alamatInput, cekAlamat(isi.alamat), { wadah: subBidangAlamat, kunci: 'alamat' });
      if (lokasiInput) {
        catat(lokasiInput, cekLokasiUrl(isi.lokasiUrl), { wadah: subBidangLokasi, kunci: 'lokasiUrl' });
      }
    } else {
      BFB.hapusKolomSalah(alamatInput, { wadah: subBidangAlamat, kunci: 'alamat' });
      if (lokasiInput) BFB.hapusKolomSalah(lokasiInput, { wadah: subBidangLokasi, kunci: 'lokasiUrl' });
    }

    catat(catatanInput, cekCatatan(isi.catatan), { kunci: 'catatan' });
    catat(persetujuanInput, cekPersetujuan(isi.persetujuan), {
      kunci: 'persetujuan',
      kelompok: true,
      kelompokEl: kotakPersetujuan,
      wadah: kotakPersetujuan ? kotakPersetujuan.parentElement : null,
      setelahEl: kotakPersetujuan
    });

    return daftarSalah;
  }

  function pasangPembersihOtomatis() {
    namaInput.addEventListener('input', function () {
      if (!cekNama(namaInput.value.trim())) {
        BFB.hapusKolomSalah(namaInput, { kunci: 'nama' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    whatsappInput.addEventListener('input', function () {
      if (!cekWhatsapp(whatsappInput.value.trim())) {
        BFB.hapusKolomSalah(whatsappInput, { kunci: 'whatsapp' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    pilihanProduk.addEventListener('change', function () {
      if (!cekProduk(pilihanProduk.value)) {
        BFB.hapusKolomSalah(pilihanProduk, { kunci: 'produk' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    jumlahInput.addEventListener('input', function () {
      if (!cekJumlah(String(jumlahInput.value || '').trim())) {
        BFB.hapusKolomSalah(jumlahInput, { kunci: 'jumlah' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    Array.prototype.forEach.call(form.querySelectorAll('input[name="metode"]'), function (radio) {
      radio.addEventListener('change', function () {
        if (!cekMetode(metodeTerpilih())) {
          BFB.hapusKolomSalah(metodeJemputInput, {
            kunci: 'metode',
            kelompok: true,
            kelompokEl: bidangMetode,
            wadah: bidangMetode
          });
          bersihkanPesanJikaTidakAdaSalah();
        }
      });
    });

    alamatInput.addEventListener('input', function () {
      if (!cekAlamat(alamatInput.value.trim())) {
        BFB.hapusKolomSalah(alamatInput, { wadah: subBidangAlamat, kunci: 'alamat' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    if (lokasiInput) {
      lokasiInput.addEventListener('input', function () {
        if (!cekLokasiUrl(lokasiInput.value.trim())) {
          BFB.hapusKolomSalah(lokasiInput, { wadah: subBidangLokasi, kunci: 'lokasiUrl' });
          bersihkanPesanJikaTidakAdaSalah();
        }
      });
    }

    catatanInput.addEventListener('input', function () {
      if (!cekCatatan(catatanInput.value.trim())) {
        BFB.hapusKolomSalah(catatanInput, { kunci: 'catatan' });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });

    persetujuanInput.addEventListener('change', function () {
      if (!cekPersetujuan(persetujuanInput.checked)) {
        BFB.hapusKolomSalah(persetujuanInput, {
          kunci: 'persetujuan',
          kelompok: true,
          kelompokEl: kotakPersetujuan,
          wadah: kotakPersetujuan ? kotakPersetujuan.parentElement : null,
          setelahEl: kotakPersetujuan
        });
        bersihkanPesanJikaTidakAdaSalah();
      }
    });
  }

  /* --- Prinsip UX 4: Panel Sukses Peak-End Rule ------------------------- */
  function tambahBarisRingkasan(label, nilaiNodeAtauTeks) {
    if (!ringkasanSukses) return;
    var baris = BFB.el('div', 'baris-sukses');
    var dt = BFB.el('dt', null, label);
    var dd = document.createElement('dd');
    if (typeof nilaiNodeAtauTeks === 'string') {
      dd.textContent = nilaiNodeAtauTeks;
    } else if (nilaiNodeAtauTeks) {
      dd.appendChild(nilaiNodeAtauTeks);
    }
    baris.appendChild(dt);
    baris.appendChild(dd);
    ringkasanSukses.appendChild(baris);
  }

  function tampilkanPanelSukses(responsData, muatanDikirim, namaProdukFallback) {
    if (!panelSukses || !ringkasanSukses) {
      tampilkanPesan('pesan-sukses', (responsData && responsData.pesan) || 'Pesanan berhasil disimpan.');
      return;
    }

    var p = (responsData && responsData.pesanan) || {};
    ringkasanSukses.innerHTML = '';

    // Hanya menampilkan data yang benar-benar ada di respons atau isian yang dikirim, tanpa mengarang.
    if (p.id !== undefined && p.id !== null && p.id !== '') {
      tambahBarisRingkasan('Nomor pesanan', '#' + p.id);
    }

    if (muatanDikirim && muatanDikirim.nama) {
      tambahBarisRingkasan('Pemesan', muatanDikirim.nama);
    }

    var namaProduk = p.produk || namaProdukFallback || '';
    if (namaProduk) {
      tambahBarisRingkasan('Produk', namaProduk);
    }

    var jml = p.jumlah !== undefined && p.jumlah !== null ? p.jumlah : (muatanDikirim && muatanDikirim.jumlah);
    if (jml !== undefined && jml !== null) {
      tambahBarisRingkasan('Jumlah', jml + ' kotak');
    }

    var metode = p.metode || (muatanDikirim && muatanDikirim.metode) || '';
    if (metode) {
      tambahBarisRingkasan('Metode penerimaan', labelMetode(metode));
    }

    var alamat = p.alamat || (metode === 'antar' && muatanDikirim ? muatanDikirim.alamat : '');
    if (metode === 'antar' && alamat) {
      tambahBarisRingkasan('Alamat tujuan', alamat);
    }

    if (typeof p.total === 'number' && Number.isFinite(p.total)) {
      tambahBarisRingkasan('Subtotal produk', BFB.rupiah(p.total));
    }

    if (typeof p.totalPembayaran === 'number' && Number.isFinite(p.totalPembayaran)) {
      tambahBarisRingkasan('Total pembayaran', BFB.rupiah(p.totalPembayaran));
    } else if (p.status_ongkir === 'menunggu') {
      tambahBarisRingkasan('Ongkos kirim', 'Menunggu konfirmasi pengelola via WhatsApp');
    }

    if (p.status) {
      var lencanaStatus = BFB.el('span', 'status status-' + p.status, p.status);
      tambahBarisRingkasan('Status pesanan', lencanaStatus);
    }

    if (subteksSukses) {
      subteksSukses.textContent =
        (responsData && responsData.pesan ? responsData.pesan + ' ' : '') +
        'Tim kami akan menghubungi Anda melalui WhatsApp untuk tindak lanjut pesanan.';
    }

    // Reset ulang animasi masuk panel & ikon centang bila panel dibuka kembali
    panelSukses.hidden = false;
    if (!BFB.kurangiGerak()) {
      panelSukses.style.animation = 'none';
      void panelSukses.offsetWidth;
      panelSukses.style.animation = '';
    }

    if (panelSukses.scrollIntoView) {
      panelSukses.scrollIntoView({
        behavior: BFB.kurangiGerak() ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }

    panelSukses.focus();
  }

  function tutupPanelSukses() {
    if (!panelSukses || panelSukses.hidden) return;
    panelSukses.hidden = true;
    if (tombolKirim && tombolKirim.focus) {
      tombolKirim.focus();
    }
  }

  if (tombolSelesaiSukses) {
    tombolSelesaiSukses.addEventListener('click', tutupPanelSukses);
  }
  if (tombolSilangSukses) {
    tombolSilangSukses.addEventListener('click', tutupPanelSukses);
  }
  if (panelSukses) {
    panelSukses.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        tutupPanelSukses();
      }
    });
  }

  function pesanWhatsApp() {
    var isi = bacaFormulir();
    var v = varianTerpilih();
    var jumlah = jumlahSah();
    var subtotal = v && jumlah ? v.harga * jumlah : 0;
    var antar = isi.metode === 'antar';

    var baris = [
      'Halo BanaFitBrow, saya ingin memesan produk.',
      '',
      'Nama: ' + (isi.nama || '-'),
      'Nomor WhatsApp: ' + (isi.whatsapp || '-'),
      'Produk: ' + (v ? v.nama + ' (' + BFB.rupiah(v.harga) + ')' : (isi.produkId || '-')),
      'Jumlah: ' + (jumlah || isi.jumlahMentah || '-'),
      'Metode penerimaan: ' + labelMetode(isi.metode)
    ];

    if (antar) {
      baris.push('Alamat pengiriman: ' + (isi.alamat || '-'));
      if (isi.lokasiUrl) baris.push('Tautan lokasi: ' + isi.lokasiUrl);
      baris.push('Subtotal produk: ' + BFB.rupiah(subtotal));
      baris.push(TEKS_ONGKIR_WA);
      baris.push('Total pembayaran: subtotal ditambah ongkos kirim yang dikonfirmasi pengelola');
    } else if (isi.metode === 'jemput') {
      baris.push('Alamat pengiriman: diambil di kantor — ' + teksAlamatKantor());
      baris.push('Subtotal produk: ' + BFB.rupiah(subtotal));
      baris.push('Ongkos kirim: ' + BFB.rupiah(0));
      baris.push('Total pembayaran: ' + BFB.rupiah(subtotal));
    }

    baris.push('Catatan: ' + (isi.catatan || '-'));

    function buka(konfigWa) {
      var kontak = (konfigWa && konfigWa.kontak && konfigWa.kontak.whatsapp) || {};
      window.open(BFB.tautanWa(kontak.nomor, baris.join('\n')), '_blank', 'noopener');
    }

    if (konfigTersimpan) {
      buka(konfigTersimpan);
      return Promise.resolve();
    }
    return BFB.konfigurasi().then(buka);
  }

  function kirim(event) {
    event.preventDefault();
    bersihkanPesan();

    var isi = bacaFormulir();
    var daftarSalah = validasiSeluruhFormulir(isi);

    if (daftarSalah.length > 0) {
      tampilkanPesan('pesan-galat', daftarSalah[0].pesan);
      if (daftarSalah[0].kontrol && daftarSalah[0].kontrol.focus) {
        daftarSalah[0].kontrol.focus();
      }
      return;
    }

    var varianSaatIni = varianTerpilih();
    var namaProdukFallback = varianSaatIni ? varianSaatIni.nama : '';

    var muatan = {
      nama: isi.nama,
      whatsapp: isi.whatsapp,
      produkId: isi.produkId,
      jumlah: parseJumlahBulat(isi.jumlahMentah),
      catatan: isi.catatan,
      persetujuan: isi.persetujuan,
      metode: isi.metode,
      alamat: isi.metode === 'antar' ? isi.alamat : '',
      lokasiUrl: isi.metode === 'antar' ? isi.lokasiUrl : ''
    };

    BFB.setTombolMemuat(tombolKirim, true, 'Mengirim pesanan...');

    fetch('/api/pesanan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(muatan)
    })
      .then(function (res) {
        return res.json().then(function (data) { return { status: res.status, data: data }; });
      })
      .then(function (hasil) {
        BFB.setTombolMemuat(tombolKirim, false);
        if (hasil.status >= 200 && hasil.status < 300 && hasil.data && hasil.data.ok) {
          form.reset();
          gambarLokasi();
          perbaruiRingkasan();
          tampilkanPanelSukses(hasil.data, muatan, namaProdukFallback);
        } else {
          tampilkanPesan('pesan-galat', (hasil.data && hasil.data.error) || 'Pesanan gagal dikirim.');
        }
      })
      .catch(function () {
        BFB.setTombolMemuat(tombolKirim, false);
        tampilkanPesan('pesan-galat', 'Tidak dapat terhubung ke server. Pastikan server berjalan lalu coba kembali.');
      });
  }

  document.addEventListener('bfb:siap', function (event) {
    var cfg = event.detail;
    if (!cfg) return;
    konfigTersimpan = cfg;
    varianTersimpan = cfg.varian || [];
    gambarLokasi();
    perbaruiRingkasan();
  });

  Array.prototype.forEach.call(form.querySelectorAll('input[name="metode"]'), function (kotak) {
    kotak.addEventListener('change', function () {
      gambarLokasi();
      perbaruiRingkasan();
    });
  });

  pilihanProduk.addEventListener('change', perbaruiRingkasan);
  jumlahInput.addEventListener('input', perbaruiRingkasan);
  pasangPembersihOtomatis();
  form.addEventListener('submit', kirim);

  if (tombolWa) {
    tombolWa.addEventListener('click', function () {
      pesanWhatsApp().catch(function () {
        tampilkanPesan('pesan-galat', 'Konfigurasi produk tidak dapat dimuat.');
      });
    });
  }
})();
