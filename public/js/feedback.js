/* Halaman Feedback — pengiriman rating dan komentar, validasi exaggeration, serta pagination 4 per halaman. */
(function () {
  'use strict';

  /**
   * Menyusun deret item pagination berupa angka halaman dan penanda '...' (ellipsis).
   * Contoh untuk totalHalaman = 20:
   * - halamanAktif 1..4   -> [1, 2, 3, 4, 5, 6, '...', 20]
   * - halamanAktif 10     -> [1, '...', 8, 9, 10, 11, 12, '...', 20]
   * - halamanAktif 17..20 -> [1, '...', 15, 16, 17, 18, 19, 20]
   */
  function susunItemHalaman(halamanAktif, totalHalaman) {
    var total = Number.parseInt(totalHalaman, 10) || 0;
    if (total <= 0) return [];
    var aktif = Math.max(1, Math.min(total, Number.parseInt(halamanAktif, 10) || 1));

    var daftar = [];
    var i;

    if (total <= 7) {
      for (i = 1; i <= total; i += 1) daftar.push(i);
      return daftar;
    }

    var kandidat = [1];
    if (aktif <= 4) {
      for (i = 2; i <= 6; i += 1) kandidat.push(i);
    } else if (aktif >= total - 3) {
      for (i = total - 5; i <= total - 1; i += 1) kandidat.push(i);
    } else {
      for (i = aktif - 2; i <= aktif + 2; i += 1) kandidat.push(i);
    }
    kandidat.push(total);

    var unik = [];
    kandidat.forEach(function (angka) {
      if (angka >= 1 && angka <= total && unik.indexOf(angka) === -1) {
        unik.push(angka);
      }
    });
    unik.sort(function (a, b) { return a - b; });

    for (i = 0; i < unik.length; i += 1) {
      if (i > 0) {
        var selisih = unik[i] - unik[i - 1];
        if (selisih === 2) {
          daftar.push(unik[i - 1] + 1);
        } else if (selisih > 2) {
          daftar.push('...');
        }
      }
      daftar.push(unik[i]);
    }

    return daftar;
  }

  if (typeof module === 'object' && module && module.exports && typeof document === 'undefined') {
    module.exports = { susunItemHalaman: susunItemHalaman };
    return;
  }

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
  var statusMuatEl = document.getElementById('statusMuatFeedback');
  var paginasiEl = document.getElementById('paginasiFeedback');

  var LABEL = ['', 'Sangat kurang', 'Kurang', 'Cukup', 'Puas', 'Sangat puas'];
  var halamanSaatIni = 1;
  var sedangMemuatDaftar = false;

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

  function setStatusMemuatHalaman(aktif, halamanTujuan) {
    sedangMemuatDaftar = aktif;
    var punyaKartuLama = Boolean(daftarEl.querySelector('.item-feedback'));

    if (aktif) {
      if (punyaKartuLama) {
        var tinggi = Math.ceil(daftarEl.getBoundingClientRect().height);
        if (tinggi > 0) daftarEl.style.minHeight = tinggi + 'px';
        daftarEl.classList.add('sedang-memuat-halaman');
        if (statusMuatEl) {
          statusMuatEl.innerHTML = '';
          statusMuatEl.appendChild(BFB.buatMemuatTitik('Memuat halaman ' + halamanTujuan + '...'));
          statusMuatEl.hidden = false;
        }
        if (paginasiEl) {
          Array.prototype.forEach.call(paginasiEl.querySelectorAll('button'), function (btn) {
            btn.disabled = true;
          });
        }
      } else {
        daftarEl.innerHTML = '';
        daftarEl.appendChild(BFB.buatMemuatTitik('Memuat data feedback...'));
      }
      return;
    }

    daftarEl.classList.remove('sedang-memuat-halaman');
    daftarEl.style.minHeight = '';
    if (statusMuatEl) {
      statusMuatEl.hidden = true;
      statusMuatEl.innerHTML = '';
    }
  }

  function gambarPaginasi(halaman, totalHalaman) {
    if (!paginasiEl) return;
    paginasiEl.innerHTML = '';

    // Bila belum ada feedback atau total feedback <= 4 (totalHalaman <= 1), sembunyikan pagination.
    if (!totalHalaman || totalHalaman <= 1) {
      paginasiEl.hidden = true;
      return;
    }

    paginasiEl.hidden = false;

    var tombolSebelum = document.createElement('button');
    tombolSebelum.type = 'button';
    tombolSebelum.className = 'tombol-arah-halaman';
    tombolSebelum.textContent = 'Sebelumnya';
    tombolSebelum.setAttribute('aria-label', 'Halaman feedback sebelumnya');
    tombolSebelum.disabled = halaman <= 1;
    tombolSebelum.addEventListener('click', function () {
      if (halaman > 1 && !sedangMemuatDaftar) {
        muatFeedback(halaman - 1, true);
      }
    });
    paginasiEl.appendChild(tombolSebelum);

    var itemHalaman = susunItemHalaman(halaman, totalHalaman);
    itemHalaman.forEach(function (item) {
      if (item === '...') {
        var elipsis = document.createElement('span');
        elipsis.className = 'elipsis-halaman';
        elipsis.setAttribute('aria-hidden', 'true');
        elipsis.textContent = '…';
        paginasiEl.appendChild(elipsis);
        return;
      }

      var tombolNomor = document.createElement('button');
      tombolNomor.type = 'button';
      tombolNomor.className = 'tombol-halaman' + (item === halaman ? ' aktif' : '');
      tombolNomor.setAttribute('data-halaman', String(item));
      tombolNomor.setAttribute('aria-label', 'Halaman ' + item);
      if (item === halaman) {
        tombolNomor.setAttribute('aria-current', 'page');
      }

      var spanNomor = document.createElement('span');
      spanNomor.className = 'nomor-halaman';
      spanNomor.textContent = String(item);
      tombolNomor.appendChild(spanNomor);

      tombolNomor.addEventListener('click', function () {
        if (item !== halaman && !sedangMemuatDaftar) {
          muatFeedback(item, true);
        }
      });

      paginasiEl.appendChild(tombolNomor);
    });

    var tombolBerikut = document.createElement('button');
    tombolBerikut.type = 'button';
    tombolBerikut.className = 'tombol-arah-halaman';
    tombolBerikut.textContent = 'Berikutnya';
    tombolBerikut.setAttribute('aria-label', 'Halaman feedback berikutnya');
    tombolBerikut.disabled = halaman >= totalHalaman;
    tombolBerikut.addEventListener('click', function () {
      if (halaman < totalHalaman && !sedangMemuatDaftar) {
        muatFeedback(halaman + 1, true);
      }
    });
    paginasiEl.appendChild(tombolBerikut);
  }

  function muatFeedback(halamanDiminta, dariKlikPaginasi) {
    var target = Number.parseInt(halamanDiminta, 10);
    if (!Number.isInteger(target) || target < 1) target = 1;

    setStatusMemuatHalaman(true, target);

    return fetch('/api/feedback?page=' + encodeURIComponent(String(target)))
      .then(function (res) {
        if (!res.ok) throw new Error('Gagal memuat feedback');
        return res.json();
      })
      .then(function (data) {
        setStatusMemuatHalaman(false, target);

        var jumlahTotal = Number(data.jumlah) || 0;
        var totalHalaman = Number(data.totalHalaman) || (jumlahTotal > 0 ? Math.ceil(jumlahTotal / 4) : 0);
        halamanSaatIni = Number(data.halaman) || 1;

        rataRataEl.textContent = jumlahTotal ? data.rataRata + ' / 5' : '—';
        jumlahEl.textContent = jumlahTotal;
        daftarEl.innerHTML = '';

        if (!data.daftar || !data.daftar.length) {
          daftarEl.innerHTML = '<p class="tidak-ada">Belum ada feedback yang masuk.</p>';
          gambarPaginasi(1, 0);
          return;
        }

        data.daftar.slice(0, 4).forEach(function (item) {
          var kartu = document.createElement('div');
          kartu.className = 'kartu item-feedback';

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

        gambarPaginasi(halamanSaatIni, totalHalaman);

        if (dariKlikPaginasi && paginasiEl && !paginasiEl.hidden) {
          var tombolAktifBaru = paginasiEl.querySelector('button[data-halaman="' + halamanSaatIni + '"]');
          if (tombolAktifBaru && tombolAktifBaru.focus) {
            tombolAktifBaru.focus();
          }
        }
      })
      .catch(function () {
        setStatusMemuatHalaman(false, target);
        daftarEl.innerHTML = '<p class="tidak-ada">Data feedback tidak dapat dimuat.</p>';
        gambarPaginasi(1, 0);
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
          return muatFeedback(1, false);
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

  muatFeedback(1, false);
})();
