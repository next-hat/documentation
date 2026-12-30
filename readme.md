<div align="center">
  <img src="https://download.next-hat.com/ressources/images/logo.png" >
  <h1>Next Hat Documentation</h1>
</div>

<blockquote class="tags">
 <strong>Tags</strong>
 </br>
 <span id="nxtmdoc-meta-keywords">
  Next Hat, Next.js, Nextra, TypeScript, Documentation
 </span>
</blockquote>

</br>
</br>

<p id="nxtmdoc-meta-description">
Official Next Hat Documentation repository for <a href="https://docs.next-hat.com">docs.next-hat.com</a>
</p>

## Developing

Use Node.js 26 and pnpm 12.31.0. Initialize the UI submodule before installing dependencies.

```sh
git submodule update --init --recursive
pnpm install --frozen-lockfile
pnpm dev
```

See the [development guide](./README.md) for Corepack, type checking, tests, and the production build.

## Contributing

Run `pnpm check` and `pnpm typecheck` before opening a pull request.
