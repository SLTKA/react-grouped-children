// Runs the unit tests and consumer type tests against React 18 (runtime and @types/react 18).
// React 18 is installed into a separate, git-ignored folder so it does not conflict with the
// React 19 dev dependencies of the main project. Run `npm run build` first for the type tests.
import { execSync } from "node:child_process"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"

const dir = ".react18"
if (!existsSync(`${dir}/node_modules/react-dom`)) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${dir}/package.json`, JSON.stringify({ private: true }, null, 2))
  execSync("npm install --no-audit --no-fund react@18 react-dom@18 @types/react@18", { cwd: dir, stdio: "inherit" })
}

const run = (cmd, env = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } })
run("npx jest", { REACT_VERSION: "18" })
run("npx tsc -p type-tests/tsconfig.react18.json")
