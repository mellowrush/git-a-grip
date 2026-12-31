"""Loopback-only experiment for ADR 0007 active SSH test evidence.

Starts an unprivileged sshd on 127.0.0.1 with synthetic host/user keys in a
disposable root, then observes client verbose output and exit codes for:
accepted key, rejected key, unknown host key, and authenticated session whose
remote command exits nonzero. No agent, user config, real keys or external
network. Native tooling handles private keys; this script reads only .pub files.
"""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main():
    ssh = shutil.which("ssh")
    keygen = shutil.which("ssh-keygen")
    sshd = shutil.which("sshd") or next(
        (p for p in ("/usr/sbin/sshd", "/usr/bin/sshd") if Path(p).exists()), None)
    if not (ssh and keygen and sshd):
        raise RuntimeError("ssh, ssh-keygen and sshd are required")
    user = os.environ.get("USER") or subprocess.run(
        ["id", "-un"], capture_output=True, text=True, check=True).stdout.strip()
    with tempfile.TemporaryDirectory(prefix="git-a-grip-ssh-probe-") as temporary:
        root = Path(temporary).resolve()
        root.chmod(0o700)
        home = root / "home"
        home.mkdir(mode=0o700)
        env = {"PATH": os.environ["PATH"], "HOME": str(home), "LC_ALL": "C", "USER": user}

        def keypair(name):
            path = root / name
            subprocess.run([keygen, "-q", "-t", "ed25519", "-N", "", "-C", name, "-f", str(path)],
                           env=env, check=True, timeout=20)
            return path

        host_key = keypair("host_key")
        good = keypair("good_key")
        bad = keypair("bad_key")
        authorized = root / "authorized_keys"
        authorized.write_text((root / "good_key.pub").read_text())
        authorized.chmod(0o600)
        port = free_port()
        config = root / "sshd_config"
        config.write_text("\n".join([
            "ListenAddress 127.0.0.1", "Port " + str(port),
            "HostKey " + str(host_key), "PidFile none",
            "AuthorizedKeysFile " + str(authorized),
            "PasswordAuthentication no", "KbdInteractiveAuthentication no",
            "PubkeyAuthentication yes", "UsePAM no", "StrictModes no",
            "AllowUsers " + user, "LogLevel ERROR", "",
        ]))
        host_pub = (root / "host_key.pub").read_text().split()
        known = root / "known_hosts"
        known.write_text("[127.0.0.1]:" + str(port) + " " + host_pub[0] + " " + host_pub[1] + "\n")
        empty_known = root / "empty_known_hosts"
        empty_known.write_text("")
        server = subprocess.Popen([sshd, "-D", "-e", "-f", str(config)], env=env,
                                  stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
        observations = []
        try:
            deadline = time.time() + 10
            while time.time() < deadline:
                try:
                    socket.create_connection(("127.0.0.1", port), timeout=0.5).close()
                    break
                except OSError:
                    if server.poll() is not None:
                        raise RuntimeError("sshd exited: " + server.stderr.read()[:300])
                    time.sleep(0.1)

            def client(key, known_hosts, command):
                result = subprocess.run([
                    ssh, "-v", "-F", "/dev/null", "-i", str(key),
                    "-o", "IdentitiesOnly=yes", "-o", "IdentityAgent=none",
                    "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes",
                    "-o", "UserKnownHostsFile=" + str(known_hosts),
                    "-o", "GlobalKnownHostsFile=/dev/null",
                    "-p", str(port), user + "@127.0.0.1", command,
                ], env=env, capture_output=True, text=True, timeout=15, check=False)
                lines = [line for line in result.stderr.splitlines()
                         if "Authenticated to" in line or "Server accepts key" in line
                         or "Permission denied" in line or "Host key verification failed" in line
                         or "No ED25519 host key is known" in line]
                return {"exitCode": result.returncode,
                        "evidence": [line.replace(str(root), "<TMP>").replace(user, "<USER>")
                                     for line in lines]}

            for name, key, known_hosts, command in [
                ("accepted key, remote exit 0", good, known, "true"),
                ("accepted key, remote exit 1", good, known, "exit 1"),
                ("rejected key", bad, known, "true"),
                ("unknown host key", good, empty_known, "true"),
            ]:
                observations.append({"experiment": name, **client(key, known_hosts, command)})
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
        version = subprocess.run([ssh, "-V"], capture_output=True, text=True).stderr.strip()
        print(json.dumps({"ssh": version, "observations": observations}, indent=2))


if __name__ == "__main__":
    main()
