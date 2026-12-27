/* Halaman Feedback — pengiriman rating dan komentar dengan loading bouncing dots & validasi exaggeration. */
(function () {
  'use strict';

  var form = document.getElementById('formulirFeedback');
  var kotakPesan = document.getElementById('pesanFeedback');
  var tombolKirim = document.getElementById('tombolKirimFeedback');
  var nilaiRating = document.getElementById('nilaiRating');
  var pilihanRating = form.querySelector('.pilihan-rating');
  var rating5Input = document.getElementById('rating5');
  var namaInput = document.getElementById('namaFeedback');
  var komentarInput = document.getElementById('komentar');
  var rataRataEl = document.getElementById('rataRata');
  var jumlahEl = document.getElementById('jumlahFeedback');
  var daftarEl = document.getElementById('daftarFeedback');

  var LABEL = ['', 'Sangat kurang', 'Kurang', 'Cukup', 'Puas', 'Sangat puas'];

  function tampilkanPesan(jenis, teks) {
    kotakPesan.className = 'pesan terlihat ' + jenis;
    kotakPesan.textContent = teks;
  }

  function bersihkanPesanJikaAman() {
    if (!form.querySelector('[aria-invalid="true"]') && kotakPesan.classList.contains('pesan-galat')) {
      kotakPesan.className = 'pesan';
      kotakPesan.textContent = '';
    }
  }

  function bintang(jumlah) {
    return '★'.repeat(jumlah) + '☆'.repeat(5 - jumlah);
  }

  function muatFeedback() {
    daftarEl.innerHTML = '';
    daftarEl.appendChild(BFB.buatMemuatTitik('Memuat data feedback...'));

    return fetch('/api/feedback')
      .then(function (res) {
        if (!res.ok) throw new Error('Gagal memuat feedback');
        return res.json();
      })
      .then(function (data) {
        rataRataEl.textContent = data.jumlah ? data.rataRata + ' / 5' : '—';
        jumlahEl.textContent = data.jumlah;
        daftarEl.innerHTML = '';

        if (!data.daftar || !data.daftar.length) {
          daftarEl.innerHTML = '<p class="tidak-ada">Belum ada feedback yang masuk.</p>';
          return;
        }

        data.daftar.forEach(function (item) {
          var kartu = document.createElement('div');
          kartu.className = 'kartu';

          var judul = document.createElement('div');
          judul.style.display = 'flex';
          judul.style.justifyContent = 'space-between';
          judul.style.gap = '8px';

          var nama = document.createElement('strong');
          nama.textContent = item.nama || 'Anonim';
          nama.style.color = 'var(--cokelat)';

          var rating = document.createElement('span');
          rating.textContent = bintang(item.rating);
          rating.style.color = 'var(--kuning)';
          rating.setAttribute('aria-label', 'Rating ' + item.rating + ' dari 5');

          judul.appendChild(nama);
          judul.appendChild(rating);

          var komentar = document.createElement('p');
          komentar.textContent = item.komentar;
          komentar.style.margin = '8px 0 4px';

          var waktu = document.createElement('span');
          waktu.className = 'teks-redup';
          waktu.textContent = BFB.tanggalManis(item.waktu);

          kartu.appendChild(judul);
          kartu.appendChild(komentar);
          kartu.appendChild(waktu);
          daftarEl.appendChild(kartu);
        });
      })
      .catch(function () {
        daftarEl.innerHTML = '<p class="tidak-ada">Data feedback tidak dapat dimuat.</p>';
      });
  }

  function cekRating() {
    var terpilih = form.querySelector('input[name="rating"]:checked');
    if (!terpilih) return 'Rating 1 sampai 5 wajib dipilih.';
    var angka = Number.parseInt(terpilih.value, 10);
    if (!Number.isInteger(angka) || angka < 1 || angka > 5) return 'Rating harus berupa angka 1 sampai 5.';
    return null;
  }

  function cekNama(nilai) {
    if (nilai.length > 60) return 'Nama maksimal 60 karakter.';
    return null;
  }

  function cekKomentar(nilai) {
    if (!nilai || nilai.length < 3) return 'Komentar wajib diisi minimal 3 karakter.';
    if (nilai.length > 500) return 'Komentar maksimal 500 karakter.';
    return null;
  }

  Array.prototype.forEach.call(form.querySelectorAll('input[name="rating"]'), function (radio) {
    radio.addEventListener('change', function () {
      nilaiRating.textContent = radio.value + ' dari 5 — ' + LABEL[Number(radio.value)];
      BFB.hapusKolomSalah(rating5Input, {
        kunci: 'ratingFeedback',
        kelompok: true,
        kelompokEl: pilihanRating
      });
      bersihkanPesanJikaAman();
    });
  });

  namaInput.addEventListener('input', function () {
    if (!cekNama(namaInput.value.trim())) {
      BFB.hapusKolomSalah(namaInput, { kunci: 'namaFeedback' });
      bersihkanPesanJikaAman();
    }
  });

  komentarInput.addEventListener('input', function () {
    if (!cekKomentar(komentarInput.value.trim())) {
      BFB.hapusKolomSalah(komentarInput, { kunci: 'komentarFeedback' });
      bersihkanPesanJikaAman();
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    kotakPesan.className = 'pesan';
    kotakPesan.textContent = '';

    var daftarSalah = [];
    var galatRating = cekRating();
    if (galatRating) {
      BFB.tandaiKolomSalah(rating5Input, galatRating, {
        kunci: 'ratingFeedback',
        kelompok: true,
        kelompokEl: pilihanRating
      });
      daftarSalah.push({ kontrol: rating5Input, pesan: galatRating });
    } else {
      BFB.hapusKolomSalah(rating5Input, {
        kunci: 'ratingFeedback',
        kelompok: true,
        kelompokEl: pilihanRating
      });
    }

    var namaBersih = namaInput.value.trim();
    var galatNama = cekNama(namaBersih);
    if (galatNama) {
      BFB.tandaiKolomSalah(namaInput, galatNama, { kunci: 'namaFeedback' });
      daftarSalah.push({ kontrol: namaInput, pesan: galatNama });
    } else {
      BFB.hapusKolomSalah(namaInput, { kunci: 'namaFeedback' });
    }

    var komentarBersih = komentarInput.value.trim();
    var galatKomentar = cekKomentar(komentarBersih);
    if (galatKomentar) {
      BFB.tandaiKolomSalah(komentarInput, galatKomentar, { kunci: 'komentarFeedback' });
      daftarSalah.push({ kontrol: komentarInput, pesan: galatKomentar });
    } else {
      BFB.hapusKolomSalah(komentarInput, { kunci: 'komentarFeedback' });
    }

    if (daftarSalah.length > 0) {
      tampilkanPesan('pesan-galat', daftarSalah[0].pesan);
      if (daftarSalah[0].kontrol && daftarSalah[0].kontrol.focus) {
        daftarSalah[0].kontrol.focus();
      }
      return;
    }

    var rating = form.querySelector('input[name="rating"]:checked');
    BFB.setTombolMemuat(tombolKirim, true, 'Mengirim feedback...');

    fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: Number.parseInt(rating.value, 10),
        nama: namaBersih,
        komentar: komentarBersih
      })
    })
      .then(function (res) {
        return res.json().then(function (data) { return { status: res.status, data: data }; });
      })
      .then(function (hasil) {
        if (hasil.status >= 200 && hasil.status < 300 && hasil.data.ok) {
          tampilkanPesan('pesan-sukses', hasil.data.pesan);
          form.reset();
          nilaiRating.textContent = 'Belum ada rating dipilih';
          return muatFeedback();
        }
        tampilkanPesan('pesan-galat', hasil.data.error || 'Feedback gagal dikirim.');
      })
      .catch(function () {
        tampilkanPesan('pesan-galat', 'Tidak dapat terhubung ke server. Pastikan server berjalan lalu coba kembali.');
      })
      .finally(function () {
        BFB.setTombolMemuat(tombolKirim, false);
      });
  });

  muatFeedback();
})();
