const SHEET_ID = '1k_-iPfbO4338Zn4z21k8rnXiW8G5lM3ojtOXpuHXutQ';
const SHEET_NAME = 'Users_Bangbin62';
const DONATION_FOLDER_ID = '1Fpd4HFQmlXKy5LN3idr80SCAW4pD3zrr';

const HEADERS = [
  'Timestamp',
  'NPSN',
  'Nama Guru',
  'Nama Sekolah',
  'Provinsi',
  'Kota/Kabupaten',
  'Nomor WhatsApp',
  'Link WhatsApp',
  'Password Hash',
  'Bukti Donasi URL',
  'Status'
];

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getUsersSheet_() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.getSheets()[0];
  if (!sheet) {
    throw new Error('Sheet pengguna tidak ditemukan.');
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function normalizeNpsn_(value) {
  return String(value || '').trim().toUpperCase();
}

function formatWhatsApp_(rawNumber) {
  let digits = String(rawNumber || '').replace(/\D/g, '');
  if (!digits) {
    return { normalized: '', link: '' };
  }
  if (digits.startsWith('0')) {
    digits = '62' + digits.substring(1);
  } else if (!digits.startsWith('62')) {
    digits = '62' + digits;
  }
  return {
    normalized: digits,
    link: 'https://wa.me/' + digits
  };
}

function computeSha256Hex_(input) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    input,
    Utilities.Charset.UTF_8
  );
  return digest
    .map(function (byte) {
      const v = byte < 0 ? byte + 256 : byte;
      return ('0' + v.toString(16)).slice(-2);
    })
    .join('');
}

function hashPassword_(plainPassword) {
  const salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const hash = computeSha256Hex_(salt + ':' + plainPassword);
  return salt + '$' + hash;
}

function constantTimeEquals_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function verifyPassword_(plainPassword, storedValue) {
  const stored = String(storedValue || '').trim();
  if (!stored) return false;

  const parts = stored.split('$');
  if (parts.length === 2) {
    const salt = parts[0];
    const expectedHash = parts[1];
    const actualHash = computeSha256Hex_(salt + ':' + plainPassword);
    return constantTimeEquals_(actualHash, expectedHash);
  }

  // Fallback jika admin menginput password sementara secara manual di Spreadsheet
  return constantTimeEquals_(String(plainPassword), stored);
}

function getAdminPassword_() {
  const prop = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  const password = String(prop || '').trim();
  if (!password) {
    throw new Error('ADMIN_PASSWORD belum diatur di Script Properties Google Apps Script.');
  }
  return password;
}

function assertAdmin_(data) {
  const provided = String((data && data.adminKey) || '').trim();
  const expected = getAdminPassword_();
  if (!provided || !constantTimeEquals_(provided, expected)) {
    throw new Error('Akses ditolak: password admin tidak valid.');
  }
}

function saveDonationProof_(base64Input, mimeType, originalName, npsn, namaSekolah) {
  const rawBase64 = String(base64Input || '').trim();
  if (!rawBase64) {
    throw new Error('Gambar bukti donasi wajib diunggah.');
  }

  let resolvedMime = String(mimeType || 'image/jpeg').toLowerCase();
  let cleanBase64 = rawBase64;
  const dataUrlMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (dataUrlMatch) {
    resolvedMime = dataUrlMatch[1].toLowerCase();
    cleanBase64 = dataUrlMatch[2];
  }

  const allowedExt = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const ext = allowedExt[resolvedMime];
  if (!ext) {
    throw new Error('Format bukti donasi harus JPG, PNG, atau WEBP.');
  }

  const bytes = Utilities.base64Decode(cleanBase64);
  if (bytes.length > 5 * 1024 * 1024) {
    throw new Error('Ukuran gambar bukti donasi melebihi batas 5 MB.');
  }

  const safeSchool = String(namaSekolah || 'Sekolah')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 30);
  const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
  const fileName = 'Bukti_' + npsn + '_' + safeSchool + '_' + stamp + '.' + ext;

  const folder = DriveApp.getFolderById(DONATION_FOLDER_ID);
  const blob = Utilities.newBlob(bytes, resolvedMime, fileName);
  const file = folder.createFile(blob);
  return file.getUrl();
}

function findUserRowByNpsn_(sheet, npsn) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  for (let i = 0; i < values.length; i++) {
    const rowNpsn = normalizeNpsn_(values[i][1]);
    if (rowNpsn === npsn) {
      return {
        rowNumber: i + 2,
        row: values[i]
      };
    }
  }
  return null;
}

