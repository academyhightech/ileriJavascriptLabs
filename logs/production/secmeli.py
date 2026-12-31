"""Kitap ve Labs kaynaklarını karşılaştırıp doğrulanmış örnek ZIP'i üretir."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

parser = argparse.ArgumentParser()
parser.add_argument("--labs", type=Path)
parser.add_argument("--version", default="v0.5.0")
args = parser.parse_args()
if not re.fullmatch(r"v\d+\.\d+\.\d+", args.version):
    parser.error("Sürümü v0.5.0 biçiminde belirtin")
root = Path.cwd()
labs = args.labs or (Path("../ileriJavascriptLabs") if Path("book_manifest.yaml").exists() else root)


def inventory(base):
    files = {Path(".github/workflows/secmeli.yml"), Path("logs/production/secmeli.py"),
             Path("logs/production/temiz.py")}
    for folder in ["ornekler", "ornekler/cozumler", "ornekler/araclar"]:
        for file in (base / folder).iterdir():
            if file.is_file() and (file.name == ".gitignore" or file.suffix in {
                ".mjs", ".cjs", ".js", ".ts", ".tsx", ".html", ".csv", ".json", ".css", ".txt", ".md"
            }):
                files.add(file.relative_to(base))
    return files


files = inventory(root)
difference = files ^ inventory(labs)
if difference:
    raise ValueError(f"Tek depoda bulunan dosyalar {sorted(difference)}")
for file in files:
    if file.read_bytes() != (labs / file).read_bytes():
        raise ValueError(f"Labs ile farklı dosya {file}")

dest = Path("exports/yayin") / args.version
report = Path("logs/production") / args.version
dest.mkdir(exist_ok=True, parents=True)
report.mkdir(exist_ok=True, parents=True)
name = f"Ileri-JavaScript-{args.version}-ornekler.zip"
with TemporaryDirectory(dir=dest) as tmp:
    archive = Path(tmp) / name
    with ZipFile(archive, "w", ZIP_DEFLATED) as z:
        for file in sorted(files | {Path(".gitignore"), Path("README.md")}, key=Path.as_posix):
            info = ZipInfo(file.as_posix())
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, (labs / file).read_bytes(), compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as z:
        for entry in z.namelist():
            if z.read(entry) != (labs / entry).read_bytes():
                raise ValueError(entry)
    result = subprocess.run([sys.executable, "-X", "utf8", "logs/production/temiz.py", str(archive)],
                            check=True, stdout=subprocess.PIPE)
    digest = sha256(archive.read_bytes()).hexdigest()
    archive.replace(dest / name)
    (report / "temiz.txt").write_bytes(result.stdout)
    (dest / "SHA256SUMS.txt").write_text(f"{digest}  {name}\n", encoding="utf8")
    print(result.stdout.decode(), digest)
