/** Terms follow docs/CONTEXT.md. Keys are always references, never contents. */
export interface Person {
  readonly name: string;
  readonly email: string;
}

export type KeyReference =
  | { readonly kind: 'file'; readonly publicKeyPath: string }
  | { readonly kind: 'external'; readonly description: string };

export interface Authentication {
  readonly hostAlias?: string;
  readonly hostName: string;
  readonly user: string;
  readonly port?: number;
  readonly key: KeyReference;
}

export type Signing =
  | {
      readonly mode: 'ssh';
      readonly required: boolean;
      readonly key: KeyReference;
      readonly principals: readonly string[];
    }
  /** An existing mode the tool keeps but does not manage, such as GPG. */
  | { readonly mode: 'preserved'; readonly format: string };

export interface Identity {
  /** Stable; independent of the display name. */
  readonly id: string;
  readonly displayName: string;
  readonly author: Person;
  readonly committer?: Person;
  readonly authentication?: Authentication;
  readonly signing?: Signing;
  readonly preferences: Readonly<Record<string, string>>;
  readonly enabled: boolean;
}

export interface DirectoryRule {
  readonly identityId: string;
  /** As entered; for display only. */
  readonly lexicalPath: string;
  /** Absent while the directory does not exist (ADR 0004). */
  readonly physicalPath?: string;
  readonly caseSensitivity: 'sensitive' | 'insensitive' | 'unknown';
}

export interface RepositoryOverride {
  /** The repository's actual git directory; shared by all linked worktrees. */
  readonly anchorPath: string;
  readonly identityId: string;
}

export type FallbackPolicy =
  | { readonly kind: 'default-identity'; readonly identityId: string }
  | { readonly kind: 'strict' }
  | { readonly kind: 'external' };
