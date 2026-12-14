// Smoke test for the built CommonJS bundle. Run after `npm run build`.
const assert = require("node:assert/strict")
const { createElement } = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const lib = require("react-grouped-children")

assert.deepEqual(Object.keys(lib).sort(), ["extractChildren", "parseGroupingSpec", "withGroupedChildren"])

const Main = ({ header, children }) => createElement("div", {}, header, "|", children)
const Wrapped = lib.withGroupedChildren({ childrenSpec: { Header: null } })(Main)
const html = renderToStaticMarkup(createElement(Wrapped, {}, "rest", createElement(Wrapped.Header, {}, "head")))
assert.equal(html, "<div>head|rest</div>")
console.log(`CJS bundle OK (react ${require("react").version})`)
