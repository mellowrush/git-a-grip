"""Run Phase 0 probes in the already-present reviewed local Linux image.

No pulls, network, host home mounts, or dependency installation. Requires Docker.
The immutable image ID deliberately limits this runner to the observed fixture.
"""

import json
from pathlib import Path
import shutil
import subprocess
import uuid


IMAGE = "sha256:08cb9e4a747055943ab6e7d9c3940c1a622cd032e7bf2f0c63cf9afcb080158a"
CONTAINER_PYTHON = "/opt/hermes/.venv/bin/python3"


def main():
    docker = shutil.which("docker")
    if docker is None:
        raise RuntimeError("Docker and the recorded local image are required")
    probes = Path(__file__).resolve().parent
    if "," in str(probes):
        raise RuntimeError("Docker bind-mount paths containing commas are unsupported")
    name = "git-a-grip-phase0-" + uuid.uuid4().hex
    collector = """
import json, subprocess, sys
commands = [
    [sys.executable, '/probes/probe.py'],
    [sys.executable, '/probes/path-probe.py'],
    [sys.executable, '/probes/safety-probe.py'],
    ['node', '/probes/node-probe.mjs'],
]
results = []
for command in commands:
    result = subprocess.run(command, capture_output=True, text=True, timeout=120)
    results.append({
        'command': command, 'exitCode': result.returncode,
        'stdout': json.loads(result.stdout) if result.returncode == 0 else result.stdout,
        'stderr': result.stderr,
    })
print(json.dumps(results, indent=2))
sys.exit(1 if any(result['exitCode'] for result in results) else 0)
"""
    command = [
        docker, "run", "--pull=never", "--rm", "--name", name,
        "--network", "none", "--read-only",
        "--tmpfs", "/tmp:rw,exec,nosuid,size=64m",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--user", "65534:65534", "--mount",
        "type=bind,source=" + str(probes) + ",target=/probes,readonly",
        "--entrypoint", CONTAINER_PYTHON, IMAGE, "-c", collector,
    ]
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=510)
    except (subprocess.TimeoutExpired, KeyboardInterrupt):
        # Remove only this run's named disposable container if the client stopped.
        subprocess.run([docker, "rm", "--force", name], timeout=30, check=False)
        raise
    print(json.dumps({
        "image": IMAGE, "exitCode": result.returncode,
        "runs": json.loads(result.stdout) if result.stdout else [],
        "stderr": result.stderr,
    }, indent=2))
    raise SystemExit(result.returncode)


if __name__ == "__main__":
    main()
