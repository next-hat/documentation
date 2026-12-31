# Next Hat documentation

The documentation site uses Nextra 4, Next.js 16, and the shared [Next Hat UI](https://github.com/next-hat/next-hat-ui) theme in a pnpm workspace. Production is a static export served by nginx.

Start with [Next Hat Platform](apps/documentation/content/platform/index.mdx) for managed services or [open-source projects](apps/documentation/content/open-source/index.mdx) for Nanocl and Nitka. The [guides](apps/documentation/content/guides/index.mdx) connect several tools in one workflow. Read the [Nanocl 0.19 migration guide](apps/documentation/content/open-source/nanocl/migrate.mdx) before changing an existing cluster.

## Development

Use Node.js 26 and the pnpm version pinned in `package.json`. Node runs the TypeScript scripts and tests directly. Use explicit `.ts` extensions for imports in those scripts and keep their syntax compatible with Node's type stripping.

```sh
git clone --recurse-submodules https://github.com/next-hat/documentation.git
cd documentation
npm install --global pnpm@12.31.0
pnpm install --frozen-lockfile
pnpm dev
```

If Corepack is installed, you can use `corepack pnpm` in place of `pnpm` in these commands and skip the global installation. Check that `corepack pnpm --version` prints `12.31.0`. Older pnpm releases cannot parse the dependency overrides in this workspace.

For an existing checkout, initialize the UI submodule before installing dependencies.

```sh
git submodule update --init --recursive
```

The development site runs at `http://localhost:3000`.

## Workspace

- `apps/documentation` contains the Next.js application, Nextra layout, MDX components, and public assets.
- `apps/documentation/content` contains the documentation and guides. Each `_meta.ts` file defines navigation titles and ordering, checked against the Nextra navigation types.
- `packages/ui` is the shared Next Hat UI repository, pinned as a Git submodule.
- `scripts` contains the TypeScript checks for source files, translations and the static export.

Edit content in the application directory. Use the shared components and theme tokens from `packages/ui` for presentation. Keep documentation-specific styling in the application.

### Content layout

| Reader goal | Directory under `apps/documentation/content/` |
| --- | --- |
| Use the Console, connect a machine or manage a service | [platform/](apps/documentation/content/platform/index.mdx) |
| Install and operate a project on your own hosts | [open-source/](apps/documentation/content/open-source/index.mdx) followed by the project slug |
| Run a product-specific example | [open-source/nanocl/recipes/](apps/documentation/content/open-source/nanocl/recipes/index.mdx) for Nanocl |
| Complete a workflow spanning multiple tools | [guides/](apps/documentation/content/guides/index.mdx) |
| Look up a CLI command, schema or API | [Platform](apps/documentation/content/platform/references/index.mdx), [Nanocl](apps/documentation/content/open-source/nanocl/references/index.mdx) or [Nitka](apps/documentation/content/open-source/nitka/references/index.mdx) under each product’s own `references/` directory |

Keep English at the root and mirror the same filenames under `fr/`, `ru/`, `ja/` and `zh-Hans/`. When adding a project, add its folder and an `index.mdx` under `open-source/` in each language. Link to it from the project directory and include its slug in each parent `_meta.ts`. Preserve the same order, anchor IDs and code samples across languages. Localize internal links. The homepage uses `components/docs-home.tsx` and the interface dictionaries in `lib/translations`.

Each product has a `references/index.mdx`. Keep the product overview, installation, guides, troubleshooting and references together. A reader can switch products from the header. The sidebar, previous/next links and mobile navigation follow the current product. Use `guides/` for workflows that combine several products.

The [version map](apps/documentation/lib/documentation-routes.ts) lists stable [0.19.0](https://github.com/next-hat/nanocl/releases/tag/nanocl-0.19.0), previous [0.18.1](https://github.com/next-hat/nanocl/releases/tag/nanocl-0.18.1) and a pinned [Nightly build](https://github.com/next-hat/nanocl/releases/tag/nanocl-0.19.0-nightly). The selector keeps the language and falls back to the nearest available chapter. The shorter 0.18 and Nightly manuals cover installation, a first deployment and version-specific references. Archived HTTP specifications keep their own API versions.

### Updating the guides

- Write `Nanocl` for the product and `nanocl` for the command.
- Include prerequisites, a verification step, a failure symptom and cleanup for each [deployment recipe](apps/documentation/content/open-source/nanocl/recipes/index.mdx).
- Capture the Platform console with demo data. Store the shared PNGs in `public/img/platform/` and write localized alt text in each guide. Keep the expected screenshots in `scripts/verify-export.ts` in sync.
- Check the Nanocl CLI, daemon and controller versions separately in `lib/vars.ts`. When changing releases, update the channel, revision, archive hashes, daemon template and the matching [CI workflow](.github/workflows/recipes.yml). Compare the new release with the previous version before editing the version selector.
- Put shared Statefiles in `examples/` and register them in [lib/statefiles.ts](apps/documentation/lib/statefiles.ts). Add downloadable recipes to `recipeFiles` with the filename used in the shell commands. Each localized `StatefileBlock` uses that source for rendering, copying and the static download under `/downloads/nanocl/<version>/`.
- Copy the matching Nanocl release’s `bin/nanocld/specs/swagger.yaml` into `public/specs/nanocld/<major.minor>.yaml`. Use the product spelling above in descriptions and preserve the API contract. Add a versioned daemon page in each language and translate new summaries and descriptions in `lib/translations/spec.*.json`.

### Refreshing the CLI reference

Put the documented `nanocl` binary on `PATH` and run the checks from the workspace root. Only `--version` and recursive `--help` output are used. No daemon is needed.

```sh
pnpm cli:check
pnpm cli:sync
pnpm cli:check
```

The first command reports drift. The second regenerates usage, arguments, options, links to subcommands and the full command index in all languages. Review the diff before publishing. The generator keeps localized descriptions, examples and the order in `_meta.ts`. For a new command, add a page in every language and register it in the CLI navigation. The opening paragraph becomes its index description. New or obsolete flags require a review of translated rows. The generator validates every locale before writing.

### Recipe checks

The [recipe workflow](.github/workflows/recipes.yml) runs for relevant pull requests and pushes to `main` or `master`. It also accepts a manual run and the [`nanocl-release` repository dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#repository_dispatch). An upstream release must send that event to trigger a check from another repository. The workflow always uses the pinned release.

On a fresh GitHub-hosted Linux runner, the workflow verifies the CLI and installer digests and checks the command reference. [Docker Setup](https://github.com/docker/setup-docker-action) supplies a dedicated local socket and Docker Engine 29.10.2. The 0.19.0 installer needs [Docker API 1.53](https://docs.docker.com/reference/api/engine/) or later.

[The test](scripts/test-recipes.ts) installs the daemon and waits for the first node metrics. It deploys the getting-started Statefile, makes an HTTP request to the loopback proxy and verifies that the second diff shows no changes.

The test then validates the diff and final apply result for each recipe. It checks PostgreSQL persistence after recreation, Redis expiration, the Node.js HTTP responses and update, and Nginx routing to the backend. Each deployment is removed before continuing. The disposable VM owns the database volume. The separate private-image guide needs a Platform account, so its downloads are verified without publishing any images.

## Validation and preview

```sh
pnpm check
pnpm typecheck
pnpm peers check
pnpm build
node scripts/verify-export.ts
pnpm preview
```

`pnpm typecheck` checks the scripts, tests, application, navigation and shared UI with TypeScript in strict mode. The standalone `pnpm typecheck:ui` command supplies the Next.js asset declarations normally provided by the application's `next-env.d.ts`.

`pnpm build` exports the site to `apps/documentation/out`. Next.js checks the generated routes and compiles MDX. Pagefind indexes the exported pages for local full-text search. The checks derive public routes from the current MDX files. Run `node scripts/verify-export.ts` to check links, anchors, screenshots, examples and API references in the export.

On the preview, open the PostgreSQL recipe at `#persist` and switch languages. Check that the selected section stays in view. Compare **Copy page** with the corresponding dropdown action. Both should return the same Markdown, including the combined Secret and Cargo YAML, commands and localized links. Compare **Copy Statefile** with the downloaded file. On the Job reference page, expand `Containers` and confirm that the copied text includes its fields.

The API sidebar searches the current Redoc version locally. Try an operation ID like `list_cargo`, a method and path like `POST /cargoes`, or a schema like `CargoSpec`. Use the arrow keys to select a result, Enter to open it and Escape to clear the query.

Press `/`, Ctrl+K or Cmd+K to search the documentation. On the static site, [Pagefind filters](https://pagefind.app/docs/js-api-filtering/) prioritize the active product and version while keeping results from other manuals in the same language. Use the globe button for global ranking. Development mode searches localized page titles and descriptions.

### Dependency compatibility

- TypeScript 7 checks the workspace. Nextra's Twoslash integration needs the synchronous TypeScript 6 compiler API. The workspace supplies it separately.
- Nextra 4.6.1 extracts `children` before validating the remaining layout props. The [theme patch](patches/nextra-theme-docs@4.6.1.patch) makes this field optional during validation with Zod 4.6. Recheck [Nextra #5008](https://github.com/shuding/nextra/issues/5008) when updating the theme.
- Redoc 3 prepares the API model on the server. The TypeScript components render every operation and schema into the static export so search, deep links, and indexing use the same targets. Keep the public YAML files unchanged when adapting their presentation.
- Fontsource 6 supplies WOFF2 for browsers. The social card renderer reads IBM's complete WOFF files for Latin and Cyrillic text and uses the bundled CJK fallback.
- The UI uses ESLint 10. Its Next.js config gets a separate ESLint 9 dependency for the React, import, and accessibility plugins. Check the peer ranges before removing that override.
- Run `pnpm outdated -r` and `pnpm peers check` after updating workspace dependencies. Keep the submodule and its workspace overrides in sync.

## SEO and social previews

Public pages use `https://docs.next-hat.com` for canonical and social URLs. Titles and descriptions come from MDX frontmatter. Pages without a description use their opening paragraph or command description. Add a concise `description` when editing content. Original `timestamp` values supply sitemap and structured-data modification dates.

The [Next Hat blog](https://next-hat.com/blog) lives in Next Hat Platform. [blog-redirects.ts](apps/documentation/scripts/blog-redirects.ts) keeps the independent redirects for blog articles, social cards and feeds. Documentation pages link directly to their current routes.

Every public page gets a 1200 × 630 PNG at `/social/<page-path>.png` (the homepage uses `/social/index.png`). The build renders the Next Hat artwork from `apps/documentation/assets` with local fonts, the page title, and its description. Open Graph and Twitter share the same card. All cards, metadata, and JSON-LD are generated during the static build; nginx needs no image-generation service or external requests.

The export verifier checks every public page's metadata, structured data, canonical sitemap entry, and actual PNG dimensions and size. Search is excluded from the sitemap and has `noindex, follow` metadata while remaining crawlable.

## Docker

Initialize submodules before building so the shared UI source is present in the build context.

```sh
docker build -t next-hat-documentation:local .
docker run --rm -p 8080:80 next-hat-documentation:local
```

Open `http://localhost:8080` to inspect the production export. The Docker build runs content checks, typechecking, the static build, and export validation. The final image contains nginx and exported files, with no Node.js runtime. HTML and other mutable files revalidate; fingerprinted Next.js assets use immutable caching.

Pull requests run the workspace checks and build. Pushes to `master` publish the existing versioned GHCR image, and successful publish runs trigger the existing Nanocl deployment workflow. The root package version supplies the production image tag.
