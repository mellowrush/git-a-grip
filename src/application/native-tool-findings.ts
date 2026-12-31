import type { NativeTools, VersionedTool } from '#application/discover-native-tools.js';
import type { Finding } from '#domain/finding.js';
import { VERSION_FLOOR, type Capability } from '#domain/native-tools.js';

const LABEL = { git: 'Git', ssh: 'OpenSSH' } as const;
const FLOOR_TEXT = {
  git: VERSION_FLOOR.git.join('.'),
  ssh: `${String(VERSION_FLOOR.ssh[0])}.${String(VERSION_FLOOR.ssh[1])}p${String(VERSION_FLOOR.ssh[2])}`,
} as const;

export function nativeToolFindings(tools: NativeTools): readonly Finding[] {
  return [
    ...(tools.git ? versionFindings('git', tools.git) : [gitNotFound]),
    ...(tools.ssh ? versionFindings('ssh', tools.ssh) : [sshNotFound]),
    ...(tools.sshKeygen ? [] : [sshKeygenNotFound]),
    ...tools.capabilities.flatMap(capabilityFindings),
  ];
}

const gitNotFound: Finding = {
  id: 'git.not-found',
  severity: 'FAIL',
  scope: 'git',
  explanation: 'No Git executable was found on PATH.',
  impact: 'Git configuration cannot be inspected or changed.',
  evidence: [],
  suggestion: 'Install Git and make sure it is on PATH.',
  verification: 'failed',
};

const sshNotFound: Finding = {
  id: 'ssh.not-found',
  severity: 'WARN',
  scope: 'ssh',
  explanation: 'No SSH client was found on PATH.',
  impact: 'SSH authentication cannot be inspected or set up. Git-only identities still work.',
  evidence: [],
  suggestion: 'Install OpenSSH if you use SSH remotes.',
  verification: 'failed',
};

const sshKeygenNotFound: Finding = {
  id: 'ssh-keygen.not-found',
  severity: 'WARN',
  scope: 'ssh-keygen',
  explanation: 'ssh-keygen was not found on PATH.',
  impact: 'SSH keys cannot be generated and SSH commit signing cannot be verified.',
  evidence: [],
  suggestion: 'Install OpenSSH if you use SSH keys or SSH signing.',
  verification: 'failed',
};

function versionFindings(name: 'git' | 'ssh', tool: VersionedTool): readonly Finding[] {
  if (tool.meetsFloor) return [];
  const common = {
    severity: 'WARN',
    scope: name,
    impact: 'Inspection continues, but changes are refused.',
    evidence: [tool.path, tool.versionText],
    suggestion: `Use ${LABEL[name]} ${FLOOR_TEXT[name]} or later.`,
  } as const;
  if (tool.version === undefined) {
    return [
      {
        ...common,
        id: `${name}.version-unknown`,
        explanation: `The ${LABEL[name]} version could not be determined.`,
        verification: 'unknown',
      },
    ];
  }
  return [
    {
      ...common,
      id: `${name}.version-untested`,
      explanation: `This ${LABEL[name]} version is older than any tested version.`,
      verification: 'failed',
    },
  ];
}

function capabilityFindings({ id, status, evidence }: Capability): readonly Finding[] {
  if (status === 'supported') return [];
  const name = id.startsWith('git.') ? 'git' : 'ssh';
  const common = {
    severity: 'WARN',
    scope: id,
    impact: 'Features that depend on this capability are unavailable.',
    evidence: [evidence],
    suggestion: `Check the ${LABEL[name]} installation, or use a newer version.`,
  } as const;
  return status === 'unsupported'
    ? [
        {
          ...common,
          id: `${name}.capability-missing`,
          explanation: `${LABEL[name]} does not provide ${id} as required.`,
          verification: 'failed',
        },
      ]
    : [
        {
          ...common,
          id: `${name}.capability-unknown`,
          explanation: `Support for ${id} could not be established.`,
          verification: 'unknown',
        },
      ];
}
