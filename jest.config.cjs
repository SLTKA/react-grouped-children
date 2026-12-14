const react18 = "<rootDir>/.react18/node_modules"

/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  testEnvironment: "node",
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.test.json" }],
  },
  // `REACT_VERSION=18` runs the suite against React 18 (see scripts/test-react18.mjs)
  moduleNameMapper:
    process.env.REACT_VERSION === "18"
      ? {
          "^react$": `${react18}/react`,
          "^react/(.*)$": `${react18}/react/$1`,
          "^react-dom$": `${react18}/react-dom`,
          "^react-dom/(.*)$": `${react18}/react-dom/$1`,
        }
      : {},
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
}
