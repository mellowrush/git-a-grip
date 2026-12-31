"""Build Ubuntu LTS probe images, then run Phase 0 probes offline in them.

Network is used only during `docker build` (maintainer-approved 2026-12-15)
to pull ubuntu:<release> and install distribution git/openssh/python3.
Probe runs use --network none, read-only root, no capabilities, an
unprivileged user and only the Phase 0 directory mounted read-only.
Usage: python3 ubuntu-runner.py [--build]
"""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import uuid

RELEASES = ["22.04", "24.04"]
PROBES = ["probe.py", "path-probe.py", "safety-probe.py",
          "decision-probe.py", "ssh-auth-probe.py"]
DOCKERFILE = """FROM ubuntu:{release}
RUN apt-get update \\
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \\
    git openssh-client openssh-server python3 \\
 && rm -rf /var/lib/apt/lists/* \\
 && mkdir -p /run/sshd && chmod 0755 /run/sshd \\
 && useradd --create-home --shell /bin/sh --uid 10001 probe
"""


def tag(release):
    return "git-a-grip-phase0-ubuntu:" + release


def build(docker, release):
    subprocess.run([docker, "build", "--pull", "-t", tag(release), "-"],
                   input=DOCKERFILE.format(release=release), text=True,
                   check=True, timeout=900)


def run(docker, release, probes):
    name = "git-a-grip-phase0-" + uuid.uuid4().hex
    collector = (
        "import json, subprocess, sys\n"
        "results = []\n"
        "for probe in " + json.dumps(PROBES) + ":\n"
        "    r = subprocess.run([sys.executable, '/probes/' + probe],"
        " capture_output=True, text=True, timeout=120)\n"
        "    try:\n"
        "        out = json.loads(r.stdout)\n"
        "    except ValueError:\n"
        "        out = r.stdout\n"
        "    results.append({'probe': probe, 'exitCode': r.returncode,"
        " 'stdout': out, 'stderr': r.stderr[-2000:]})\n"
        "print(json.dumps(results))\n"
    )
    versions = ("git --version; ssh -V 2>&1; python3 --version; "
                "dpkg-query -W -f='${Package} ${Version}\\n' git openssh-client openssh-server")
    command = [
        docker, "run", "--pull=never", "--rm", "--name", name,
        "--network", "none", "--read-only",
        "--tmpfs", "/tmp:rw,exec,nosuid,size=64m",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--user", "10001:10001", "--env", "USER=probe", "--mount",
        "type=bind,source=" + str(probes) + ",target=/probes,readonly",
        "--entrypoint", "sh", tag(release), "-c",
        versions + "; echo '---JSON---'; python3 -c \"$0\"", collector,
    ]
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=600)
    except (subprocess.TimeoutExpired, KeyboardInterrupt):
        subprocess.run([docker, "rm", "--force", name], timeout=30, check=False)
        raise
    head, _, body = result.stdout.partition("---JSON---")
    image_id = subprocess.run([docker, "image", "inspect", "--format", "{{.Id}}", tag(release)],
                              capture_output=True, text=True, check=True).stdout.strip()
    return {"release": release, "image": image_id, "exitCode": result.returncode,
            "versions": head.strip().splitlines(),
            "runs": json.loads(body) if body.strip() else [],
            "stderr": result.stderr[-2000:]}


def main():
    docker = shutil.which("docker")
    if docker is None:
        raise RuntimeError("Docker is required")
    probes = Path(__file__).resolve().parent
    if "," in str(probes):
        raise RuntimeError("Docker bind-mount paths containing commas are unsupported")
    if "--build" in sys.argv:
        for release in RELEASES:
            build(docker, release)
    outputs = [run(docker, release, probes) for release in RELEASES]
    print(json.dumps(outputs, indent=2))
    failed = any(o["exitCode"] or any(r["exitCode"] for r in o["runs"]) for o in outputs)
    raise SystemExit(1 if failed else 0)


if __name__ == "__main__":
    main()
