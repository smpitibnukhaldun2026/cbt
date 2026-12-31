/*
 * ProctorCBT — sistem.js (dimuat saat menu dibuka)
 * Manajemen Pengguna (Admin) dan Pengaturan: Umum, Suara Peringatan, Akun & Sandi,
 * Status Sistem Supabase & Audit.
 * Rahasia (token Fonnte, secret sesi, service_role key) TIDAK pernah tampil — hanya status ada/tidak.
 */
(function () {
  'use strict';
  const P = window.PCBT, App = window.App, K = window.AdminKit, Admin = window.Admin;
  const esc = P.esc, ic = P.ic, el = P.el, $ = P.$, $$ = P.$$;
  const Pg = window.Page_sistem = {};
  const PER_HAL = 50;

  function tampilSandi(nama, sandi, extra) {
    const m = P.modal({ title: 'Sandi untuk ' + nama, size: 'sm', dismiss: false, body: '<p class="small muted">' + (extra || 'Catat & sampaikan secara pribadi. Sandi ini <b>hanya tampil sekali</b> dan tidak disimpan dalam bentuk asli.') + '</p>' +
      '<div class="inset row between mt-12"><span class="tok" style="font-size:18px" data-s>' + esc(sandi) + '</span><button class="btn btn-soft btn-sm" data-c>' + ic('content_copy') + '<span>Salin</span></button></div>',
      actions: [{ label: 'Sudah dicatat', cls: 'btn-forest' }] });
    $('[data-c]', m.body).onclick = function () { navigator.clipboard && navigator.clipboard.writeText(sandi).then(function () { P.toast('Sandi disalin.'); }); };
  }

  // ============================================================ PENGGUNA
  Pg.pengguna = function (ctx) {
    let users = null, role = P.LS.get('usrRole') || 'Siswa', fKls = '', q = '', hal = 1;
    ctx.page.innerHTML = '';
    const v = el('<div><div class="page-h"><div><h1>Pengguna</h1><p>Akun Admin, Guru, dan Siswa. Siswa login dengan NIS/NISN + token ujian; Guru/Admin dengan email + sandi.</p></div>' +
      '<div class="row wrap"><button class="btn btn-white" data-tpl>' + ic('description') + '<span>Template Siswa</span></button><button class="btn btn-white" data-exp>' + ic('download') + '<span>Ekspor</span></button>' +
      '<button class="btn btn-white" data-imp>' + ic('group_add') + '<span>Impor Siswa</span></button><button class="btn btn-gold" data-add>' + ic('person_add') + '<span>Tambah Pengguna</span></button></div></div>' +
      '<div class="card pad-0"><div class="row wrap between" style="padding:14px 16px;gap:10px"><div class="seg" data-roles></div><div class="row wrap grow" style="justify-content:flex-end;gap:8px">' +
        '<select class="select" data-kls style="width:150px"><option value="">Semua kelas</option></select><label class="input-ico" style="min-width:220px;flex:1;max-width:360px">' + ic('search') + '<input class="input" data-q placeholder="Cari nama, email, NIS…" style="background:var(--canvas)"></label></div></div>' +
      '<div data-tbl><div class="skel" style="height:300px;margin:0 16px 16px"></div></div></div></div>');
    ctx.page.appendChild(v);
    $('[data-add]', v).onclick = function () { form(null); };
    $('[data-imp]', v).onclick = imporSiswa;
    $('[data-tpl]', v).onclick = function () { const b = this; P.busy(b, function () { return K.exportXlsx('Template_Siswa_ProctorCBT', { Siswa: [['NIS', 'Nama', 'Kelas', 'Email', 'No_WA'], ['0012345678', 'Ahmad Fauzi', 'XII IPA 1', 'ahmad@contoh.sch.id', '081234567890']], Petunjuk: [['Kolom', 'Keterangan'], ['NIS', 'Wajib. NIS/NISN — format kolom TEKS agar angka 0 di depan tidak hilang'], ['Nama', 'Wajib'], ['Kelas', 'Disarankan (untuk penjadwalan per kelas)'], ['Email', 'Opsional'], ['No_WA', 'Opsional, contoh 08123456789 (untuk notifikasi)'], ['Upsert', 'NIS yang sudah terdaftar → datanya diperbarui, bukan diduplikasi']] }); }); };
    $('[data-exp]', v).onclick = function () { const b = this; P.busy(b, async function () { const l = rows(); if (!l.length) return P.toast('Tidak ada data.', 'warn'); await K.exportXlsx('Pengguna_' + (role || 'Semua'), { Pengguna: [['Nama', 'Peran', 'Email', 'NIS', 'Kelas', 'No_WA', 'Status WA', 'Status']].concat(l.map(function (u) { return [u.nama, u.role, u.email, u.nis, u.kelas, u.wa, u.statusWA, u.aktif ? 'Aktif' : 'Nonaktif']; })) }); }); };
    $('[data-q]', v).addEventListener('input', P.debounce(function (e) { q = e.target.value.trim(); hal = 1; render(); }, 150));
    $('[data-kls]', v).onchange = function () { fKls = this.value; hal = 1; render(); };
    Admin.onSearch = function (s) { q = s; $('[data-q]', v).value = s; hal = 1; render(); };
    P.on(v, 'click', '[data-r]', function (e, b) { role = b.dataset.r; P.LS.set('usrRole', role); hal = 1; render(); });

    function rows() {
      const ql = q.toLowerCase();
      return (users || []).filter(function (u) { return (!role || u.role === role) && (!fKls || u.kelas === fKls) && (!ql || (u.nama + ' ' + u.email + ' ' + u.nis + ' ' + u.kelas + ' ' + u.wa).toLowerCase().indexOf(ql) > -1); })
        .sort(function (a, b) { return String(a.kelas + a.nama).localeCompare(b.kelas + b.nama); });
    }
    function render() {
      if (!users) return;
      const cnt = { '': users.length, Admin: 0, Guru: 0, Siswa: 0 }; users.forEach(function (u) { cnt[u.role]++; });
      $('[data-roles]', v).innerHTML = [['Siswa', 'Siswa'], ['Guru', 'Guru'], ['Admin', 'Admin'], ['', 'Semua']].map(function (r) { return '<button class="' + (role === r[0] ? 'on' : '') + '" data-r="' + r[0] + '">' + r[1] + ' (' + cnt[r[0]] + ')</button>'; }).join('');
      const kls = Array.from(new Set(users.filter(function (u) { return u.role === 'Siswa' && u.kelas; }).map(function (u) { return u.kelas; }))).sort(), sk = $('[data-kls]', v);
      sk.classList.toggle('hidden', role !== 'Siswa' && role !== '');
      if (sk.options.length !== kls.length + 1) sk.innerHTML = '<option value="">Semua kelas</option>' + kls.map(function (k) { return '<option' + (k === fKls ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('');
      const l = rows(), box = $('[data-tbl]', v);
      if (!l.length) { box.innerHTML = K.kosong('group', users.length ? 'Tidak ada pengguna yang cocok.' : 'Belum ada pengguna.'); return; }
      const maxHal = Math.ceil(l.length / PER_HAL); if (hal > maxHal) hal = maxHal;
      const me = K.me().id;
      box.innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Peran</th><th>' + (role === 'Siswa' ? 'NIS / Kelas' : 'Email / NIS') + '</th><th>WhatsApp</th><th>Status</th><th></th></tr></thead><tbody>' +
        l.slice((hal - 1) * PER_HAL, hal * PER_HAL).map(function (u) {
          const wa = u.wa ? '<span class="mono small">' + esc(u.wa) + '</span> <span class="wa-badge ' + (u.statusWA === 'Terdaftar' ? 'ya' : u.statusWA === 'Tidak Terdaftar' ? 'tidak' : 'belum') + '">' + (u.statusWA === 'Terdaftar' ? 'WA ✓' : u.statusWA === 'Tidak Terdaftar' ? 'Bukan WA' : 'Belum dicek') + '</span>' : '<span class="muted small">-</span>';
          return '<tr' + (u.aktif ? '' : ' style="opacity:.6"') + '><td><div class="row"><span class="av sm ' + P.avColor(u.nama) + '">' + esc(P.inisial(u.nama)) + '</span><b>' + esc(u.nama) + '</b>' + (u.id === me ? ' <span class="badge b-gold">Anda</span>' : '') + '</div></td>' +
            '<td><span class="badge ' + (u.role === 'Admin' ? 'b-forest' : u.role === 'Guru' ? 'b-info' : 'b-mute') + '">' + u.role + '</span></td>' +
            '<td class="small">' + (u.role === 'Siswa' ? '<span class="mono">' + esc(u.nis) + '</span><div class="tiny muted">' + esc(u.kelas || '-') + '</div>' : esc(u.email)) + '</td><td>' + wa + '</td>' +
            '<td><label class="switch" title="' + (u.aktif ? 'Nonaktifkan' : 'Aktifkan') + '"><input type="checkbox" data-tg="' + esc(u.id) + '"' + (u.aktif ? ' checked' : '') + (u.id === me ? ' disabled' : '') + '><i></i><span class="small">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></label></td>' +
            '<td class="nowrap"><button class="btn btn-ghost btn-icon btn-sm" data-ed="' + esc(u.id) + '" title="Edit">' + ic('edit') + '</button>' + (u.role !== 'Siswa' ? '<button class="btn btn-ghost btn-icon btn-sm" data-rs="' + esc(u.id) + '" title="Reset sandi">' + ic('key') + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      const pg = el('<div class="pager small muted" style="padding:12px 16px"><span>' + l.length + ' pengguna</span><div class="row"><button class="btn btn-soft btn-sm btn-icon" data-p="-1"' + (hal <= 1 ? ' disabled' : '') + '>' + ic('chevron_left') + '</button><span>Hal. ' + hal + '/' + maxHal + '</span><button class="btn btn-soft btn-sm btn-icon" data-p="1"' + (hal >= maxHal ? ' disabled' : '') + '>' + ic('chevron_right') + '</button></div></div>');
      P.on(pg, 'click', '[data-p]', function (e, b) { hal += Number(b.dataset.p); render(); });
      box.appendChild(pg);
    }
    P.on(v, 'change', '[data-tg]', async function (e, b) {
      const u = users.filter(function (x) { return x.id === b.dataset.tg; })[0], aktif = b.checked;
      if (!aktif && !await P.confirmDlg('Nonaktifkan <b>' + esc(u.nama) + '</b>? Sesi login yang sedang aktif akan diputus.', { ok: 'Nonaktifkan', danger: true })) { b.checked = true; return; }
      const r = await P.ask('users.toggle', { id: u.id, aktif: aktif }, { invalidate: ['users.list', 'kelas.list'] });
      if (r) u.aktif = aktif; else b.checked = !aktif;
      render();
    });
    P.on(v, 'click', '[data-ed]', function (e, b) { form(users.filter(function (x) { return x.id === b.dataset.ed; })[0]); });
    P.on(v, 'click', '[data-rs]', async function (e, b) {
      const u = users.filter(function (x) { return x.id === b.dataset.rs; })[0];
      if (!await P.confirmDlg('Buat sandi baru untuk <b>' + esc(u.nama) + '</b>? Sandi lama tidak berlaku & sesi aktifnya diputus.', { ok: 'Reset Sandi' })) return;
      const r = await P.ask('users.resetSandi', { id: u.id }, { ok: false });
      if (r) tampilSandi(u.nama, r.sandi);
    });

    function form(u) {
      const x = u || { role: role || 'Siswa' };
      const body = el('<form class="col gap-16" novalidate><div class="field"><span>Peran</span><div class="seg" data-rl>' + ['Siswa', 'Guru', 'Admin'].map(function (r) { return '<button type="button" data-v="' + r + '" class="' + (x.role === r ? 'on' : '') + '">' + r + '</button>'; }).join('') + '</div></div>' +
        '<label class="field"><span>Nama lengkap</span><input class="input" name="nama" maxlength="120" value="' + esc(x.nama || '') + '"></label>' +
        '<div class="grid-2" data-sis><label class="field"><span>NIS / NISN</span><input class="input mono" name="nis" inputmode="numeric" maxlength="30" value="' + esc(x.nis || '') + '"></label><label class="field"><span>Kelas</span><input class="input" name="kelas" maxlength="40" value="' + esc(x.kelas || '') + '" list="dl-kelas" placeholder="XII IPA 1"></label></div>' +
        '<datalist id="dl-kelas">' + Array.from(new Set((users || []).map(function (u2) { return u2.kelas; }).filter(String))).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>' +
        '<div class="grid-2"><label class="field"><span data-el>Email</span><input class="input" type="email" name="email" value="' + esc(x.email || '') + '"></label><label class="field"><span>No. WhatsApp</span><input class="input" name="wa" inputmode="tel" value="' + esc(x.wa || '') + '" placeholder="08123456789"></label></div>' +
        '<p class="tiny muted" data-info></p></form>');
      let rl = x.role;
      function setRole(r) { rl = r; $$('[data-v]', body).forEach(function (b) { b.classList.toggle('on', b.dataset.v === r); }); $('[data-sis]', body).classList.toggle('hidden', r !== 'Siswa'); $('[data-el]', body).textContent = r === 'Siswa' ? 'Email (opsional)' : 'Email (untuk login)';
        $('[data-info]', body).textContent = r === 'Siswa' ? 'Siswa tidak memakai sandi: login cukup dengan token ujian + NIS/NISN.' : u ? '' : 'Sandi awal dibuat otomatis & ditampilkan sekali setelah disimpan (juga dikirim via WA/Email bila notifikasi aktif).'; }
      setRole(rl);
      P.on(body, 'click', '[data-v]', function (e, b) { setRole(b.dataset.v); });
      P.modal({ title: u ? 'Edit Pengguna' : 'Tambah Pengguna', body: body, actions: [{ label: 'Batal' }, { label: 'Simpan', icon: 'save', cls: 'btn-gold', onClick: async function (close) {
        const data = { id: u && u.id, role: rl, nama: body.nama.value.trim(), nis: body.nis.value.trim(), kelas: body.kelas.value.trim(), email: body.email.value.trim(), wa: body.wa.value.trim() };
        const r = await P.ask('users.save', { user: data }, { invalidate: ['users.list', 'kelas.list'], ok: false });
        if (!r) return false;
        close(); P.toast(u ? 'Pengguna diperbarui.' : 'Pengguna ditambahkan.');
        if (r.sandi) tampilSandi(data.nama, r.sandi);
        load(true);
      } }] });
    }
    function imporSiswa() {
      let rows = null, lap = null;
      const body = el('<div class="col gap-16"><label class="inset col" style="align-items:center;text-align:center;cursor:pointer;border:2px dashed var(--outline-2);padding:26px">' + ic('upload_file') + '<b class="mt-8" data-fn>Pilih file .xlsx / .csv</b><span class="tiny muted">Kolom: NIS, Nama, Kelas, Email, No_WA — NIS yang sudah ada diperbarui (upsert)</span><input type="file" accept=".xlsx,.xls,.csv" hidden data-file></label><div data-rep></div></div>');
      const m = P.modal({ title: 'Impor Siswa', size: 'lg', body: body, actions: [{ label: 'Tutup' }, { label: 'Impor', icon: 'publish', cls: 'btn-gold', onClick: async function (close) {
        if (!lap) return false;
        const r = await P.ask('users.import', { rows: rows }, { invalidate: ['users.list', 'kelas.list'] });
        if (!r) return false; close(); load(true);
      } }] });
      const go = $$('.modal-f .btn', m.el).pop(); go.disabled = true;
      $('[data-file]', body).onchange = async function () {
        const f = this.files[0]; if (!f) return;
        $('[data-fn]', body).textContent = f.name; $('[data-rep]', body).innerHTML = '<div class="inset small row"><span class="spin"></span> Membaca & memvalidasi…</div>';
        try { rows = await K.bacaFile(f); } catch (e) { $('[data-rep]', body).innerHTML = '<div class="inset small" style="color:var(--err)">' + esc(e.message) + '</div>'; return; }
        // Excel kerap menghapus 0 di depan NIS — beri tahu bila terdeteksi pola NISN 9 digit
        const sembilan = rows.filter(function (r) { return /^\d{9}$/.test(String(r.NIS || r.NISN || r.nis || '').trim()); }).length;
        const res = await P.api('users.import', { rows: rows, dryRun: true });
        if (!res.success) { $('[data-rep]', body).innerHTML = '<div class="inset small" style="color:var(--err)">' + esc(res.message) + '</div>'; return; }
        lap = res.data;
        $('[data-rep]', body).innerHTML = '<div class="stat-tiles"><div class="tile"><span class="tiny muted">Baris</span><b>' + rows.length + '</b></div><div class="tile"><span class="tiny muted">Siswa baru</span><b style="color:var(--ok)">' + lap.baru + '</b></div><div class="tile"><span class="tiny muted">Diperbarui</span><b style="color:var(--info)">' + lap.diperbarui + '</b></div><div class="tile"><span class="tiny muted">Gagal</span><b style="color:' + (lap.gagal.length ? 'var(--err)' : 'var(--ok)') + '">' + lap.gagal.length + '</b></div></div>' +
          (sembilan ? '<div class="inset small mt-12" style="color:var(--warn)">' + ic('warning') + ' ' + sembilan + ' NIS berisi 9 digit — kemungkinan angka 0 di depan NISN hilang oleh Excel. Atur kolom NIS sebagai <b>Teks</b> lalu ekspor ulang bila perlu.</div>' : '') +
          (lap.gagal.length ? '<div class="tbl-wrap mt-12" style="max-height:200px"><table class="tbl"><thead><tr><th>Baris</th><th>Alasan</th></tr></thead><tbody>' + lap.gagal.slice(0, 200).map(function (g) { return '<tr><td class="mono">' + g.baris + '</td><td>' + esc(g.alasan) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
        go.disabled = !(lap.baru + lap.diperbarui); $('span', go).textContent = 'Impor ' + (lap.baru + lap.diperbarui) + ' Siswa';
      };
    }
    function load(force) { return P.SWR.load('users.list', {}, 30000, function (d) { if (d && ctx.alive()) { users = d; render(); } }, { force: force }); }
    load(false);
  };

  // ============================================================ PENGATURAN
  Pg.pengaturan = function (ctx) {
    const adm = K.isAdmin();
    const TABS = (adm ? [['umum', 'Umum', 'tune'], ['suara', 'Suara Peringatan', 'record_voice_over']] : [['suara', 'Suara Peringatan', 'record_voice_over']])
      .concat([['akun', 'Akun & Sandi', 'manage_accounts']]).concat(adm ? [['masterdata', 'Master Data', 'sync'], ['sistem', 'Status Sistem', 'monitor_heart']] : []);
    let tab = P.LS.get('setTab'); if (!TABS.some(function (t) { return t[0] === tab; })) tab = TABS[0][0];
    ctx.page.innerHTML = '';
    const v = el('<div><div class="page-h"><div><h1>Pengaturan</h1><p>' + (adm ? 'Konfigurasi institusi, suara peringatan, keamanan akun, dan kesehatan database Supabase' : 'Suara peringatan & keamanan akun Anda') + '</p></div></div>' +
      '<div class="row wrap mb-16" style="gap:6px" data-tabs>' + TABS.map(function (t) { return '<button class="chip" data-t="' + t[0] + '">' + ic(t[2]) + t[1] + '</button>'; }).join('') + '</div><div data-body></div></div>');
    ctx.page.appendChild(v);
    P.on(v, 'click', '[data-t]', function (e, b) { tab = b.dataset.t; P.LS.set('setTab', tab); buka(); });
    function buka() {
      $$('[data-t]', v).forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
      const body = $('[data-body]', v); body.innerHTML = '<div class="card skel" style="height:320px"></div>';
      ({ umum: tabUmum, suara: tabSuara, akun: tabAkun, masterdata: tabMasterData, sistem: tabSistem })[tab](body, ctx);
    }
    buka();
  };

  function tabUmum(body, ctx) {
    P.SWR.load('set.get', {}, 0, function (d) {
      if (!d || !ctx.alive()) return;
      const byK = {}; d.forEach(function (s) { byK[s.kunci] = s.nilai || ''; });
      const logoVal = byK.LOGO_URL || (App.info && App.info.LOGO_URL) || '';
      const bgVal = byK.LOGIN_BG_URL || (App.info && App.info.LOGIN_BG_URL) || '';
      const umumRows = d.filter(function (s) { return s.kunci !== 'LOGO_URL' && s.kunci !== 'LOGIN_BG_URL'; });

      const wrap = el('<div class="stack">' +
        '<div class="card col gap-16">' +
          '<div><h3>Logo Sekolah &amp; Background Login</h3><p class="small muted mt-4">Unggah gambar langsung dari komputer Anda. Perubahan logo langsung tampil di header Login, Dashboard, dan Ruang Ujian.</p></div>' +
          '<div class="grid-2" style="align-items:start">' +
            '<div class="inset col gap-12">' +
              '<div class="row" style="gap:14px;align-items:center">' +
                '<div data-prev-logo style="width:60px;height:60px;border-radius:14px;background:var(--forest);color:var(--gold-soft);display:grid;place-items:center;overflow:hidden;flex-shrink:0;border:2px solid var(--line)"></div>' +
                '<div class="grow"><b>Logo Sekolah (Header)</b><div class="tiny muted mt-4">PNG / JPG / WEBP / SVG · maks. 2 MB</div></div>' +
              '</div>' +
              '<div class="row wrap" style="gap:8px">' +
                '<label class="btn btn-forest btn-sm" style="cursor:pointer">' + ic('add_photo_alternate') + '<span>Upload Logo</span><input type="file" data-up-logo accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label>' +
                '<button class="btn btn-soft btn-sm" type="button" data-del-logo>' + ic('delete') + '<span>Reset Default</span></button>' +
              '</div>' +
              '<input class="input" data-in-logo value="' + esc(logoVal) + '" placeholder="Atau tempel URL logo (https://…)">' +
            '</div>' +
            '<div class="inset col gap-12">' +
              '<div data-prev-bg style="width:100%;height:96px;border-radius:12px;background:radial-gradient(circle at 20% 20%, #0d4a32 0%, #172554 60%, #001a10 100%);background-size:cover;background-position:center;border:1px solid var(--line);display:flex;align-items:flex-end;padding:8px 10px;color:#fff;font-size:11.5px;font-weight:600">Pratinjau Background Login</div>' +
              '<div class="row wrap" style="gap:8px">' +
                '<label class="btn btn-forest btn-sm" style="cursor:pointer">' + ic('image') + '<span>Upload Background</span><input type="file" data-up-bg accept="image/jpeg,image/png,image/webp" hidden></label>' +
                '<button class="btn btn-soft btn-sm" type="button" data-del-bg>' + ic('delete') + '<span>Reset Default</span></button>' +
              '</div>' +
              '<input class="input" data-in-bg value="' + esc(bgVal) + '" placeholder="Atau tempel URL background (https://…)">' +
              '<span class="hint">Disarankan foto lanskap sekolah (16:9), JPG/PNG/WEBP maks. 4 MB.</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<form class="card col gap-16" novalidate>' +
          '<div><h3>Identitas &amp; Pengaturan Umum</h3></div>' +
          umumRows.map(function (s) {
            let input;
            if (s.kunci === 'GENDER_SUARA_DEFAULT') input = '<select class="select" name="' + s.kunci + '">' + ['Perempuan', 'Laki-laki'].map(function (g) { return '<option' + (g === s.nilai ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>';
            else if (s.kunci === 'PENGUMUMAN_LOGIN') input = '<textarea class="textarea" name="' + s.kunci + '" maxlength="500" style="min-height:70px">' + esc(s.nilai) + '</textarea>';
            else input = '<input class="input" name="' + s.kunci + '" value="' + esc(s.nilai) + '"' + (/DETIK|MENIT/.test(s.kunci) ? ' type="number"' : '') + '>';
            return '<label class="field"><span>' + esc(s.kunci.replace(/_/g, ' ').toLowerCase().replace(/^\w/, function (c) { return c.toUpperCase(); })) + '</span>' + input + '<span class="hint">' + esc(s.ket) + '</span></label>';
          }).join('') +
          '<div class="row" style="justify-content:flex-end"><button class="btn btn-gold" type="submit">' + ic('save') + '<span>Simpan Pengaturan</span></button></div>' +
        '</form>' +
      '</div>');
      body.innerHTML = ''; body.appendChild(wrap);

      const inLogo = $('[data-in-logo]', wrap), inBg = $('[data-in-bg]', wrap);
      const prevLogo = $('[data-prev-logo]', wrap), prevBg = $('[data-prev-bg]', wrap);
      function renderPrev() {
        const ul = inLogo.value.trim(), ub = inBg.value.trim();
        prevLogo.innerHTML = ul
          ? '<img src="' + esc(ul) + '" alt="Logo" style="width:100%;height:100%;object-fit:contain;background:#fff;padding:3px">'
          : ic('verified_user', 'fill');
        prevBg.style.backgroundImage = ub
          ? 'linear-gradient(155deg, rgba(1,45,29,.55), rgba(0,26,16,.72)), url("' + ub.replace(/"/g, '%22') + '")'
          : 'radial-gradient(circle at 20% 20%, #0d4a32 0%, #172554 60%, #001a10 100%)';
      }
      renderPrev();
      inLogo.addEventListener('input', renderPrev);
      inBg.addEventListener('input', renderPrev);

      async function simpanBrand(patch, pesan) {
        const r = await P.ask('set.save', { nilai: patch }, { ok: pesan || 'Tampilan diperbarui.', invalidate: ['set.get', 'boot', 'pub.info'] });
        if (r) {
          App.info = Object.assign(App.info || {}, patch);
          P.LS.set('pubinfo', App.info);
          if (App.applyBranding) App.applyBranding();
        }
      }
      function pasangUpload(inputEl, jenis, maxMB, targetInput, keyName) {
        inputEl.onchange = function () {
          const file = inputEl.files && inputEl.files[0]; inputEl.value = '';
          if (!file) return;
          if (file.size > maxMB * 1024 * 1024) return P.toast('Ukuran file maksimal ' + maxMB + ' MB.', 'warn');
          const lbl = inputEl.closest('label');
          const rd = new FileReader();
          rd.onload = async function () {
            const b64 = String(rd.result || '').split(',')[1] || '';
            const res = await P.busy(lbl, function () {
              return P.api('brand.upload', { jenis: jenis, nama: file.name, mime: file.type || 'image/png', data: b64 });
            }, 'Mengunggah…');
            if (!res || !res.success || !res.data || !res.data.url) return P.toast((res && res.message) || 'Gagal mengunggah gambar.', 'err');
            targetInput.value = res.data.url;
            renderPrev();
            const patch = {}; patch[keyName] = res.data.url;
            await simpanBrand(patch, jenis === 'logo' ? 'Logo sekolah terunggah & diterapkan di header.' : 'Background halaman login terunggah & diterapkan.');
          };
          rd.readAsDataURL(file);
        };
      }
      pasangUpload($('[data-up-logo]', wrap), 'logo', 2, inLogo, 'LOGO_URL');
      pasangUpload($('[data-up-bg]', wrap), 'bg', 4, inBg, 'LOGIN_BG_URL');

      $('[data-del-logo]', wrap).onclick = function () {
        inLogo.value = ''; renderPrev();
        simpanBrand({ LOGO_URL: '' }, 'Logo dikembalikan ke default.');
      };
      $('[data-del-bg]', wrap).onclick = function () {
        inBg.value = ''; renderPrev();
        simpanBrand({ LOGIN_BG_URL: '' }, 'Background login dikembalikan ke default.');
      };

      const f = $('form', wrap);
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        const nilai = { LOGO_URL: inLogo.value.trim(), LOGIN_BG_URL: inBg.value.trim() };
        umumRows.forEach(function (s) { nilai[s.kunci] = f[s.kunci].value; });
        const r = await P.busy($('button[type=submit]', f), function () { return P.ask('set.save', { nilai: nilai }, { ok: 'Pengaturan tersimpan.', invalidate: ['set.get', 'boot', 'pub.info'] }); });
        if (r) {
          App.info = Object.assign(App.info || {}, nilai);
          P.LS.set('pubinfo', App.info);
          if (App.applyBranding) App.applyBranding();
        }
      });
    }, { force: true });
  }

  // ---- uji suara (TTS) — sama dengan logika ruang ujian
  function ujiSuara(teks, gender, url) {
    if (url) { const a = new Audio(url); a.play().catch(function () { P.toast('Audio tidak bisa diputar — periksa link (harus https & dibagikan publik).', 'warn'); }); return; }
    if (!('speechSynthesis' in window)) return P.toast('Browser ini tidak mendukung suara sintetis.', 'warn');
    speechSynthesis.cancel();
    const voices = speechSynthesis.getVoices().filter(function (x) { return /^id|ind/i.test(x.lang); });
    const pria = /andika|ardi|male|pria|laki|budi|rizky/i, wanita = /gadis|damayanti|female|wanita|perempuan|google|siti/i;
    const cocok = voices.filter(function (x) { return gender === 'Laki-laki' ? pria.test(x.name) : wanita.test(x.name) || !pria.test(x.name); });
    const u = new SpeechSynthesisUtterance(teks); u.lang = 'id-ID';
    if (cocok[0] || voices[0]) u.voice = cocok[0] || voices[0];
    u.pitch = cocok.length ? 1 : (gender === 'Laki-laki' ? 0.75 : 1.2);
    speechSynthesis.speak(u);
    if (!voices.length) P.toast('Suara Bahasa Indonesia tidak terpasang di perangkat ini — memakai suara bawaan.', 'warn');
  }
  function tabSuara(body, ctx) {
    const adm = K.isAdmin();
    P.SWR.load('suara.list', {}, 0, function (d) {
      if (!d || !ctx.alive()) return;
      const rows = d.slice().sort(function (a, b) { return String(a.Gender_Suara + a.Level_Eskalasi).localeCompare(b.Gender_Suara + b.Level_Eskalasi); });
      const card = el('<div class="card pad-0"><div style="padding:16px 18px" class="row between wrap"><div><h3>Suara Peringatan Bertingkat</h3><p class="small muted mt-8">Diputar di perangkat siswa saat pelanggaran: Level 1 netral → 2 tegas → 3 peringatan terakhir (satu sebelum batas). Kosongkan URL untuk memakai suara sintetis (TTS) dari teks.</p></div></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Suara</th><th>Level</th><th style="min-width:280px">Teks peringatan</th><th style="min-width:200px">URL audio (opsional)</th><th>Aktif</th><th></th></tr></thead><tbody>' +
        rows.map(function (s) {
          return '<tr data-id="' + esc(s.ID_Suara) + '"><td><span class="badge ' + (s.Gender_Suara === 'Laki-laki' ? 'b-info' : 'b-gold') + '">' + ic(s.Gender_Suara === 'Laki-laki' ? 'man' : 'woman') + esc(s.Gender_Suara) + '</span><div class="tiny muted mt-8">' + esc(s.Jenis_Pelanggaran) + '</div></td><td><b>' + esc(s.Level_Eskalasi) + '</b></td>' +
            '<td><textarea class="textarea" data-k="Teks_Peringatan" style="min-height:64px"' + (adm ? '' : ' disabled') + '>' + esc(s.Teks_Peringatan) + '</textarea></td>' +
            '<td><input class="input" data-k="URL_File_Audio" value="' + esc(s.URL_File_Audio) + '" placeholder="https://drive.google.com/…"' + (adm ? '' : ' disabled') + '></td>' +
            '<td><label class="switch"><input type="checkbox" data-k="Aktif"' + (/ya|true|aktif/i.test(String(s.Aktif)) ? ' checked' : '') + (adm ? '' : ' disabled') + '><i></i></label></td>' +
            '<td><button class="btn btn-soft btn-sm" data-uji>' + ic('play_arrow') + '<span>Uji</span></button></td></tr>';
        }).join('') + '</tbody></table></div>' + (adm ? '<div class="row" style="justify-content:flex-end;padding:14px 18px"><button class="btn btn-gold" data-sv>' + ic('save') + '<span>Simpan Suara</span></button></div>' : '') + '</div>');
      body.innerHTML = ''; body.appendChild(card);
      P.on(card, 'click', '[data-uji]', function (e, b) { const tr = b.closest('tr'), s = rows.filter(function (x) { return x.ID_Suara === tr.dataset.id; })[0]; ujiSuara($('[data-k=Teks_Peringatan]', tr).value, s.Gender_Suara, $('[data-k=URL_File_Audio]', tr).value.trim()); });
      const sv = $('[data-sv]', card);
      if (sv) sv.onclick = function () {
        const out = $$('tr[data-id]', card).map(function (tr) { return { ID_Suara: tr.dataset.id, Teks_Peringatan: $('[data-k=Teks_Peringatan]', tr).value.trim(), URL_File_Audio: $('[data-k=URL_File_Audio]', tr).value.trim(), Aktif: $('[data-k=Aktif]', tr).checked ? 'Ya' : 'Tidak' }; });
        if (out.some(function (x) { return x.URL_File_Audio && !/^https:\/\//.test(x.URL_File_Audio); })) return P.toast('URL audio harus diawali https://', 'warn');
        P.busy(sv, function () { return P.ask('suara.save', { rows: out }, { invalidate: ['suara.list'] }); });
      };
    }, { force: true });
  }

  function tabAkun(body) {
    const me = K.me();
    const c = el('<div class="grid-2" style="align-items:start"><form class="card col gap-16" novalidate><h3>Ganti Kata Sandi</h3>' +
      '<label class="field"><span>Sandi lama</span><input class="input" type="password" name="lama" autocomplete="current-password"></label>' +
      '<label class="field"><span>Sandi baru</span><input class="input" type="password" name="baru" autocomplete="new-password"><span class="hint">Minimal 8 karakter, berisi huruf dan angka.</span></label>' +
      '<label class="field"><span>Ulangi sandi baru</span><input class="input" type="password" name="ulang" autocomplete="new-password"></label>' +
      '<p class="tiny muted">Setelah diganti, semua sesi lain akun ini otomatis keluar.</p><div class="row" style="justify-content:flex-end"><button class="btn btn-gold" type="submit">' + ic('lock_reset') + '<span>Ganti Sandi</span></button></div></form>' +
      '<div class="stack"><div class="card"><div class="row"><span class="av ' + P.avColor(me.nama) + '" style="width:52px;height:52px;font-size:18px">' + esc(P.inisial(me.nama)) + '</span><div><h3>' + esc(me.nama || '') + '</h3><div class="small muted">' + esc(me.email || '') + ' • ' + esc(me.role || '') + '</div></div></div></div>' +
      '<div class="card"><h3>Aplikasi di Perangkat</h3><p class="small muted mt-8">Pasang ProctorCBT di HP/laptop agar terbuka seperti aplikasi (layar penuh, ikon di beranda).</p><div class="row mt-12"><button class="btn btn-forest btn-sm" data-ins>' + ic('install_mobile') + '<span>' + (P.isStandalone() ? 'Sudah terpasang' : 'Pasang Aplikasi') + '</span></button><button class="btn btn-soft btn-sm" data-out>' + ic('logout') + '<span>Keluar</span></button></div></div></div></div>');
    body.innerHTML = ''; body.appendChild(c);
    $('[data-ins]', c).disabled = P.isStandalone();
    $('[data-ins]', c).onclick = P.promptInstall;
    $('[data-out]', c).onclick = App.logout;
    const f = $('form', c);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (f.baru.value !== f.ulang.value) return P.toast('Ulangan sandi baru tidak sama.', 'warn');
      if (f.baru.value.length < 8 || !/\d/.test(f.baru.value) || !/[A-Za-z]/.test(f.baru.value)) return P.toast('Sandi baru minimal 8 karakter, berisi huruf dan angka.', 'warn');
      const r = await P.busy($('button[type=submit]', f), function () { return P.ask('auth.gantiSandi', { lama: f.lama.value, baru: f.baru.value }); });
      if (r && r.token) { P.Sesi.patch({ token: r.token }); f.reset(); }
    });
  }

  // ------------------------------------------------------------ MASTER DATA SEKOLAH
  // Kunci API hanya dikirim sekali saat disimpan; server tidak pernah mengembalikannya (hanya versi tersamar).
  function tabMasterData(body, ctx) {
    const KOLOM_SISWA = 'ID_Siswa, NISN, NIS, Nama_Lengkap, Jenis_Kelamin, Kelas, Status_Aktif, Angkatan, Email, Updated_At';
    const KOLOM_PEGAWAI = 'ID_Pegawai, NIP, Nama_Lengkap, Jabatan, Unit_Kerja, Status_Kerja, Email, Updated_At';
    const KOLOM_KELAS = 'ID_Kelas, Nama_Kelas, Tingkat, Tahun_Ajaran, Status, Unit, ID_Wali, Nama_Wali, Email_Wali';
    body.innerHTML = '<div class="grid-2" style="align-items:start"><div class="card"><div class="card-h"><h3>Sambungan Master Data</h3><span data-app></span></div>' +
      '<form class="col gap-12" novalidate autocomplete="off">' +
        '<label class="field"><span>Alamat Master Data (berakhiran /exec)</span><input class="input" name="url" placeholder="https://script.google.com/macros/s/…/exec"></label>' +
        '<label class="field"><span>Kunci API <span class="tiny muted">— hanya tampil sekali, server tidak menyimpannya di browser</span></span><input class="input" type="password" name="kunci" placeholder="mds_APP-…" autocomplete="new-password"></label>' +
        '<label class="field"><span>Alamat situs Master Data (untuk tombol SSO guru)</span><input class="input" name="situs" placeholder="https://situs-master-anda.example/"></label>' +
        '<label class="field"><span>Alamat fungsi sinkron (md-sync)</span><input class="input" name="fn" placeholder="https://proyek.supabase.co/functions/v1/md-sync"></label>' +
        '<div class="row wrap" style="gap:8px"><button type="submit" class="btn btn-gold" data-simpan>' + ic('save') + '<span>Simpan & Periksa</span></button></div>' +
      '</form><p class="tiny muted mt-8">Untuk SSO guru: di Master Data, pada aplikasi ini isi <b>Alamat kembali</b> dengan alamat halaman login ProctorCBT ini (tanpa tanda #).</p></div>' +
      '<div class="stack"><div class="card"><div class="card-h"><h3>Status Sinkron</h3><div class="row wrap" style="gap:8px"><button class="btn btn-soft btn-sm" data-periksa>' + ic('fact_check') + '<span>Periksa perubahan</span></button><button class="btn btn-forest btn-sm" data-sinkron>' + ic('sync') + '<span>Sinkronkan sekarang</span></button></div></div><div data-hasil><div class="skel" style="height:120px"></div></div></div>' +
        '<div class="card"><h3>Kolom yang dicentang di Master Data</h3><p class="tiny muted">Menu Master Data → Aplikasi Konsumen → Kolom. Kolom yang belum dicentang tidak akan muncul.</p>' +
          '<div class="col mt-8 small" style="gap:6px"><div><b>Siswa:</b> ' + KOLOM_SISWA + '</div><div><b>Pegawai:</b> ' + KOLOM_PEGAWAI + '</div><div><b>Kelas:</b> ' + KOLOM_KELAS + '</div></div></div></div></div>' +
      '<div class="card pad-0 mt-16"><div style="padding:16px 18px 6px"><h3>Riwayat sinkron</h3><p class="tiny muted">8 kejadian terakhir (manual maupun harian)</p></div><div data-riwayat></div></div>';

    const f = $('form', body);
    let st = null;

    function ringkasanTeks(r) {
      if (!r) return null;
      try { return JSON.parse(r); } catch (e) { return null; }
    }
    function renderStatus(d) {
      st = d;
      $('[data-app]', body).innerHTML = d.app ? '<span class="badge b-mute">' + esc(d.app) + '</span>' : '<span class="badge b-warn">Belum tersambung</span>';
      f.url.placeholder = d.url ? d.url : f.url.placeholder;
      if (!f.url.value && d.url) f.url.value = d.url;
      if (!f.fn.value && d.fn) f.fn.value = d.fn;
      if (!f.situs.value && d.situs) f.situs.value = d.situs;
      f.kunci.placeholder = d.kunciTersamar ? 'Tersimpan: ' + d.kunciTersamar + ' (isi hanya bila ingin mengganti)' : 'mds_APP-…';
      const j = d.jumlah || {}, t = d.terakhir;
      let hasil = '<div class="row wrap" style="gap:8px;margin-bottom:10px"><span class="badge ' + (d.adaKunci ? 'b-ok' : 'b-bad') + '">' + (d.adaKunci ? 'Kunci tersimpan' : 'Kunci belum ada') + '</span>' +
        '<span class="badge ' + (d.fn ? 'b-ok' : 'b-bad') + '">' + (d.fn ? 'Fungsi sinkron siap' : 'Fungsi sinkron belum diisi') + '</span></div>' +
        '<div class="grid-3 small" style="gap:10px"><div class="inset"><div class="tiny muted">Siswa</div><b>' + P.fmtNum(j.siswa || 0, 0) + '</b></div><div class="inset"><div class="tiny muted">Pegawai</div><b>' + P.fmtNum(j.pegawai || 0, 0) + '</b></div><div class="inset"><div class="tiny muted">Kelas</div><b>' + P.fmtNum(j.kelas || 0, 0) + '</b></div></div>';
      if (t) {
        const r = ringkasanTeks(t.ringkasan) || {};
        const warna = t.status === 'Berhasil' ? 'b-ok' : t.status === 'Gagal' ? 'b-bad' : 'b-warn';
        hasil += '<div class="inset mt-12"><div class="row between"><span class="badge ' + warna + '">' + esc(t.status) + ' • ' + esc(t.mode) + '</span><span class="tiny muted">' + (t.waktu ? P.fmtTgl(new Date(t.waktu).getTime()) : '') + '</span></div>' +
          '<div class="small mt-8">' + esc(t.pesan || '') + '</div>';
        if (r.pengguna) hasil += '<div class="tiny mt-8">Akun siswa: <b>' + (r.pengguna.siswaBaru || 0) + '</b> baru, <b>' + (r.pengguna.siswaDiperbarui || 0) + '</b> diperbarui, <b>' + (r.pengguna.siswaNonaktif || 0) + '</b> nonaktif (lulus/keluar, hasil tetap tersimpan)' +
          (r.pengguna.siswaNisGanda ? ', <b>' + r.pengguna.siswaNisGanda + '</b> NIS ganda dilewati' : '') + '.</div>';
        if (r.pengguna && (r.pengguna.guruBaru || r.pengguna.guruDiperbarui !== undefined)) hasil += '<div class="tiny mt-8">Guru: <b>' + (r.pengguna.guruBaru || 0) + '</b> akun baru (masuk lewat SSO), <b>' + (r.pengguna.guruDiperbarui || 0) + '</b> diperbarui' + (r.pengguna.guruBelumAkun ? ', ' + r.pengguna.guruBelumAkun + ' belum punya akun (email kosong atau ganda)' : '') + '.</div>';
        if (r.siswa) hasil += '<div class="tiny mt-8">Siswa di Master Data: ' + (r.siswa.ambil || 0) + ' — ' + (r.siswa.baru || 0) + ' baru, ' + (r.siswa.ubah || 0) + ' berubah, ' + (r.siswa.hilang || 0) + ' tidak ada lagi (tidak dihapus).' +
          (r.siswa.tanpaNis ? ' ' + r.siswa.tanpaNis + ' siswa tanpa NIS dilewati.' : '') + '</div>';
        if (r.peringatan && r.peringatan.length) hasil += '<ul class="tiny mt-8" style="padding-left:18px">' + r.peringatan.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
        hasil += '</div>';
      } else {
        hasil += K.kosong('sync', 'Belum pernah disinkronkan. Simpan pengaturan lalu klik <b>Periksa perubahan</b>.');
      }
      $('[data-hasil]', body).innerHTML = hasil;
      const rw = d.riwayat || [];
      $('[data-riwayat]', body).innerHTML = rw.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Mode</th><th>Status</th><th>Sumber</th><th>Pesan</th></tr></thead><tbody>' +
        rw.map(function (x) { return '<tr><td class="tiny nowrap">' + (x.waktu ? P.fmtTgl(new Date(x.waktu).getTime()) : '-') + '</td><td>' + esc(x.mode) + '</td><td><span class="badge ' + (x.status === 'Berhasil' ? 'b-ok' : x.status === 'Gagal' ? 'b-bad' : 'b-warn') + '">' + esc(x.status) + '</span></td><td class="tiny">' + esc(x.sumber) + '</td><td class="small">' + esc(x.pesan || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : K.kosong('history', 'Belum ada riwayat sinkron.');
    }
    function muat() {
      return P.api('md.status', {}).then(function (r) {
        if (!ctx.alive()) return null;
        if (!r.success) { $('[data-hasil]', body).innerHTML = K.kosong('error', esc(r.message)); return null; }
        renderStatus(r.data); return r.data;
      });
    }
    // Setelah periksa/sinkron, status diperbarui berkala sampai selesai (maksimal ±60 detik)
    function tungguHasil() {
      const t0 = Date.now();
      (function cek() {
        if (!ctx.alive()) return;
        muat().then(function (d) {
          if (!d) return;
          if (d.terakhir && d.terakhir.status !== 'Berjalan') return;
          if (Date.now() - t0 < 60000) setTimeout(cek, 2000);
        });
      })();
    }
    async function jalankan(aksi, data, tombol) {
      return P.busy(tombol, async function () {
        const r = await P.api(aksi, data || {});
        if (!r.success) { P.toast(r.message, 'err'); return; }
        P.toast(r.message || 'Diproses.');
        tungguHasil();
      });
    }

    f.addEventListener('submit', function (e) { e.preventDefault(); $('[data-simpan]', body).click(); });
    $('[data-simpan]', body).onclick = function () {
      const b = this, data = { url: f.url.value.trim(), kunci: f.kunci.value.trim(), fn: f.fn.value.trim(), situs: f.situs.value.trim() };
      P.busy(b, async function () {
        const r = await P.api('md.saveConfig', data);
        if (!r.success) { P.toast(r.message, 'err'); return; }
        f.kunci.value = '';
        P.toast(r.message || 'Pengaturan disimpan.');
        const p = await P.api('md.periksa', {});         // pemeriksaan otomatis setelah disimpan
        if (!p.success) P.toast(p.message, 'err'); else tungguHasil();
      });
    };
    $('[data-periksa]', body).onclick = function () { jalankan('md.periksa', {}, this); };
    $('[data-sinkron]', body).onclick = function () {
      const b = this;
      P.modal({ title: 'Sinkronkan sekarang?', size: 'sm', body: '<p class="small">Data siswa, pegawai, dan kelas di aplikasi akan disesuaikan dengan Master Data. <b>Riwayat nilai dan ujian tidak akan dihapus.</b> Siswa yang sudah lulus atau keluar dinonaktifkan.</p>',
        actions: [{ label: 'Batal' }, { label: 'Sinkronkan', cls: 'btn-forest', onClick: function (close) { close(); jalankan('md.sync', {}, b); } }] });
    };
    muat();
  }

  function tabSistem(body, ctx) {
    Promise.all([P.api('sys.status', {}), P.apiQ('audit.list', {})]).then(function (res) {
      if (!ctx.alive()) return;
      const s = res[0].success ? res[0].data : null, au = res[1].success ? res[1].data : [];
      if (!s) { body.innerHTML = '<div class="card">' + K.kosong('error', esc(res[0].message)) + '</div>'; return; }
      const cnt = s.counts || {};
      const perf = (function () { const g = {}; P.Perf.rows.forEach(function (r) { const x = g[r.aksi] || (g[r.aksi] = { n: 0, t: 0, s: 0, c: 0 }); x.n++; x.t += r.total; x.s += r.server || 0; if (r.cache) x.c++; }); return Object.keys(g).map(function (k) { const x = g[k]; return { aksi: k, n: x.n, total: Math.round(x.t / x.n), server: Math.round(x.s / x.n), cache: x.c }; }).sort(function (a, b) { return b.n - a.n; }); })();
      body.innerHTML = '<div class="grid-2" style="align-items:start"><div class="stack"><div class="card"><div class="card-h"><h3>Kesehatan Supabase</h3><span class="badge b-mute">v' + esc(s.versi) + '</span></div><div class="col" style="gap:10px">' +
        [['Mesin Database', '<span class="badge ' + (s.dbOk ? 'b-ok' : 'b-bad') + '">' + esc(s.dbEngine || 'Supabase PostgreSQL') + '</span>'],
          ['Row Level Security (RLS)', s.rlsAktif ? '<span class="badge b-ok">Aktif (Ketat)</span>' : '<span class="badge b-bad">Nonaktif</span>'],
          ['Supabase Storage Bucket', '<span class="mono tiny">' + esc(s.storageBucket || 'proctorcbt-media') + '</span>'],
          ['Total Pengguna', P.fmtNum(cnt.users || 0, 0)],
          ['Total Mapel / Soal', P.fmtNum(cnt.mapel || 0, 0) + ' / ' + P.fmtNum(cnt.soal || 0, 0)],
          ['Total Jadwal / Hasil Ujian', P.fmtNum(cnt.ujian || 0, 0) + ' / ' + P.fmtNum(cnt.hasil || 0, 0)]].map(function (r) { return '<div class="row between small" style="gap:12px"><span class="muted">' + r[0] + '</span><span style="text-align:right">' + r[1] + '</span></div>'; }).join('') + '</div></div></div>' +
        '<div class="stack"><div class="card"><div class="card-h"><h3>Kinerja dari Browser Ini</h3><button class="btn btn-soft btn-sm" data-wu>' + ic('bolt') + '<span>Tes Ping</span></button></div>' +
          (perf.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Aksi</th><th class="num">Panggilan</th><th class="num">Rata total</th><th class="num">Server</th><th class="num">Cache</th></tr></thead><tbody>' + perf.slice(0, 14).map(function (p) { return '<tr><td class="mono tiny">' + esc(p.aksi) + '</td><td class="num">' + p.n + '</td><td class="num">' + p.total + ' ms</td><td class="num">' + p.server + ' ms</td><td class="num">' + p.cache + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="small muted">Belum ada data.</p>') +
          '<p class="tiny muted mt-12">Tip: buka konsol browser lalu ketik <span class="mono">Perf.table()</span> atau <span class="mono">Perf.summary()</span> untuk detail.</p></div>' +
        '<div class="card pad-0"><div style="padding:16px 18px 6px"><h3>Audit Log</h3><p class="tiny muted">300 aktivitas terakhir</p></div><div class="tbl-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>' +
          (au.length ? au.map(function (a) { return '<tr><td class="tiny nowrap">' + (a.Waktu ? P.fmtTgl(new Date(a.Waktu).getTime()) : '-') + '</td><td class="small">' + esc(a.Aktor) + '</td><td><span class="badge b-mute">' + esc(a.Aksi) + '</span></td><td class="tiny" style="max-width:260px;word-break:break-word">' + esc(a.Entitas) + (a.Detail ? ' — ' + esc(String(a.Detail).slice(0, 160)) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="muted small">Belum ada aktivitas.</td></tr>') + '</tbody></table></div></div></div></div>';
      $('[data-wu]', body).onclick = function () { const b = this; P.busy(b, async function () { const t0 = performance.now(); await P.api('pub.info', {}); P.toast('Supabase merespons dalam ' + Math.round(performance.now() - t0) + ' ms.'); }); };
    });
  }
})();
