# Next Hat documentation

The documentation site uses Nextra 4, Next.js 16, and the shared [Next Hat UI](https://github.com/next-hat/next-hat-ui) theme in a pnpm workspace. Production is a static export served by nginx.

The [Platform overview](https://docs.next-hat.com/platform) introduces workspaces and links to the monitoring, private networking, container registry and workstation guides. Nanocl and Nitka have their own guides under `/guides`.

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
- `scripts` contains the migration inventory and TypeScript validation scripts.

Edit content in the application directory. Use the shared components and theme tokens from `packages/ui` for presentation. Keep documentation-specific styling in the application.

Keep the English service pages in `content/platform/` and their counterparts in `content/{fr,ja,ru,zh-Hans}/platform/`. Keep the overview in `platform.mdx` and preserve its section IDs for links from next-hat.com. The homepage uses `components/docs-home.tsx` and the interface dictionaries in `lib/translations`.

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

`pnpm build` exports the site to `apps/documentation/out`. The content check validates the migration inventory and local content links. Next.js checks the generated routes and compiles MDX during the production build. Pagefind indexes the exported pages for local full-text search. Run `node scripts/check-content.ts --migration` to verify original headings and fenced examples, and `node scripts/verify-export.ts` to check links and assets in the export.

The API sidebar searches the current Redoc version locally. Try an operation ID like `list_cargo`, a method and path like `POST /cargoes`, or a schema like `CargoSpec`. Use the arrow keys to select a result, Enter to open it and Escape to clear the query. The header shortcut Ctrl+K or Cmd+K still searches the full documentation.

### Dependency compatibility

- TypeScript 7 checks the workspace. Nextra's Twoslash integration needs the synchronous TypeScript 6 compiler API. The workspace supplies it separately.
- Nextra 4.6.1 extracts `children` before validating the remaining layout props. The [theme patch](patches/nextra-theme-docs@4.6.1.patch) makes this field optional during validation with Zod 4.6. Recheck [Nextra #5008](https://github.com/shuding/nextra/issues/5008) when updating the theme.
- Redoc 3 prepares the API model on the server. The TypeScript components render every operation and schema into the static export so search, deep links, and indexing use the same targets. Keep the public YAML files unchanged when adapting their presentation.
- Fontsource 6 supplies WOFF2 for browsers. The social card renderer reads IBM's complete WOFF files for Latin and Cyrillic text and uses the bundled CJK fallback.
- The UI uses ESLint 10. Its Next.js config gets a separate ESLint 9 dependency for the React, import, and accessibility plugins. Check the peer ranges before removing that override.
- Run `pnpm outdated -r` and `pnpm peers check` after updating workspace dependencies. Keep the submodule and its workspace overrides in sync.

## SEO and social previews

Public pages use `https://docs.next-hat.com` for canonical and social URLs. Titles and descriptions come from MDX frontmatter. Pages without a description use their opening paragraph or command description. Add a concise `description` when editing content. Original `timestamp` values supply sitemap and structured-data modification dates.

The [Next Hat blog](https://next-hat.com/blog) lives in Next Hat Platform. Deploy the English articles, social cards and feeds on Platform before deploying the documentation redirects. The old English and localized URLs remain permanent redirects. The migration inventory records their original paths.

Every public page gets a 1200 × 630 PNG at `/social/<page-path>.png` (the homepage uses `/social/index.png`). The build renders the Next Hat artwork from `apps/documentation/assets` with local fonts, the page title, and its description. Open Graph and Twitter share the same card. All cards, metadata, and JSON-LD are generated during the static build; nginx needs no image-generation service or external requests.

The export verifier checks every public page's metadata, structured data, canonical sitemap entry, and actual PNG dimensions and size. Search is excluded from the sitemap and has `noindex, follow` metadata while remaining crawlable.

## Docker

Initialize submodules before building so the shared UI source is present in the build context.

```sh
docker build -t next-hat-documentation:local .
docker run --rm -p 8080:80 next-hat-documentation:local
```

Open `http://localhost:8080` to inspect the production export. The Docker build runs content checks, typechecking, the static build, and export validation. The final image contains nginx and exported files, with no Node.js runtime. HTML and other mutable files revalidate; fingerprinted Next.js assets use immutable caching.

Pull requests run the workspace checks and build. Pushes to `master` publish the existing versioned GHCR image, and successful publish runs trigger the existing NanoCL deployment workflow. The root package version supplies the production image tag.
