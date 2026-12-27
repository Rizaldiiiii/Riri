/* =========================================================================
   BanaFitBrow — skrip bersama seluruh halaman
   - Navigasi mobile-first + Squash and Stretch tiap pindah nav
   - Rubber banding halus saat mencapai batas atas/bawah scroll vertikal
   - Tilt halus hero beranda pada perangkat dengan hover presisi
   - Komponen loading bouncing dots & utilitas validasi exaggeration
   - Memuat konfigurasi produk dari /api/produk
   ========================================================================= */
(function () {
  'use strict';

  var cacheKonfigurasi = null;
  var permintaan = null;
  var timerNavigasi = null;

  function kurangiGerak() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function ambilNilai(objek, jalur) {
    return String(jalur)
      .split('.')
      .reduce(function (hasil, kunci) {
        return hasil === undefined || hasil === null ? undefined : hasil[kunci];
      }, objek);
  }

  function rupiah(nilai) {
    return 'Rp' + Number(nilai || 0).toLocaleString('id-ID');
  }

  function nomorBersih(nomor) {
    return String(nomor || '').replace(/\D/g, '');
  }

  function tautanWa(nomor, pesan) {
    var url = 'https://wa.me/' + nomorBersih(nomor);
    if (pesan) url += '?text=' + encodeURIComponent(pesan);
    return url;
  }

  function el(tag, kelas, teks) {
    var node = document.createElement(tag);
    if (kelas) node.className = kelas;
    if (teks !== undefined && teks !== null) node.textContent = teks;
    return node;
  }

  function lencanaContoh() {
    var span = el('span', 'lencana', 'CONTOH');
    span.title = 'Data contoh';
    return span;
  }

  function tanggalManis(iso) {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (err) {
      return iso;
    }
  }

  /* --- Komponen Loading Bouncing Dots ----------------------------------- */
  function buatTitikMemantul() {
    var grup = el('span', 'titik-memantul');
    grup.setAttribute('aria-hidden', 'true');
    grup.appendChild(document.createElement('span'));
    grup.appendChild(document.createElement('span'));
    grup.appendChild(document.createElement('span'));
    return grup;
  }

  function buatMemuatTitik(teks) {
    var bungkus = el('span', 'memuat-bungkus');
    bungkus.setAttribute('role', 'status');
    bungkus.setAttribute('aria-live', 'polite');
    bungkus.appendChild(buatTitikMemantul());
    bungkus.appendChild(el('span', null, teks || 'Memuat data...'));
    return bungkus;
  }

  function setTombolMemuat(tombol, aktif, teksMemuat) {
    if (!tombol) return;
    if (aktif) {
      if (!tombol._sedangMemuat) {
        var lebar = Math.ceil(tombol.getBoundingClientRect().width);
        if (lebar > 0) tombol.style.minWidth = lebar + 'px';
        tombol._teksAsli = tombol.textContent;
        tombol._ariaLabelAsli = tombol.getAttribute('aria-label');
        tombol._sedangMemuat = true;
      }
      var label = teksMemuat || 'Memproses...';
      tombol.disabled = true;
      tombol.classList.add('sedang-memuat');
      tombol.setAttribute('aria-busy', 'true');
      tombol.setAttribute('aria-label', label);
      tombol.innerHTML = '';
      tombol.appendChild(buatTitikMemantul());
      tombol.appendChild(el('span', null, label));
      return;
    }

    tombol.disabled = false;
    tombol.classList.remove('sedang-memuat');
    tombol.removeAttribute('aria-busy');
    if (tombol._sedangMemuat) {
      tombol.textContent = tombol._teksAsli || '';
      if (tombol._ariaLabelAsli) {
        tombol.setAttribute('aria-label', tombol._ariaLabelAsli);
      } else {
        tombol.removeAttribute('aria-label');
      }
      tombol.style.minWidth = '';
      tombol._sedangMemuat = false;
    }
  }

  /* --- Utilitas Exaggeration (Validasi Form & BVA) ---------------------- */
  function picuGetar(target) {
    if (!target || kurangiGerak()) return;
    target.classList.remove('getar-salah');
    void target.offsetWidth;
    target.classList.add('getar-salah');
  }

  function cariWadahBidang(kontrol, opsi) {
    if (opsi && opsi.wadah) return opsi.wadah;
    if (!kontrol || !kontrol.closest) return kontrol ? kontrol.parentElement : null;
    return kontrol.closest('.sub-bidang') || kontrol.closest('.bidang') || kontrol.parentElement;
  }

  function tandaiKolomSalah(kontrol, pesan, opsi) {
    if (!kontrol) return;
    var pengaturan = opsi || {};
    var wadah = cariWadahBidang(kontrol, pengaturan);
    var targetGaya = pengaturan.kelompok ? (pengaturan.kelompokEl || wadah) : kontrol;
    var kunci = pengaturan.kunci || kontrol.id || kontrol.name || 'bidang';
    var idGalat = 'galat-' + kunci;

    kontrol.setAttribute('aria-invalid', 'true');
    if (pengaturan.kelompok && targetGaya) {
      targetGaya.setAttribute('aria-invalid', 'true');
      targetGaya.classList.add('kelompok-galat');
    } else {
      kontrol.classList.add('kolom-galat');
    }

    if (wadah && pesan) {
      var kotakGalat = document.getElementById(idGalat);
      if (!kotakGalat) {
        kotakGalat = el('span', 'pesan-kolom-galat');
        kotakGalat.id = idGalat;
        kotakGalat.setAttribute('role', 'alert');
        if (pengaturan.setelahEl && pengaturan.setelahEl.parentNode) {
          pengaturan.setelahEl.parentNode.insertBefore(kotakGalat, pengaturan.setelahEl.nextSibling);
        } else {
          wadah.appendChild(kotakGalat);
        }
      }
      kotakGalat.textContent = pesan;
      kotakGalat.hidden = false;
      kontrol.setAttribute('aria-describedby', idGalat);
    }

    picuGetar(targetGaya || kontrol);
  }

  function hapusKolomSalah(kontrol, opsi) {
    if (!kontrol) return;
    var pengaturan = opsi || {};
    var wadah = cariWadahBidang(kontrol, pengaturan);
    var targetGaya = pengaturan.kelompok ? (pengaturan.kelompokEl || wadah) : kontrol;
    var kunci = pengaturan.kunci || kontrol.id || kontrol.name || 'bidang';
    var idGalat = 'galat-' + kunci;

    kontrol.removeAttribute('aria-invalid');
    kontrol.classList.remove('kolom-galat', 'getar-salah');

    if (targetGaya) {
      targetGaya.removeAttribute('aria-invalid');
      targetGaya.classList.remove('kelompok-galat', 'getar-salah');
    }

    var kotakGalat = document.getElementById(idGalat);
    if (kotakGalat) {
      kotakGalat.hidden = true;
      kotakGalat.textContent = '';
    }
    if (kontrol.getAttribute('aria-describedby') === idGalat) {
      kontrol.removeAttribute('aria-describedby');
    }
  }

  /* --- Perender data ---------------------------------------------------- */
  var RENDER = {
    daftar: function (node, cfg, jalur) {
      var nilai = ambilNilai(cfg, jalur) || [];
      node.innerHTML = '';
      nilai.forEach(function (isi) {
        var item = document.createElement('li');
        if (typeof isi === 'string') {
          item.textContent = isi;
        } else {
          item.textContent = isi.nama || '';
          if (isi.peran) {
            var bantuan = el('span', 'bantuan', isi.peran);
            item.appendChild(bantuan);
          }
        }
        node.appendChild(item);
      });
    },
    daftarBerterakan: function (node, cfg, jalur) {
      var nilai = ambilNilai(cfg, jalur) || [];
      node.innerHTML = '';
      nilai.forEach(function (isi) { node.appendChild(el('li', null, isi)); });
    },
    varian: function (node, cfg) {
      node.innerHTML = '';
      (cfg.varian || []).forEach(function (v) {
        var kartu = el('div', 'varian');
        var judul = el('div', 'nama', v.nama);
        kartu.appendChild(judul);
        kartu.appendChild(el('div', 'berat', 'Berat kemasan: ' + v.berat));
        var harga = el('div', 'harga', rupiah(v.harga));
        kartu.appendChild(harga);
        kartu.appendChild(el('p', 'keterangan', v.keterangan));
        node.appendChild(kartu);
      });
    },
    gizi: function (node, cfg) {
      var gizi = cfg.gizi || {};
      node.innerHTML = '';
      var tabel = el('table', 'data');
      var thead = document.createElement('thead');
      var barisJudul = document.createElement('tr');
      ['Nilai gizi', 'Per sajian', '% AKG'].forEach(function (teks) {
        barisJudul.appendChild(el('th', null, teks));
      });
      thead.appendChild(barisJudul);
      tabel.appendChild(thead);

      var tbody = document.createElement('tbody');
      (gizi.tabel || []).forEach(function (baris) {
        var tr = document.createElement('tr');
        if (baris.sorotan) tr.className = 'sorotan';
        tr.appendChild(el('td', null, baris.nama));
        tr.appendChild(el('td', null, baris.jumlah));
        tr.appendChild(el('td', null, baris.persen || '-'));
        tbody.appendChild(tr);
      });
      tabel.appendChild(tbody);
      node.appendChild(tabel);
    },
    media: function (node, cfg) {
      node.innerHTML = '';
      (cfg.mediaSosial || []).forEach(function (media) {
        var a = document.createElement('a');
        a.className = 'tautan-media';
        a.href = media.tautan || '#';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        var isi = el('span', null, '');
        isi.appendChild(el('span', 'nama', media.nama));
        isi.appendChild(el('span', 'keterangan', media.keterangan || ''));
        isi.querySelector('.keterangan').style.display = 'block';
        a.appendChild(isi);
        a.appendChild(el('span', 'panah', '→'));
        node.appendChild(a);
      });
    },
    kontakWa: function (node, cfg) {
      var kontak = (cfg.kontak && cfg.kontak.whatsapp) || {};
      node.href = tautanWa(kontak.nomor, kontak.pesanAwal);
    },
    produkPilihan: function (node, cfg) {
      node.innerHTML = '';
      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '— Pilih produk —';
      node.appendChild(placeholder);
      (cfg.varian || []).forEach(function (v) {
        var opsi = document.createElement('option');
        opsi.value = v.id;
        opsi.textContent = v.nama + ' — ' + rupiah(v.harga);
        node.appendChild(opsi);
      });
    },
    ringkasanGizi: function (node, cfg) {
      var protein = (cfg.gizi && cfg.gizi.tabel || []).find(function (b) { return b.sorotan; });
      node.innerHTML = '';
      if (!protein) return;
      var angka = el('div', 'angka', protein.jumlah);
      node.appendChild(angka);
      node.appendChild(el('div', 'keterangan', 'Protein per sajian'));
    },
    catatanContoh: function (node, cfg) {
      node.textContent = (cfg.proyek && cfg.proyek.catatanContoh) || '';
    }
  };

  function tampilkanMemuatAwal() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-render]'), function (node) {
      var jenis = node.getAttribute('data-render');
      if (jenis === 'produkPilihan') {
        if (!node.children.length) {
          var opsi = document.createElement('option');
          opsi.value = '';
          opsi.textContent = 'Memuat produk...';
          node.appendChild(opsi);
        }
        return;
      }
      if (jenis === 'daftar' || jenis === 'daftarBerterakan') {
        if (!node.children.length) {
          var li = document.createElement('li');
          li.setAttribute('data-memuat-awal', '1');
          li.appendChild(buatMemuatTitik('Memuat data...'));
          node.appendChild(li);
        }
        return;
      }
      if (jenis === 'varian' || jenis === 'gizi' || jenis === 'media' || jenis === 'ringkasanGizi') {
        if (!node.children.length) {
          var indikator = buatMemuatTitik('Memuat data...');
          indikator.setAttribute('data-memuat-awal', '1');
          node.appendChild(indikator);
        }
      }
    });

    var daftarBahan = document.getElementById('daftarBahan');
    if (daftarBahan && !daftarBahan.children.length) {
      var tr = document.createElement('tr');
      tr.setAttribute('data-memuat-awal', '1');
      var td = document.createElement('td');
      td.colSpan = 2;
      td.appendChild(buatMemuatTitik('Memuat daftar bahan...'));
      tr.appendChild(td);
      daftarBahan.appendChild(tr);
    }
  }

  function bersihkanMemuatAwal() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-memuat-awal]'), function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    Array.prototype.forEach.call(document.querySelectorAll('select[data-render="produkPilihan"]'), function (sel) {
      if (sel.options.length === 1 && sel.options[0].textContent === 'Memuat produk...') {
        sel.options[0].textContent = '— Pilih produk —';
      }
    });
  }

  function terapkanKonfigurasi(cfg) {
    var berkasKunci = document.querySelectorAll('[data-kunci]');
    Array.prototype.forEach.call(berkasKunci, function (node) {
      var nilai = ambilNilai(cfg, node.getAttribute('data-kunci'));
      if (nilai !== undefined && nilai !== null) node.textContent = nilai;
    });

    var berkasRender = document.querySelectorAll('[data-render]');
    Array.prototype.forEach.call(berkasRender, function (node) {
      var nama = node.getAttribute('data-render');
      var jalur = node.getAttribute('data-sumber');
      var fungsi = RENDER[nama];
      if (typeof fungsi === 'function') fungsi(node, cfg, jalur);
    });
  }

  function tampilkanGalat(pesan) {
    var kotak = document.querySelector('[data-galat]');
    if (kotak) {
      kotak.textContent = pesan;
      kotak.classList.add('terlihat');
    }
  }

  function konfigurasi() {
    if (cacheKonfigurasi) return Promise.resolve(cacheKonfigurasi);
    if (!permintaan) {
      permintaan = fetch('/api/produk')
        .then(function (res) {
          if (!res.ok) throw new Error('Permintaan gagal (' + res.status + ')');
          return res.json();
        })
        .then(function (data) {
          cacheKonfigurasi = data;
          return data;
        });
    }
    return permintaan;
  }

  function siapkanHalaman() {
    if (!cacheKonfigurasi) tampilkanMemuatAwal();
    return konfigurasi()
      .then(function (cfg) {
        bersihkanMemuatAwal();
        terapkanKonfigurasi(cfg);
        document.dispatchEvent(new CustomEvent('bfb:siap', { detail: cfg }));
        return cfg;
      })
      .catch(function (err) {
        console.error(err);
        bersihkanMemuatAwal();
        tampilkanGalat('Data produk tidak dapat dimuat. Pastikan server berjalan, lalu muat ulang halaman.');
        document.dispatchEvent(new CustomEvent('bfb:siap', { detail: null }));
      });
  }

  /* --- Revisi 3: Navigasi & Squash and Stretch -------------------------- */
  function adalahKlikKhusus(event, a) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return true;
    if (typeof event.button === 'number' && event.button !== 0) return true;
    if (a) {
      if (a.target && a.target !== '_self') return true;
      if (a.hasAttribute('download')) return true;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return true;
      if (a.origin !== window.location.origin) return true;
    }
    return false;
  }

  function pantulkanNav(elemen) {
    if (!elemen || kurangiGerak()) return;
    elemen.classList.remove('nav-memantul');
    void elemen.offsetWidth;
    elemen.classList.add('nav-memantul');
    elemen._waktuPantul = Date.now();
  }

  function aturNavigasi() {
    var tombol = document.getElementById('tombolMenu');
    var nav = document.getElementById('navigasi');

    if (tombol) {
      tombol.addEventListener('animationend', function () {
        tombol.classList.remove('nav-memantul');
      });
      tombol.addEventListener('pointerdown', function (event) {
        if (adalahKlikKhusus(event, null)) return;
        pantulkanNav(tombol);
      });
    }

    if (tombol && nav) {
      tombol.addEventListener('click', function (event) {
        if (!tombol._waktuPantul || Date.now() - tombol._waktuPantul > 340) {
          pantulkanNav(tombol);
        }
        var terbuka = nav.classList.toggle('terbuka');
        tombol.setAttribute('aria-expanded', terbuka ? 'true' : 'false');
      });
    }

    var jalur = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    Array.prototype.forEach.call(document.querySelectorAll('#navigasi a'), function (a) {
      var hrefMentah = a.getAttribute('href') || '/';
      var tujuan = hrefMentah.replace(/\.html$/, '').replace(/\/$/, '') || '/';
      var cocok = !a.classList.contains('nav-keluar-admin') &&
        (tujuan === jalur || (tujuan !== '/' && jalur.indexOf(tujuan) === 0));

      if (cocok) {
        a.classList.add('aktif');
        a.setAttribute('aria-current', 'page');
      }

      a.addEventListener('animationend', function () {
        a.classList.remove('nav-memantul');
      });

      a.addEventListener('pointerdown', function (event) {
        if (kurangiGerak() || adalahKlikKhusus(event, a)) return;
        pantulkanNav(a);
      });

      a.addEventListener('click', function (event) {
        if (kurangiGerak() || event.defaultPrevented || adalahKlikKhusus(event, a)) {
          return;
        }

        if (!a._waktuPantul || Date.now() - a._waktuPantul > 350) {
          pantulkanNav(a);
        }

        var jalurTujuan = a.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
        if (jalurTujuan === jalur && a.search === window.location.search && !a.hash) {
          event.preventDefault();
          if (nav && nav.classList.contains('terbuka') && tombol) {
            setTimeout(function () {
              nav.classList.remove('terbuka');
              tombol.setAttribute('aria-expanded', 'false');
            }, 130);
          }
          return;
        }

        // Tunda navigasi 130ms (<= 140ms) agar fase menyusut & mulai meregang terlihat jelas.
        event.preventDefault();
        if (timerNavigasi) clearTimeout(timerNavigasi);
        var urlTujuan = a.href;
        timerNavigasi = setTimeout(function () {
          timerNavigasi = null;
          window.location.assign(urlTujuan);
        }, 130);
      });
    });
  }

  /* --- Prinsip UX 3: Rubber Banding pada Limit Scroll Vertikal ---------- */
  function aturRubberBanding() {
    var utama = document.querySelector('main.utama');
    if (!utama) return;

    var MAKS_PX = 18;
    var SKALA_TAHANAN = 170;
    var tarikan = 0;
    var arahAktif = 0;
    var timerLepas = null;
    var timerBersih = null;
    var sentuhAktif = false;
    var sentuhAwalY = 0;

    function sedangAbaikan(target) {
      if (kurangiGerak()) return true;
      if (document.body.classList.contains('sambutan-terbuka')) return true;
      var nav = document.getElementById('navigasi');
      if (nav && nav.classList.contains('terbuka') && target && nav.contains && nav.contains(target)) {
        return true;
      }
      if (target && target.closest && target.closest('textarea, select, .bungkus-tabel, [contenteditable="true"]')) {
        return true;
      }
      return false;
    }

    function batasScroll() {
      var y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      var tinggiDok = Math.max(
        document.documentElement ? document.documentElement.scrollHeight : 0,
        document.body ? document.body.scrollHeight : 0
      );
      var maks = Math.max(0, tinggiDok - window.innerHeight);
      return {
        diAtas: y <= 0.5,
        diBawah: y >= maks - 1
      };
    }

    function hitungRedaman(mentah) {
      var tanda = mentah < 0 ? -1 : 1;
      var nilai = MAKS_PX * (1 - Math.exp(-Math.abs(mentah) / SKALA_TAHANAN));
      return Math.round(tanda * Math.min(MAKS_PX, nilai) * 100) / 100;
    }

    function terapkanGeser(px, halusSingkat) {
      if (timerBersih) {
        clearTimeout(timerBersih);
        timerBersih = null;
      }
      utama.style.transition = halusSingkat ? 'transform 75ms ease-out' : 'none';
      utama.style.transform = 'translate3d(0, ' + px + 'px, 0)';
    }

    function pantulBalik() {
      if (timerLepas) {
        clearTimeout(timerLepas);
        timerLepas = null;
      }
      if (tarikan === 0 && !utama.style.transform) return;
      tarikan = 0;
      arahAktif = 0;
      utama.style.transition = 'transform 250ms ease-out';
      utama.style.transform = 'translate3d(0, 0, 0)';
      if (timerBersih) clearTimeout(timerBersih);
      timerBersih = setTimeout(function () {
        utama.style.transform = '';
        utama.style.transition = '';
        timerBersih = null;
      }, 270);
    }

    window.addEventListener('wheel', function (event) {
      if (sedangAbaikan(event.target)) return;
      var dy = event.deltaY;
      if (!dy) return;
      var batas = batasScroll();

      if (batas.diAtas && dy < 0) {
        if (arahAktif < 0) tarikan = 0;
        arahAktif = 1;
        tarikan = Math.min(900, tarikan + Math.abs(dy));
        terapkanGeser(hitungRedaman(tarikan), true);
      } else if (batas.diBawah && dy > 0) {
        if (arahAktif > 0) tarikan = 0;
        arahAktif = -1;
        tarikan = Math.max(-900, tarikan - Math.abs(dy));
        terapkanGeser(hitungRedaman(tarikan), true);
      } else {
        if (tarikan !== 0) pantulBalik();
        return;
      }

      if (timerLepas) clearTimeout(timerLepas);
      timerLepas = setTimeout(pantulBalik, 120);
    }, { passive: true });

    window.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1 || sedangAbaikan(event.target)) {
        sentuhAktif = false;
        return;
      }
      sentuhAktif = true;
      sentuhAwalY = event.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', function (event) {
      if (!sentuhAktif || event.touches.length !== 1 || kurangiGerak()) return;
      var kiniY = event.touches[0].clientY;
      var selisih = kiniY - sentuhAwalY;
      var batas = batasScroll();

      if (batas.diAtas && selisih > 4) {
        tarikan = selisih - 4;
        arahAktif = 1;
        terapkanGeser(hitungRedaman(tarikan), false);
      } else if (batas.diBawah && selisih < -4) {
        tarikan = selisih + 4;
        arahAktif = -1;
        terapkanGeser(hitungRedaman(tarikan), false);
      } else {
        sentuhAwalY = kiniY;
        if (tarikan !== 0) pantulBalik();
      }
    }, { passive: true });

    window.addEventListener('touchend', function () {
      sentuhAktif = false;
      pantulBalik();
    }, { passive: true });

    window.addEventListener('touchcancel', function () {
      sentuhAktif = false;
      pantulBalik();
    }, { passive: true });
  }

  /* --- Revisi 2: Hero Liquid Glass, Parallax 4-Lapisan & Depth of Field - */
  function aturHeroInteraktif() {
    var hero = document.querySelector('section.hero');
    if (!hero) return;
    var latar = document.getElementById('heroLatar') || hero.querySelector('.hero-latar');
    var panggungGambar = document.getElementById('heroGambar') || hero.querySelector('.hero-gambar');
    var kacaGambar = document.getElementById('heroGambarKaca') || hero.querySelector('.hero-gambar-kaca');
    var fotoProduk = document.getElementById('heroFotoProduk') || (panggungGambar && panggungGambar.querySelector('img'));
    var daftarLencana = hero.querySelectorAll('.hero-lencana-melayang');
    if (!panggungGambar) return;

    var rafId = null;

    function bolehTilt() {
      if (kurangiGerak()) return false;
      if (window.innerWidth < 860) return false;
      return Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    }

    function resetTilt() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      hero.classList.remove('hero-hover-aktif');
      if (latar) latar.style.transform = '';
      panggungGambar.style.transform = '';
      if (kacaGambar) kacaGambar.style.boxShadow = '';
      if (fotoProduk) fotoProduk.style.transform = '';
      Array.prototype.forEach.call(daftarLencana, function (lencana) {
        lencana.style.transform = '';
      });
    }

    hero.addEventListener('pointermove', function (event) {
      if (!bolehTilt()) return;
      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var px = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      var py = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
      var nx = px / rect.width - 0.5;
      var ny = py / rect.height - 0.5;

      // Tilt maksimal: rotateY ±6deg, rotateX ±5deg; panel naik translateY(-7px)
      var rotY = Math.max(-6, Math.min(6, nx * 12));
      var rotX = Math.max(-5, Math.min(5, -ny * 10));

      // Parallax antarlapisan: latar berlawanan (±9px/±7px), foto sedang (±6px/±5px, Z=42px), badge terkuat (±11px/±9px, Z=64px)
      var latarX = (-nx * 18).toFixed(2);
      var latarY = (-ny * 14).toFixed(2);
      var fotoX = (nx * 12).toFixed(2);
      var fotoY = (ny * 10).toFixed(2);
      var lencanaX = (nx * 22).toFixed(2);
      var lencanaY = (ny * 18).toFixed(2);
      var bayangX = (-nx * 14).toFixed(1);
      var bayangY = (20 - ny * 8).toFixed(1);

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function () {
        hero.classList.add('hero-hover-aktif');
        hero.style.setProperty('--kilau-x', Math.round(px) + 'px');
        hero.style.setProperty('--kilau-y', Math.round(py) + 'px');

        if (latar) {
          latar.style.transform = 'translate3d(' + latarX + 'px, ' + latarY + 'px, 0) scale(1.04)';
        }

        panggungGambar.style.transform =
          'translate3d(0, -7px, 0) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg)';

        if (kacaGambar) {
          kacaGambar.style.boxShadow =
            bayangX + 'px ' + bayangY + 'px 38px rgba(74, 44, 29, 0.18), inset 0 1.5px 0 rgba(255, 255, 255, 0.98)';
        }

        if (fotoProduk) {
          fotoProduk.style.transform =
            'translate3d(' + fotoX + 'px, ' + fotoY + 'px, 42px) scale(1.04)';
        }

        Array.prototype.forEach.call(daftarLencana, function (lencana) {
          lencana.style.transform =
            'translate3d(' + lencanaX + 'px, ' + lencanaY + 'px, 64px)';
        });

        rafId = null;
      });
    });

    hero.addEventListener('pointerleave', resetTilt);
    window.addEventListener('resize', function () {
      if (!bolehTilt() && hero.classList.contains('hero-hover-aktif')) resetTilt();
    });
  }

  function aturTahun() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tahun]'), function (node) {
      node.textContent = String(new Date().getFullYear());
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    aturNavigasi();
    aturTahun();
    aturRubberBanding();
    aturHeroInteraktif();
    siapkanHalaman();
  });

  window.BFB = {
    konfigurasi: konfigurasi,
    siapkanHalaman: siapkanHalaman,
    rupiah: rupiah,
    tautanWa: tautanWa,
    nomorBersih: nomorBersih,
    tanggalManis: tanggalManis,
    el: el,
    lencanaContoh: lencanaContoh,
    tampilkanGalat: tampilkanGalat,
    kurangiGerak: kurangiGerak,
    buatMemuatTitik: buatMemuatTitik,
    setTombolMemuat: setTombolMemuat,
    tandaiKolomSalah: tandaiKolomSalah,
    hapusKolomSalah: hapusKolomSalah,
    picuGetar: picuGetar
  };
})();
