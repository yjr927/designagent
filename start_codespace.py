"""Start the studio once and print its private link in the Codespaces creation log."""
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FOLDER = Path.home()/".cache"/"forma-studio"

def main():
    FOLDER.mkdir(parents=True, exist_ok=True, mode=0o700)
    record = FOLDER / "current-link"
    try:
        with urllib.request.urlopen("http://127.0.0.1:8000/api/status",timeout=2) as status:
            if status.status == 200 and record.exists():
                print(record.read_text().strip())
                return
    except OSError:
        pass
    with tempfile.NamedTemporaryFile(dir=FOLDER, mode="w+", delete=False) as log:
        child = subprocess.Popen([sys.executable,"-u",str(ROOT/"server.py")],cwd=ROOT,
                                 stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
    logpath=Path(log.name)
    try:
        for _ in range(60):
            content=logpath.read_text()
            if "Open this private Forma link" in content:
                url=content.strip().splitlines()[-1]
                if not url.startswith(("https://","http://127.0.0.1:")):
                    break
                with tempfile.NamedTemporaryFile(dir=FOLDER,mode="w",delete=False) as tmp:
                    tmp.write(url+"\n")
                os.replace(tmp.name,record)
                print("Your private studio link:\n"+url,flush=True)
                return
            if child.poll() is not None:
                break
            time.sleep(.15)
        sys.exit("Could not start Forma. Run python3 server.py in the terminal for details.")
    finally:
        logpath.unlink(missing_ok=True)

if __name__=="__main__":
    main()

