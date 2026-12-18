import { FileDiff } from "@opencode/schema/file-diff"
import { Location } from "@opencode/schema/location"
import { NonNegativeInt, PositiveInt, optional } from "@opencode/schema/schema"
import { Vcs } from "@opencode/schema/vcs"
import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema, OpenApi } from "effect/http-api"
import { LocationQuery, locationQueryOpenApi } from "./location.js"
import { ConflictError, InvalidRequestError, ServiceUnavailableError } from "../errors.js"

const InitQuery = Schema.Struct({
  ...LocationQuery.fields,
  provider: Schema.optional(Schema.String).annotateKey({ description: "VCS provider to initialize. Defaults to git." }),
})

export class VcsInitNotSupportedError extends Schema.TaggedError<VcsInitNotSupportedError>()(
  "VcsInitNotSupportedError",
  { providerID: Schema.String, message: Schema.String },
  { httpApiStatus: 501 },
) {}

const BranchesQuery = Schema.Struct({
  ...LocationQuery.fields,
  search: Schema.optional(Schema.String),
  limit: Schema.NumberFromString.pipe(Schema.decodeTo(PositiveInt), Schema.optional),
})

const LogCount = Schema.NumberFromString.pipe(Schema.decodeTo(PositiveInt), Schema.optional)
const LogQuery = Schema.Struct({ ...LocationQuery.fields, count: LogCount })

// Original extension clients use a flat directory query or x-opencode-directory
// and read the result directly, without the new location envelope.
const LegacyQuery = Schema.Struct({ directory: Schema.optional(Schema.String) })
const LegacyLogQuery = Schema.Struct({ ...LegacyQuery.fields, count: LogCount })

const DiffQuery = Schema.Struct({
  ...LocationQuery.fields,
  mode: Vcs.Mode,
  base: optional(Schema.String),
  context: Schema.NumberFromString.pipe(Schema.decodeTo(NonNegativeInt), Schema.optional),
  untracked: optional(Vcs.Untracked),
})

export const VcsGroup = HttpApiGroup.make("server.vcs")
  .add(
    HttpApiEndpoint.post("vcs.init", "/api/vcs/init", {
      query: InitQuery,
      success: HttpApiSchema.NoContent,
      error: [ConflictError, InvalidRequestError, VcsInitNotSupportedError, ServiceUnavailableError],
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.init",
          summary: "Initialize VCS repository",
          description:
            "Initialize a repository using the selected VCS provider in a markerless project's directory and refresh its location services. Omitting provider defaults to git; built-in git and hg providers support initialization. An unknown provider returns 400; a registered provider without init returns 501.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.get", "/api/vcs", {
      query: LocationQuery,
      success: Location.response(Vcs.Info),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.get",
          summary: "VCS info",
          description: "Get current and default branch information for the requested location.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.base", "/api/vcs/base", {
      query: LocationQuery,
      success: Location.response(Schema.NullOr(Vcs.Base)),
      error: ServiceUnavailableError,
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.base",
          summary: "VCS review base",
          description:
            "Infer a local review base from named branch creation history, or the repository default only when currently on that branch. Returns null before the first commit or when the provider lacks base metadata; ambiguous Git history requires an explicit base on diff requests.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.status", "/api/vcs/status", {
      query: LocationQuery,
      success: Location.response(Schema.Array(Vcs.FileStatus)),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.status",
          summary: "VCS status",
          description: "List uncommitted working-copy changes relative to the requested location.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.branch.list", "/api/vcs/branch", {
      query: BranchesQuery,
      success: Location.response(Vcs.BranchList),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.branch.list",
          summary: "VCS branches",
          description: "List local and remote branches available at the requested location.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.diff", "/api/vcs/diff", {
      query: DiffQuery,
      success: Location.response(Schema.Array(FileDiff.Info)),
      error: ServiceUnavailableError,
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.diff",
          summary: "VCS diff",
          description:
            "Diff HEAD to the working copy (working), the base merge-base to the working copy (branch), or the base merge-base to HEAD (committed). Omitting base preserves repository-default comparison; supplying it overrides the comparison without saving it.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.stage", "/api/vcs/stage", {
      query: LocationQuery,
      payload: Vcs.StageInput,
      success: Location.response(Vcs.ActionResult),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.stage",
          summary: "Git stage",
          description: "Stage files relative to the location; omit files to stage the directory.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.unstage", "/api/vcs/unstage", {
      query: LocationQuery,
      payload: Vcs.StageInput,
      success: Location.response(Vcs.ActionResult),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.unstage",
          summary: "Git unstage",
          description: "Unstage files without modifying the working tree.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.commit", "/api/vcs/commit", {
      query: LocationQuery,
      payload: Vcs.CommitInput,
      success: Location.response(Vcs.ActionResult),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.commit",
          summary: "Git commit",
          description: "Commit the staged changes with a message.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.push", "/api/vcs/push", {
      query: LocationQuery,
      payload: Vcs.PushPullInput,
      success: Location.response(Vcs.ActionResult),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.push",
          summary: "Git push",
          description: "Push one local branch to the same branch on a configured remote.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.pull", "/api/vcs/pull", {
      query: LocationQuery,
      payload: Vcs.PushPullInput,
      success: Location.response(Vcs.ActionResult),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.pull",
          summary: "Git pull",
          description: "Fast-forward from a branch on a configured remote.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("vcs.log", "/api/vcs/log", {
      query: LogQuery,
      success: Location.response(Schema.Array(Vcs.LogEntry)),
    })
      .annotateMerge(locationQueryOpenApi)
      .annotateMerge(
        OpenApi.annotations({
          identifier: "vcs.log",
          summary: "Git log",
          description: "List recent commits for the location (default 10, maximum 100).",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.post("vcs.legacy.stage", "/vcs/stage", {
      query: LegacyQuery,
      payload: Vcs.StageInput,
      success: Vcs.ActionResult,
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.stage", summary: "Legacy Git stage" })),
  )
  .add(
    HttpApiEndpoint.post("vcs.legacy.unstage", "/vcs/unstage", {
      query: LegacyQuery,
      payload: Vcs.StageInput,
      success: Vcs.ActionResult,
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.unstage", summary: "Legacy Git unstage" })),
  )
  .add(
    HttpApiEndpoint.post("vcs.legacy.commit", "/vcs/commit", {
      query: LegacyQuery,
      payload: Vcs.CommitInput,
      success: Vcs.ActionResult,
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.commit", summary: "Legacy Git commit" })),
  )
  .add(
    HttpApiEndpoint.post("vcs.legacy.push", "/vcs/push", {
      query: LegacyQuery,
      payload: Vcs.PushPullInput,
      success: Vcs.ActionResult,
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.push", summary: "Legacy Git push" })),
  )
  .add(
    HttpApiEndpoint.post("vcs.legacy.pull", "/vcs/pull", {
      query: LegacyQuery,
      payload: Vcs.PushPullInput,
      success: Vcs.ActionResult,
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.pull", summary: "Legacy Git pull" })),
  )
  .add(
    HttpApiEndpoint.get("vcs.legacy.log", "/vcs/log", {
      query: LegacyLogQuery,
      success: Schema.Array(Vcs.LogEntry),
    }).annotateMerge(OpenApi.annotations({ identifier: "vcs.legacy.log", summary: "Legacy Git log" })),
  )
  .annotateMerge(
    OpenApi.annotations({
      title: "vcs",
      description: "Location-scoped version control routes.",
    }),
  )
