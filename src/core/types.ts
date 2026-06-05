export type MansaTarget = "opencode" | "codex";
export type MansaTargetSelection = MansaTarget | "both";
export type MansaPackId = "rtk" | "caveman" | "superpowers" | "hallmark";
export type TokenReducerId = "rtk" | "caveman";

export type MansaConfig = {
  version: 1;
  targets: MansaTarget[];
  packs: MansaPackId[];
  tokenReducers: TokenReducerId[];
  skillRoot: ".agents/skills";
  stateFiles: {
    config: "mansa.config.json";
    lock: "mansa.lock.json";
  };
  installModes: Record<MansaPackId, string>;
  options: {
    overwriteUnmanaged: false;
    writeToolLocalSkills: false;
    useSymlinks: false;
  };
};

export type LockManagedKind = "file" | "patch";

export type LockFileEntry = {
  path: string;
  managed: LockManagedKind;
  sha256: string;
};

export type LockManagedBlock = {
  path: string;
  start: string;
  end: string;
  sha256: string;
};

export type MansaLockfile = {
  version: 1;
  generatedAt: string;
  projectRoot: string;
  skillRoot: ".agents/skills";
  targets: {
    opencode: { enabled: boolean; files: LockFileEntry[] };
    codex: { enabled: boolean; files: LockFileEntry[] };
  };
  packs: {
    superpowers?: PackLockState;
    hallmark?: PackLockState;
  };
  tokenReducers: {
    rtk?: TokenReducerLockState;
    caveman?: TokenReducerLockState;
  };
  managedBlocks: LockManagedBlock[];
};

export type PackLockState = {
  source: {
    repo: string;
    ref: string;
    sourcePath: string;
    mode: string;
  };
  skills?: string[];
  files: LockFileEntry[];
};

export type TokenReducerLockState = {
  enabled: boolean;
  scope: Array<"global" | "project">;
  proofCommands: string[];
};

export type Operation =
  | {
      type: "writeFile";
      path: string;
      content: string;
      owner: OperationOwner;
      managed: LockManagedKind;
      description: string;
    }
  | {
      type: "patchManagedBlock";
      path: string;
      start: string;
      end: string;
      content: string;
      owner: OperationOwner;
      description: string;
    }
  | {
      type: "deleteFile";
      path: string;
      expectedSha256: string;
      description: string;
    }
  | {
      type: "nativeCommand";
      command: string;
      args: string[];
      requiresApproval: true;
      description: string;
    };

export type OperationOwner =
  | { kind: "target"; target: MansaTarget }
  | { kind: "pack"; pack: Extract<MansaPackId, "superpowers" | "hallmark"> }
  | { kind: "tokenReducer"; tokenReducer: TokenReducerId }
  | { kind: "state" };

export type OperationPlan = {
  config: MansaConfig;
  operations: Operation[];
  scope?: {
    rtk?: Array<"global" | "project">;
    caveman?: Array<"global" | "project">;
  };
};

export type OperationPreview = {
  path: string;
  action: "create" | "update" | "unchanged" | "delete" | "blocked" | "native-command";
  description: string;
};

export type DoctorResult = {
  ok: boolean;
  warnings: string[];
  errors: string[];
};

export type MansaContext = {
  rootDir: string;
  target: MansaTargetSelection;
  packs: MansaPackId[];
  tokenReducers: TokenReducerId[];
  yes: boolean;
  dryRun: boolean;
};

export type MansaPack = {
  id: MansaPackId;
  scope: Array<"global" | "project">;
  targets: Array<MansaTarget | "shared">;
  detect(ctx: MansaContext): Promise<DoctorResult>;
  validateSource(ctx: MansaContext): Promise<DoctorResult>;
  plan(ctx: MansaContext): Promise<Operation[]>;
  apply(ctx: MansaContext, plan: OperationPlan): Promise<void>;
  remove(ctx: MansaContext, plan: OperationPlan): Promise<void>;
  doctor(ctx: MansaContext): Promise<DoctorResult>;
};