function handleRegister_(data) {
  const npsn = normalizeNpsn_(data.npsn);
  const namaGuru = String(data.namaGuru || '').trim();
  const namaSekolah = String(data.namaSekolah || '').trim();
  const provinsi = String(data.provinsi || '').trim();
  const kabupatenKota = String(data.kabupatenKota || '').trim();
  const password = String(data.password || '');
  const wa = formatWhatsApp_(data.whatsappGuru);

  if (!npsn || !/^[A-Z0-9]{4,20}$/.test(npsn)) {
    return jsonResponse_({
      status: 'error',
      message: 'NPSN wajib diisi (4–20 karakter huruf/angka tanpa spasi).'
    });
  }
  if (!namaGuru || !namaSekolah || !provinsi || !kabupatenKota || !wa.normalized) {
    return jsonResponse_({
      status: 'error',
      message: 'Semua kolom identitas dan nomor WhatsApp wajib diisi.'
    });
  }
  if (password.length < 6) {
    return jsonResponse_({
      status: 'error',
      message: 'Password minimal 6 karakter.'
    });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getUsersSheet_();
    const existing = findUserRowByNpsn_(sheet, npsn);
    if (existing) {
      return jsonResponse_({
        status: 'error',
        message: 'NPSN ' + npsn + ' sudah terdaftar. Silakan masuk dengan akun tersebut.'
      });
    }

    const buktiUrl = saveDonationProof_(
      data.buktiDonasiBase64,
      data.buktiDonasiMime,
      data.buktiDonasiFilename,
      npsn,
      namaSekolah
    );

    const passwordHash = hashPassword_(password);
    const timestamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
    const newRow = [
      timestamp,
      npsn,
      namaGuru,
      namaSekolah,
      provinsi,
      kabupatenKota,
      wa.normalized,
      wa.link,
      passwordHash,
      buktiUrl,
      'Aktif'
    ];
    sheet.appendRow(newRow);
    SpreadsheetApp.flush();

    return jsonResponse_({
      status: 'success',
      user: userProfile_(newRow),
      message: 'Pendaftaran berhasil. Akun Anda sudah aktif.'
    });
  } finally {
    lock.releaseLock();
  }
}

function userProfile_(row) {
  const user = {
    npsn: String(row[1] || '').trim(),
    namaGuru: String(row[2] || '').trim(),
    namaSekolah: String(row[3] || '').trim(),
    provinsi: String(row[4] || '').trim(),
    kabupatenKota: String(row[5] || '').trim(),
    whatsapp: String(row[6] || '').trim(),
    buktiDonasiUrl: String(row[9] || '').trim(),
    status: String(row[10] || '').trim()
  };
  // Pendaftaran lama yang lengkap juga mendapatkan akses otomatis.
  if (!user.status || /^(menunggu|pending)$/i.test(user.status)) {
    const lengkap = user.npsn && user.namaGuru && user.namaSekolah && user.provinsi &&
      user.kabupatenKota && user.whatsapp && user.buktiDonasiUrl;
    user.status = lengkap ? 'Aktif' : 'Belum lengkap';
  }
  return user;
}

function handleLogin_(data) {
  const npsn = normalizeNpsn_(data.npsn);
  const password = String(data.password || '');

  if (!npsn || !password) {
    return jsonResponse_({
      status: 'error',
      message: 'NPSN dan Password wajib diisi.'
    });
  }

  const sheet = getUsersSheet_();
  const found = findUserRowByNpsn_(sheet, npsn);
  if (!found) {
    return jsonResponse_({
      status: 'error',
      message: 'NPSN belum terdaftar. Silakan daftar terlebih dahulu.'
    });
  }

  const row = found.row;
  const storedHash = row[8];
  if (!verifyPassword_(password, storedHash)) {
    return jsonResponse_({
      status: 'error',
      message: 'Password tidak sesuai.'
    });
  }

  const user = userProfile_(row);
  if (user.status === 'Belum lengkap') {
    return jsonResponse_({
      status: 'error',
      message: 'Data pendaftaran atau bukti donasi belum lengkap. Hubungi pengelola.'
    });
  }
  if (/^(ditolak|nonaktif|diblokir)$/i.test(user.status)) {
    return jsonResponse_({
      status: 'error',
      message: 'Akun dengan NPSN ini berstatus "' + user.status + '". Hubungi admin.'
    });
  }

  return jsonResponse_({ status: 'success', message: 'Login berhasil.', user: user });
}

function handleAdminList_(data) {
  assertAdmin_(data);
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse_({ status: 'success', users: [] });
  }

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const users = values.map(function (row, idx) {
    return Object.assign(userProfile_(row), {
      rowNumber: idx + 2,
      timestamp: String(row[0] || ''),
      whatsappLink: String(row[7] || '').trim()
    });
  }).reverse();

  return jsonResponse_({ status: 'success', users: users });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({
        status: 'error',
        message: 'Payload permintaan tidak ditemukan.'
      });
    }

    const data = JSON.parse(e.postData.contents);
    const action = String(data.action || '').trim().toLowerCase();

    if (action === 'register') {
      return handleRegister_(data);
    }
    if (action === 'login') {
      return handleLogin_(data);
    }
    if (action === 'admin_login') {
      assertAdmin_(data);
      return jsonResponse_({ status: 'success', message: 'Autentikasi admin berhasil.' });
    }
    if (action === 'admin_list') {
      return handleAdminList_(data);
    }

    return jsonResponse_({
      status: 'error',
      message: 'Aksi tidak dikenali.'
    });
  } catch (error) {
    console.error('Error:', error);
    return jsonResponse_({
      status: 'error',
      message: error && error.message ? error.message : 'Terjadi kesalahan pada server.'
    });
  }
}

function doGet(e) {
  try {
    const action = String((e && e.parameter && e.parameter.action) || 'ping').trim().toLowerCase();
    if (action === 'ping') {
      return jsonResponse_({
        status: 'success',
        service: 'Bangbin 6.2 Auth API',
        sheetId: SHEET_ID
      });
    }
    return jsonResponse_({
      status: 'error',
      message: 'Gunakan metode POST untuk login, pendaftaran, atau aksi admin.'
    });
  } catch (error) {
    return jsonResponse_({
      status: 'error',
      message: error && error.message ? error.message : 'Terjadi kesalahan.'
    });
  }
}
