export * as Vcs from "./vcs.js"

import { Schema } from "effect"
import { NonNegativeInt, optional } from "./schema.js"

export const Branch = Schema.Struct({
  current: optional(Schema.String),
  default: optional(Schema.String),
}).annotate({ identifier: "Vcs.Branch" })
export interface Branch extends Schema.Schema.Type<typeof Branch> {}

export const Info = Schema.Struct({
  provider: optional(Schema.String),
  branch: Branch,
}).annotate({ identifier: "Vcs.Info" })
export interface Info extends Schema.Schema.Type<typeof Info> {}

export const BranchList = Schema.Array(Schema.String).annotate({ identifier: "Vcs.BranchList" })
export type BranchList = typeof BranchList.Type

export const Base = Schema.Struct({
  name: Schema.String,
  ref: Schema.String,
  source: Schema.Literals(["reflog", "default"]),
}).annotate({ identifier: "Vcs.Base" })
export interface Base extends Schema.Schema.Type<typeof Base> {}

export const Mode = Schema.Literals(["working", "branch", "committed"]).annotate({ identifier: "Vcs.Mode" })
export type Mode = typeof Mode.Type

/** How a diff lists untracked files: one by one, or each untracked folder as one `dir/` entry. */
export const Untracked = Schema.Literals(["files", "folders"]).annotate({ identifier: "Vcs.Untracked" })
export type Untracked = typeof Untracked.Type

export const FileStatus = Schema.Struct({
  file: Schema.String,
  additions: NonNegativeInt,
  deletions: NonNegativeInt,
  status: Schema.Literals(["added", "deleted", "modified"]),
}).annotate({ identifier: "Vcs.FileStatus" })
export interface FileStatus extends Schema.Schema.Type<typeof FileStatus> {}

export const StageInput = Schema.Struct({
  files: optional(Schema.Array(Schema.String)),
}).annotate({ identifier: "Vcs.StageInput" })
export interface StageInput extends Schema.Schema.Type<typeof StageInput> {}

export const CommitInput = Schema.Struct({
  message: Schema.String,
}).annotate({ identifier: "Vcs.CommitInput" })
export interface CommitInput extends Schema.Schema.Type<typeof CommitInput> {}

export const PushPullInput = Schema.Struct({
  remote: optional(Schema.String),
  branch: optional(Schema.String),
}).annotate({ identifier: "Vcs.PushPullInput" })
export interface PushPullInput extends Schema.Schema.Type<typeof PushPullInput> {}

export const ActionResult = Schema.Struct({
  success: Schema.Boolean,
  output: optional(Schema.String),
}).annotate({ identifier: "Vcs.ActionResult" })
export interface ActionResult extends Schema.Schema.Type<typeof ActionResult> {}

export const LogEntry = Schema.Struct({
  hash: Schema.String,
  message: Schema.String,
}).annotate({ identifier: "Vcs.LogEntry" })
export interface LogEntry extends Schema.Schema.Type<typeof LogEntry> {}
