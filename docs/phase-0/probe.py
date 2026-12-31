"""Offline Phase 0 experiment; not application code. Python 3 + native Git/SSH.

Creates disposable keys, never reads private-key bytes. No network or agent.
Only the synthetic Match exec fixture may execute a command.
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


def main():
    executables = {name: shutil.which(name) for name in ('git', 'ssh', 'ssh-keygen')}
    assert all(executables.values()), executables
    with tempfile.TemporaryDirectory(prefix='git-identity-phase0-') as directory:
        root = Path(directory).resolve()
        directory = str(root)
        root.chmod(0o700)
        env = {'PATH': os.environ['PATH'], 'HOME': directory,
               'XDG_CONFIG_HOME': str(root / 'xdg'), 'GIT_CONFIG_NOSYSTEM': '1',
               'GIT_CONFIG_GLOBAL': str(root / 'global'), 'GIT_TERMINAL_PROMPT': '0',
               'LC_ALL': 'C', 'TZ': 'UTC'}
        results = []

        def run(name, *args, extra=None):
            return subprocess.run([executables[name], *map(str, args)], env=env | (extra or {}),
                                  cwd=root, capture_output=True, text=True, timeout=20)

        def write(name, value):
            path = root / name
            path.write_text(value)
            path.chmod(0o600)
            return path

        def check(name, condition, evidence):
            results.append({'experiment': name, 'passed': bool(condition), 'evidence': evidence})
            assert condition, results[-1]

        versions = {name: (run(name, '--version') if name == 'git' else run(name, '-V')).stderr.strip()
                    for name in ('git', 'ssh')}
        versions['git'] = run('git', '--version').stdout.strip()
        repo = root / 'parent' / 'nested' / 'repo'
        repo.mkdir(parents=True)
        assert run('git', 'init', repo).returncode == 0
        def git(*args, extra=None):
            return run('git', '-C', repo, *args, extra=extra)

        write('broad', '[user]\n name = Broad\n')
        write('narrow', '[user]\n name = Narrow\n')
        broad = f'[includeIf "gitdir:{root}/parent/"]\n path = {root}/broad\n'
        narrow = f'[includeIf "gitdir:{root}/parent/nested/"]\n path = {root}/narrow\n'
        base = '[user]\n name = Default\n email = author@example.invalid\n'
        write('global', base + broad + narrow)
        check('nested includes ordered broad then narrow', git('config', 'user.name').stdout.strip() == 'Narrow',
              git('config', '--show-origin', '--show-scope', '--get-all', 'user.name').stdout.replace(directory, '<TMP>'))
        write('global', base + narrow + broad)
        check('specificity is not native precedence', git('config', 'user.name').stdout.strip() == 'Broad', 'reverse order selects Broad')
        assert git('config', 'user.name', 'Local').returncode == 0
        check('local then command then environment config precedence',
              git('config', 'user.name').stdout.strip() == 'Local' and
              git('-c', 'user.name=Command', 'config', 'user.name', extra={
                  'GIT_CONFIG_COUNT': '1', 'GIT_CONFIG_KEY_0': 'user.name', 'GIT_CONFIG_VALUE_0': 'Env'}).stdout.strip() == 'Command',
              'local=Local; -c overrides GIT_CONFIG_COUNT=Env')
        assert git('config', 'committer.name', 'Committer').returncode == 0
        assert git('config', 'committer.email', 'committer@example.invalid').returncode == 0
        check('persistent committer config', git('var', 'GIT_COMMITTER_IDENT').stdout.startswith('Committer <committer@example.invalid>'), 'committer.name/email supported')
        check('environment overrides persistent committer', git('var', 'GIT_COMMITTER_IDENT', extra={'GIT_COMMITTER_NAME': 'Env'}).stdout.startswith('Env <'), 'GIT_COMMITTER_NAME wins')
        write('global', '[user]\n useConfigOnly = true\n')
        assert git('config', '--unset', 'user.name').returncode == 0
        check('strict missing author fails', git('var', 'GIT_AUTHOR_IDENT').returncode != 0, 'useConfigOnly prevents missing identity fallback')
        write('old-ignore', '*.old\n')
        write('new-ignore', '*.new\n')
        write('global', base + f'[core]\n excludesFile = {root}/old-ignore\n excludesFile = {root}/new-ignore\n')
        check('excludesFile scalar', git('check-ignore', 'a.old').returncode == 1 and git('check-ignore', 'a.new').returncode == 0, 'only a.new ignored')

        # Native tools alone create/use the disposable unencrypted private key.
        key = root / 'disposable-key'
        assert run('ssh-keygen', '-q', '-t', 'ed25519', '-N', '', '-f', key).returncode == 0
        public = (root / 'disposable-key.pub').read_text().split()
        trust = write('allowed', 'author@example.invalid ' + ' '.join(public[:2]) + '\n')
        for setting, value in [('gpg.format', 'ssh'), ('user.signingKey', str(key)),
                               ('gpg.ssh.allowedSignersFile', str(trust))]:
            assert git('config', setting, value).returncode == 0
        commit = git('-c', 'core.hooksPath=' + str(root / 'no-hooks'), 'commit', '--allow-empty', '-S', '-m', 'synthetic probe')
        check('SSH signed commit with file key', commit.returncode == 0, 'isolated empty commit, no hooks or agent')
        check('trusted signature', git('verify-commit', 'HEAD').returncode == 0, 'allowed principal succeeds')
        write('allowed', '')
        failed = git('verify-commit', 'HEAD')
        check('valid signature without trust fails verification', failed.returncode != 0 and 'Good' in failed.stderr, failed.stderr.replace(directory, '<TMP>').strip())
        write('allowed', 'other@example.invalid ' + ' '.join(public[:2]) + '\n')
        check('trust principal need not equal commit email', git('verify-commit', 'HEAD').returncode == 0,
              'same key trusted as other@example.invalid still verifies; identity binding is a separate policy')
        write('allowed', 'author@example.invalid namespaces="file" ' + ' '.join(public[:2]) + '\n')
        check('allowed signer namespace restricts Git trust', git('verify-commit', 'HEAD').returncode != 0,
              'file namespace does not authorize git namespace')
        write('allowed', 'author@example.invalid ' + ' '.join(public[:2]) + '\n')
        write('revoked', ' '.join(public[:2]) + '\n')
        check('revoked signing key rejected', git('-c', f'gpg.ssh.revocationFile={root}/revoked',
              'verify-commit', 'HEAD').returncode != 0, 'public-key revocation file rejects otherwise trusted key')
        write('empty-trust', '')
        check('allowedSignersFile is scalar', git('-c', f'gpg.ssh.allowedSignersFile={root}/empty-trust',
              'verify-commit', 'HEAD').returncode != 0, 'command-scope empty trust replaces local trust, not additive')
        second_key = root / 'second-disposable-key'
        assert run('ssh-keygen', '-q', '-t', 'ed25519', '-N', '', '-f', second_key).returncode == 0
        second_public = (root / 'second-disposable-key.pub').read_text().split()
        first_entry = 'author@example.invalid ' + ' '.join(public[:2]) + '\n'
        second_entry = 'second@example.invalid ' + ' '.join(second_public[:2]) + '\n'
        write('allowed', first_entry + second_entry)
        check('merged trust preserves original key', git('verify-commit', 'HEAD').returncode == 0,
              'original signature remains trusted after adding second public key')
        second_commit = git('-c', 'core.hooksPath=' + str(root / 'no-hooks'), '-c',
                            f'user.signingKey={second_key}', 'commit', '--allow-empty', '-S', '-m', 'second synthetic probe')
        check('merged trust accepts added key', second_commit.returncode == 0 and git('verify-commit', 'HEAD').returncode == 0,
              'second key signs and verifies without replacing original trust')
        write('allowed', second_entry)
        check('replacement trust loses original key', git('verify-commit', 'HEAD~1').returncode != 0,
              'second-key-only migration breaks historical first-key verification')
        write('allowed', first_entry + second_entry)

        # Include parsing/precedence with entirely generated files.
        (root / 'includes').mkdir()
        write('includes/leaf', '[probe]\n value = leaf\n')
        outer = write('includes/outer', '[include]\n path = leaf\n[probe]\n value = outer\n')
        check('relative includes resolved against including file',
              run('git', 'config', '--file', outer, '--includes', '--get-all', 'probe.value').stdout.splitlines() == ['leaf', 'outer'],
              'relative leaf read first, outer assignment follows')
        check('explicit config file does not expand includes by default',
              run('git', 'config', '--file', outer, '--get-all', 'probe.value').stdout.splitlines() == ['outer'],
              '--file requires --includes for expansion')
        recursive = write('recursive', '[include]\n path = recursive\n')
        check('include recursion fails rather than resolving',
              run('git', 'config', '--file', recursive, '--includes', '--list').returncode != 0,
              'native nonzero exit; bounded by subprocess timeout')
        malformed = write('malformed', '[broken\n')
        check('malformed config rejected', run('git', 'config', '--file', malformed, '--list').returncode != 0,
              'native nonzero exit')
        missing = write('missing-include', '[include]\n path = absent\n[probe]\n value = kept\n')
        check('missing include silently skipped', run('git', 'config', '--file', missing, '--includes',
              '--get', 'probe.value').stdout.strip() == 'kept', 'missing file does not imply native config failure')
        escaped_value = 'space # ; " quote \\ backslash\nsecond line $(touch never-executed)'
        escaped_file = root / 'escaped-config'
        assert run('git', 'config', '--file', escaped_file, 'probe.value', escaped_value).returncode == 0
        check('native config escaping and NUL retrieval roundtrip',
              run('git', 'config', '--file', escaped_file, '--null', '--get', 'probe.value').stdout == escaped_value + '\0',
              'spaces, punctuation, backslash, newline and literal shell syntax preserved as data')
        unicode_repo = root / 'space ș' / 'repository'
        unicode_repo.mkdir(parents=True)
        assert run('git', 'init', unicode_repo).returncode == 0
        write('global', base + f'[includeIf "gitdir:{unicode_repo}/"]\n path = {root}/narrow\n')
        check('space and Unicode directory include', run('git', '-C', unicode_repo, 'config', 'user.name').stdout.strip() == 'Narrow',
              'literal space and Unicode in conditional section match generated gitdir')

        # These worktree operations only affect the disposable repository.
        write('global', base)
        assert git('config', 'commit.gpgSign', 'false').returncode == 0
        linked = root / 'linked-checkout'
        assert git('worktree', 'add', '-b', 'probe-linked', linked).returncode == 0
        checkout_rule = f'[includeIf "gitdir:{linked}/"]\n path = {root}/narrow\n'
        write('global', base + checkout_rule)
        value = run('git', '-C', linked, 'config', 'user.name')
        check('linked checkout path does not match gitdir rule', value.stdout.strip() == 'Default',
              'linked worktree gitdir resides under primary repository .git/worktrees')
        linked_gitdir = run('git', '-C', linked, 'rev-parse', '--absolute-git-dir').stdout.strip()
        write('global', base + f'[includeIf "gitdir:{linked_gitdir}"]\n path = {root}/narrow\n')
        check('linked worktree actual gitdir matches', run('git', '-C', linked, 'config', 'user.name').stdout.strip() == 'Narrow',
              'matching actual gitdir selects Narrow')
        write('global', base)
        assert git('config', 'extensions.worktreeConfig', 'true').returncode == 0
        assert run('git', '-C', linked, 'config', '--worktree', 'user.name', 'Worktree').returncode == 0
        check('worktree scope overrides shared local',
              run('git', '-C', linked, 'config', 'user.name').stdout.strip() == 'Worktree' and
              git('config', 'user.name').stdout.strip() == 'Default',
              'worktree override applies only in linked checkout; primary retains Default')
        symlink = root / 'repo-link'
        symlink.symlink_to(repo, target_is_directory=True)
        write('global', base + broad + narrow)
        check('symlinked checkout still matches physical gitdir',
              run('git', '-C', symlink, 'config', 'user.name').stdout.strip() == 'Narrow',
              'physical-directory include works when invoked through symlink')
        write('global', base + f'[includeIf "gitdir/i:{str(repo).upper()}/"]\n path = {root}/narrow\n')
        check('gitdir/i matches case-insensitively', git('config', 'user.name').stdout.strip() == 'Narrow',
              'uppercase condition matches generated repository gitdir')
        write('global', base + f'[includeIf "gitdir:{str(repo).upper()}/"]\n path = {root}/narrow\n')
        check('gitdir is case-sensitive despite filesystem behavior', git('config', 'user.name').stdout.strip() == 'Default',
              'uppercase gitdir condition fails; use explicit case policy rather than filesystem assumption')

        write('old-ignore', '*.cache\n!important.cache\n')
        write('new-ignore', '*.cache\n')
        write('merged-ignore', '*.cache\n!important.cache\n*.cache\n')
        check('ignore concatenation can destroy preserved exceptions',
              git('-c', f'core.excludesFile={root}/old-ignore', 'check-ignore', 'important.cache').returncode == 1 and
              git('-c', f'core.excludesFile={root}/merged-ignore', 'check-ignore', 'important.cache').returncode == 0,
              'appending repeated broad pattern overrides earlier negation; byte preservation is insufficient')

        ssh_config = write('ssh-config', 'Host *\n User broad\n IdentityFile /synthetic/one\nHost alias\n User specific\n IdentityFile /synthetic/two\n HostName example.invalid\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'alias')
        check('SSH first value and additive IdentityFile', observed.returncode == 0 and 'user broad\n' in observed.stdout and
              'identityfile /synthetic/one\n' in observed.stdout and 'identityfile /synthetic/two\n' in observed.stdout,
              'User=broad; both IdentityFile entries present; no connection')
        marker = root / 'marker'
        # Trusted fixture only: demonstrates why arbitrary ssh -G is forbidden.
        write('ssh-config', f'Match exec "touch {marker}"\n User matched\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'example.invalid')
        check('ssh -G executes Match exec', observed.returncode == 0 and marker.exists(), 'synthetic local marker created, no network')
        included_marker = root / 'included-marker'
        write('ssh-exec-fragment', f'Match exec "touch {included_marker}"\n User included\n')
        write('ssh-config', f'Include {root}/ssh-exec-fragment\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'example.invalid')
        check('SSH executable directive hidden in Include also runs', observed.returncode == 0 and included_marker.exists(),
              'checking only top-level SSH config cannot establish safe evaluation')
        write('ssh-fragment', 'Host alias\n User fragment\n IdentityFile /synthetic/fragment\n')
        write('ssh-config', f'Include {root}/ssh-fragment\nHost *\n User fallback\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'alias')
        check('SSH included specific alias before fallback wins', observed.returncode == 0 and 'user fragment\n' in observed.stdout,
              'Include processed at its position')
        write('ssh-config', f'Host *\n User fallback\nInclude {root}/ssh-fragment\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'alias')
        check('SSH late Include does not override earlier user', observed.returncode == 0 and 'user fallback\n' in observed.stdout,
              'first obtained User wins across included file')
        proxy_marker = root / 'proxy-marker'
        write('ssh-config', f'Host alias\n HostName example.invalid\n ProxyCommand touch {proxy_marker}\n')
        observed = run('ssh', '-G', '-F', ssh_config, 'alias')
        check('ProxyCommand not executed by this ssh -G fixture', observed.returncode == 0 and not proxy_marker.exists(),
              'printed proxy configuration is not authentication evidence; Match exec remains unsafe')
        print(json.dumps({'platform': os.uname().sysname, 'versions': versions, 'results': results}, indent=2))


if __name__ == '__main__':
    main()
