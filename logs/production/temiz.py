from pathlib import Path
import shutil, subprocess, tempfile, zipfile, re
import sys
archive = (Path(sys.argv[1]) if len(sys.argv) > 1 else
           Path("exports/yayin/v0.5.0/Ileri-JavaScript-v0.5.0-ornekler.zip"))
with tempfile.TemporaryDirectory() as tmp:
    def run(*args,compiler_error=False):
        result=subprocess.run(args,cwd=tmp,capture_output=True,encoding="utf8",errors="replace")
        out=result.stdout+result.stderr
        label = " ".join((Path(args[0]).name, *args[1:]))
        if compiler_error:
            assert result.returncode and re.findall(r"error TS\d+",out)==["error TS2322"],out
            print(label,"beklenen TS2322")
        elif result.returncode:
            raise RuntimeError(out[-3500:])
        else:
            print(label,re.findall(r"tests \d+|pass \d+|fail \d+",out) or "OK")
    with zipfile.ZipFile(archive) as z:
        z.extractall(tmp)
        print(len(z.namelist()),"dosya")
    npm=shutil.which("npm.cmd") or shutil.which("npm")
    run(npm,"--prefix","ornekler","ci","--ignore-scripts","--no-audit","--no-fund")
    for cmd in ["types","error","error:grade"]:
        run(npm,"--prefix","ornekler","run",cmd,compiler_error=cmd!="types")
    if (Path(tmp)/"ornekler/B10.gecis.hata.mjs").exists():
        run(npm,"--prefix","ornekler","run","types:js")
        run(npm,"--prefix","ornekler","run","types:js","--","--checkJs",compiler_error=True)
    if (Path(tmp)/"ornekler/araclar/package.json").exists():
        run(npm,"--prefix","ornekler/araclar","ci","--ignore-scripts","--no-audit","--no-fund")
        for task in ["lint","format","build"]:
            run(npm,"--prefix","ornekler/araclar","run",task)
    for group in [["ornekler/B*.test.mjs"],["ornekler/cozumler/B*.lab.mjs"],["ornekler/EkB.kabul.mjs","ornekler/EkC.kabul.mjs","ornekler/EkD.terimler.mjs","ornekler/EkE.tani.mjs"],["ornekler/*.browser.mjs","ornekler/cozumler/*.browser.mjs"]]:
        run("node","--test","--test-concurrency=2","--test-timeout=60000","--test-reporter=spec",*group)
    if (Path(tmp)/"ornekler/U.test.mjs").exists():
        run("node","--test","--test-reporter=spec","ornekler/U.test.mjs")
    for chapter,extra in [("B12","erken"),("B13","bellek")]:
        lab=Path(tmp)/chapter
        lab.mkdir()
        for suffix in ["",".test","."+extra]:
            shutil.copy(Path(tmp)/"ornekler"/(chapter+suffix+".mjs"),lab)
        run("node","--test","--test-reporter=spec",chapter+"/"+chapter+".test.mjs")
