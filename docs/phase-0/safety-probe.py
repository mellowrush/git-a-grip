"""Offline Phase 0 safety evidence, not application code or acceptance tests.

Only trusted generated directives execute. No transport, agent, or real config.
Run with Python 3 and native Git/OpenSSH on a POSIX host. Windows is unvalidated.
"""

import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile


def main():
    executables = {name: shutil.which(name) for name in ("git", "ssh")}
    if not all(executables.values()):
        raise RuntimeError("Native Git and SSH are required")
    with tempfile.TemporaryDirectory(prefix="git-a-grip-safety-") as temporary:
        root = Path(temporary).resolve()
        root.chmod(0o700)
        home = root / "home"
        home.mkdir(mode=0o700)
        global_config = root / "global"
        global_config.write_text("")
        global_config.chmod(0o600)
        env = {
            "PATH": os.defpath, "HOME": str(home),
            "XDG_CONFIG_HOME": str(home / "xdg"),
            "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": str(global_config),
            "GIT_TERMINAL_PROMPT": "0", "LC_ALL": "C", "TZ": "UTC",
        }
        results = []

        def run(name, *args, extra=None):
            return subprocess.run(
                [executables[name], *map(str, args)], cwd=root,
                env=env | (extra or {}), capture_output=True, text=True, timeout=20,
                check=False,
            )

        def require(*args):
            result = run("git", *args)
            if result.returncode != 0:
                raise RuntimeError(result.stderr.replace(str(root), "<TMP>"))
            return result.stdout.strip()

        def check(name, passed, evidence):
            results.append({"experiment": name, "passed": bool(passed), "evidence": evidence})
            if not passed:
                raise AssertionError(results[-1])

        repo = root / "repo"
        require("init", repo)

        def git(*args, extra=None):
            return run("git", "-C", repo, *args, extra=extra)

        require("-C", repo, "config", "user.name", "Synthetic")
        require("-C", repo, "config", "user.email", "synthetic@example.invalid")
        require("-C", repo, "config", "user.useConfigOnly", "true")
        identity = git("var", "GIT_AUTHOR_IDENT", extra={
            "GIT_AUTHOR_NAME": "Environment", "GIT_AUTHOR_EMAIL": "env@example.invalid",
        })
        check("strict config does not defeat author environment",
              identity.returncode == 0 and identity.stdout.startswith("Environment <env@example.invalid>"),
              "useConfigOnly=true still permits explicit GIT_AUTHOR_* overrides")

        # Modern Git may skip fsmonitor when there is no index to refresh.
        (repo / "tracked").write_text("synthetic fixture\n")
        require("-C", repo, "add", "--", "tracked")

        # A controlled POSIX executable, not an interpolated shell command string.
        helper = root / "marker-helper"
        helper.write_text('#!/bin/sh\n: > "$0.marker"\nexit 0\n')
        helper.chmod(0o700)
        marker = root / "marker-helper.marker"
        require("-C", repo, "config", "core.fsmonitor", str(helper))
        require("-C", repo, "config", "core.fsmonitorHookVersion", "2")
        observed = git("config", "--null", "--show-origin", "--show-scope", "--list")
        check("config listing leaves synthetic fsmonitor dormant",
              observed.returncode == 0 and not marker.exists(),
              "narrow config enumeration did not execute configured helper in this fixture")
        observed = git("status", "--porcelain")
        check("status executes configured fsmonitor in default hooks context",
              observed.returncode == 0 and marker.exists(),
              "trusted generated helper created marker; status is not a safe generic inspection shortcut")
        marker.unlink()
        observed = git("-c", "core.hooksPath=" + str(root / "no-hooks"), "status", "--porcelain")
        check("status with absent hooksPath completes; helper execution observed separately",
              observed.returncode == 0,
              "configured fsmonitor executed=" + str(marker.exists()).lower()
              + "; this outcome is specific to the tested executable")
        if marker.exists():
            marker.unlink()
        require("-C", repo, "config", "--unset", "core.fsmonitor")
        require("-C", repo, "-c", "core.hooksPath=" + str(root / "no-hooks"),
                "-c", "commit.gpgSign=false", "commit", "--allow-empty", "-m", "synthetic")
        # Signing configuration can execute a program even when the commit fails.
        # Outcomes are read from the commit object, never inferred from exit codes.
        failing = root / "failing-helper"
        failing.write_text('#!/bin/sh\n: > "$0.marker"\nexit 1\n')
        failing.chmod(0o700)
        key_file = root / "synthetic.pub"
        key_file.write_text("ssh-ed25519 AAAA synthetic\n")
        for label, program, key in (
            ("helper exits 0 without signature, literal key", helper, "key::ssh-ed25519 AAAA"),
            ("helper exits 0 without signature, key file", helper, key_file),
            ("helper exits 1, literal key", failing, "key::ssh-ed25519 AAAA"),
            ("helper exits 1, key file", failing, key_file),
        ):
            ran = Path(str(program) + ".marker")
            before = require("-C", repo, "rev-parse", "HEAD")
            signed = git("-c", "core.hooksPath=" + str(root / "no-hooks"),
                         "-c", "gpg.format=ssh", "-c", "gpg.ssh.program=" + str(program),
                         "-c", "user.signingKey=" + str(key), "commit",
                         "--allow-empty", "-S", "-m", "synthetic failure")
            written = require("-C", repo, "rev-parse", "HEAD") != before
            headers = require("-C", repo, "cat-file", "commit", "HEAD").split("\n\n", 1)[0]
            has_signature = written and "\ngpgsig" in headers
            verified = git("verify-commit", "HEAD").returncode if written else None
            # Version-dependent exit codes are evidence; a signature here would be false.
            check("signing failure: " + label,
                  ran.exists() and not has_signature and verified != 0,
                  "program executed; no key was generated or read; commit exit="
                  + str(signed.returncode) + "; commit written=" + str(written).lower()
                  + "; gpgsig header=" + str(has_signature).lower()
                  + "; verify-commit exit=" + str(verified))
            ran.unlink()
        ssh_config = root / "ssh-config"
        # Deliberately reviewed fixture. OpenSSH itself invokes the generated helper.
        ssh_config.write_text('Match exec "' + str(helper) + '"\n User matched\n')
        ssh_config.chmod(0o600)
        observed = run("ssh", "-G", "-F", ssh_config, "-o", "BatchMode=yes",
                       "-o", "PermitLocalCommand=no", "-o", "ProxyCommand=none",
                       "-o", "KnownHostsCommand=none", "example.invalid")
        check("connection safety flags do not disable Match exec during -G",
              observed.returncode == 0 and marker.exists(),
              "BatchMode/PermitLocalCommand/ProxyCommand/KnownHostsCommand flags did not prevent marker")
        marker.unlink()
        ssh_config.write_text("Match final\n User finalpass\nHost *\n User firstpass\n")
        observed = run("ssh", "-G", "-F", ssh_config, "example.invalid")
        check("SSH final pass retains first obtained user",
              observed.returncode == 0 and "user firstpass\n" in observed.stdout,
              "projection must model multiple passes; dropping Match is not established equivalent")
        global_config.write_text(
            '[includeIf "unknown-probe:never"]\n path = ' + str(root / "absent") + '\n'
        )
        observed = git("config", "--includes", "--list")
        check("unknown Git include condition is silently ignored",
              observed.returncode == 0,
              "successful parsing alone is not evidence that an include capability is supported")
        print(json.dumps({
            "platform": platform.system(), "machine": platform.machine(),
            "git": require("--version"), "ssh": run("ssh", "-V").stderr.strip(),
            "results": results,
        }, indent=2))


if __name__ == "__main__":
    main()
