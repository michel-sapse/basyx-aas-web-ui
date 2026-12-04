import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import viteConfig from './vite.config.mts'

// The SpatialLayout suites are example-integrity tests: they validate the repo's
// examples/SpatialLayout artifacts, which live one level above this package. They resolve only in a
// full repo checkout (local dev and the build-aas-web-ui CI job). Inside the Docker image build the
// context is this package alone, so examples/ is absent — exclude those suites there instead of
// failing the build. Lint, type-check and all other tests still run as the image-build quality gate.
const examplesAvailable = existsSync(
  fileURLToPath(new URL('../examples/SpatialLayout/environment.json', import.meta.url)),
)

export default defineConfig(env => {
  const resolvedViteConfig = typeof viteConfig === 'function'
    ? viteConfig({
        command: 'serve',
        mode: env.mode ?? 'test',
        isSsrBuild: false,
        isPreview: false,
      })
    : viteConfig

  return mergeConfig(resolvedViteConfig, {
    test: {
      globals: true,
      testTimeout: 30_000,
      environment: 'jsdom',
      exclude: [
        ...configDefaults.exclude,
        ...(examplesAvailable ? [] : ['tests/components/Plugins/Submodels/SpatialLayout/**']),
      ],
      server: {
        deps: {
          inline: ['vuetify'],
        },
      },
      coverage: {
        provider: 'istanbul',
        reporter: ['text', 'json', 'html'],
        reportsDirectory: './coverage',
      },
    },
  })
})
