// Smoke test for the built ES module bundle. Run after `npm run build`.
import assert from "node:assert/strict"
import { createElement, version } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import * as lib from "react-grouped-children"

assert.deepEqual(Object.keys(lib).sort(), ["extractChildren", "parseGroupingSpec", "withGroupedChildren"])

const Main = ({ header, children }) => createElement("div", {}, header, "|", children)
const Wrapped = lib.withGroupedChildren({ childrenSpec: { Header: null } })(Main)
const html = renderToStaticMarkup(createElement(Wrapped, {}, "rest", createElement(Wrapped.Header, {}, "head")))
assert.equal(html, "<div>head|rest</div>")
console.log(`ESM bundle OK (react ${version})`)
