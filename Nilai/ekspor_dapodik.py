"""Ekspor data Web Service untuk menu Koneksi Dapodik di Bangbin Online (Python 3)."""
import json
import re
from datetime import datetime
from getpass import getpass
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class TanpaPengalihan(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def ekspor():
    base = input("Alamat Web Service [http://localhost:5774/WebService]: ").strip().rstrip("/")
    base = base or "http://localhost:5774/WebService"
    url = urlsplit(base)
    if url.scheme not in ("http", "https") or not url.hostname or url.username or url.password or url.query or url.fragment:
        raise ValueError("Gunakan alamat HTTP atau HTTPS tanpa parameter.")
    if not url.path:
        base += "/WebService"
    npsn = input("NPSN sekolah: ").strip()
    semester = input("ID semester sesuai rapor (mis. 20261): ").strip()
    key = getpass("Key Web Service (tersembunyi): ").strip()
    if not re.fullmatch(r"[A-Za-z0-9]+", npsn) or not re.fullmatch(r"\d{4}[12]", semester) or not key:
        raise ValueError("Periksa NPSN, ID semester, dan key.")
    opener = build_opener(TanpaPengalihan())

    def ambil(endpoint, fields):
        params = {"npsn": npsn}
        if endpoint != "getSekolah":
            params["semester_id"] = semester
        req = Request(base + "/" + endpoint + "?" + urlencode(params),
                      headers={"Authorization": "Bearer " + key})
        with opener.open(req, timeout=30) as response:
            payload = json.load(response)
        items = payload
        if isinstance(payload, dict):
            if payload.get("success") is False:
                raise ValueError("Permintaan ditolak oleh Dapodik.")
            items = payload.get("rows", payload.get("data"))
            if isinstance(items, dict):
                items = [items]
        if not isinstance(items, list):
            raise ValueError("Format jawaban " + endpoint + " tidak dikenali.")
        return [{k: row[k] for k in fields.split() if k in row} for row in items]

    sekolah = ambil("getSekolah", "npsn nama nama_sekolah alamat_jalan alamat desa_kelurahan kelurahan kecamatan kabupaten_kota kabupaten kota provinsi email nomor_telepon telepon nama_kepala_sekolah kepala_sekolah nip_kepala_sekolah")
    if not sekolah or str(sekolah[0].get("npsn", "")).strip() != npsn:
        raise ValueError("NPSN jawaban berbeda atau kosong.")
    rombel = ambil("getRombonganBelajar", "rombongan_belajar_id nama nama_rombel tingkat_pendidikan_id jenis_rombel anggota_rombel")
    for row in rombel:
        row["anggota_rombel"] = [{"peserta_didik_id": member["peserta_didik_id"]}
                                 for member in row.get("anggota_rombel") or []
                                 if isinstance(member, dict) and member.get("peserta_didik_id")]
    siswa = ambil("getPesertaDidik", "peserta_didik_id rombongan_belajar_id nama_rombel nama nisn nipd nis jenis_kelamin agama_id_str agama tempat_lahir tanggal_lahir")
    data = {"sekolah": sekolah[0], "semester_id": semester, "rombel": rombel, "siswa": siswa}
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    path = Path.cwd() / f"Dapodik-{npsn}-{semester}-{timestamp}.json"
    with path.open("x", encoding="utf-8") as output:
        json.dump(data, output, ensure_ascii=False)
    print("Berkas siap dipilih di Bangbin Online:", path)


if __name__ == "__main__":
    try:
        ekspor()
    except (ValueError, OSError, URLError, EOFError) as error:
        raise SystemExit("Ekspor gagal. Periksa koneksi, key, dan izin Web Service. " + str(error))
