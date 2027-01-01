# XMCL RemixIcon dependency repair

Changes in this archive:
- Kept the global Remix Icon stylesheet import in `xmcl-keystone-ui/src/vuetify.ts`.
- Added `remixicon@^4.6.0` to the `@xmcl/keystone-ui` workspace importer in `pnpm-lock.yaml`.
- Corrected one malformed mapped class (`ri-phone-find-line-line` -> `ri-phone-find-line`).
- Audited relative imports under `xmcl-keystone-ui/src`: no missing local imports were found. The `halo.glsl?raw` import resolves to `halo.glsl`.

After extracting, from the repository root run:

```bash
pnpm install --no-frozen-lockfile
pnpm --prefix=xmcl-keystone-ui check
pnpm --prefix=xmcl-keystone-ui build
```

The dependency lock entry uses the public npm tarball URL. The build and type-check were not run in this environment because pnpm/dependency installation and registry access were unavailable here.
