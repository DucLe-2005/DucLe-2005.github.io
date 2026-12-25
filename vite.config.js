import {defineConfig} from 'vite'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        // Keep Three's core and WebGL renderer independently cacheable.
        codeSplitting: {
          groups: [
            {name: 'three-core', test: /[/\\]three[/\\]build[/\\]three\.core\.js$/},
            {name: 'three-webgl', test: /[/\\]three[/\\]build[/\\]three\.module\.js$/, includeDependenciesRecursively: false},
          ],
        },
      },
    },
  },
})
