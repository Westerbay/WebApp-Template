"""Extract a generated ZIP into a new directory without following archive paths."""

import stat
import sys
from pathlib import Path
from zipfile import ZipFile


def safe_parts(entry):
    name = entry.filename
    parts = name.split("/")
    mode = entry.external_attr >> 16
    if (
        stat.S_IFMT(mode) not in (0, stat.S_IFREG)
        or "\\" in name
        or ":" in name
        or name.startswith(("template/", "scripts/template-", ".github/workflows/template"))
        or any(part.lower() in ("", ".", "..", ".git") for part in parts)
        or any(part.startswith(".env") and not part.endswith(".example") for part in parts)
    ):
        raise ValueError(f"Unsafe template entry: {name}")
    return parts


def extract(archive, directory):
    directory.mkdir()
    with ZipFile(archive) as project:
        for entry in project.infolist():
            path = directory.joinpath(*safe_parts(entry))
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("xb") as target:
                target.write(project.read(entry))
            if (entry.external_attr >> 16) & 0o111:
                path.chmod(0o755)


if __name__ == "__main__":
    extract(sys.argv[1], Path(sys.argv[2]))
