import { Component, createElement, Fragment, isValidElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import * as lib from "./index"
import { withGroupedChildren, parseGroupingSpec, extractChildren } from "./index"
import { defaultComponentMatcher, defaultTraverseChildren, getDefaultFactory } from "./withGroupedChildren"
import type { ChildMatcher, GroupedChildrenProps } from "./types"

describe("public API", () => {
  it("exports exactly the documented runtime members", () => {
    expect(Object.keys(lib).sort()).toEqual(["extractChildren", "parseGroupingSpec", "withGroupedChildren"])
    expect(typeof withGroupedChildren).toBe("function")
    expect(typeof parseGroupingSpec).toBe("function")
    expect(typeof extractChildren).toBe("function")
  })
})

describe("README usage (end to end)", () => {
  const Header: React.FC<React.PropsWithChildren> = ({ children }) => createElement("header", {}, children)
  const childrenSpec = { Header, Footer: null } as const

  type MyComponentProps = React.PropsWithChildren<{ title: string }>
  const MyComponentInternal: React.FC<MyComponentProps & GroupedChildrenProps<typeof childrenSpec>> = ({
    title,
    header,
    footer,
    children,
  }) =>
    createElement(
      "section",
      {},
      createElement("h1", {}, title),
      header,
      createElement("main", {}, children),
      createElement("footer", {}, footer),
    )
  MyComponentInternal.displayName = "MyComponent"

  const MyComponent = withGroupedChildren({ childrenSpec })(MyComponentInternal)

  it("renders grouped children into their slots", () => {
    const html = renderToStaticMarkup(
      createElement(
        MyComponent,
        { title: "Title" },
        createElement(MyComponent.Header, {}, "This is header"),
        "body text",
        createElement(MyComponent.Footer, {}, "footer 1"),
        createElement(MyComponent.Footer, {}, "footer 2"),
      ),
    )
    expect(html).toBe(
      "<section><h1>Title</h1><header>This is header</header><main>body text</main><footer>footer 1footer 2</footer></section>",
    )
  })

  it("keeps grouping component identity and generates proxies for null entries", () => {
    expect(MyComponent.Header).toBe(Header)
    expect(MyComponent.Footer).not.toBeNull()
    expect(MyComponent.Footer._groupGenerated).toBe(true)
    expect(MyComponent.Footer).toHaveProperty("displayName", "MyComponent.Footer")
    expect(MyComponent.displayName).toBe("WithGroupedChildren(MyComponent)")
  })

  it("renders without any children", () => {
    expect(renderToStaticMarkup(createElement(MyComponent, { title: "T" }))).toBe(
      "<section><h1>T</h1><main></main><footer></footer></section>",
    )
  })

  it("renders grouping components wrapped in a fragment as rest children (only top level is grouped)", () => {
    const html = renderToStaticMarkup(
      createElement(
        MyComponent,
        { title: "T" },
        createElement(Fragment, {}, createElement(MyComponent.Footer, {}, "nested footer")),
      ),
    )
    expect(html).toBe("<section><h1>T</h1><main>nested footer</main><footer></footer></section>")
  })

  it("works when the main component is a class component", () => {
    class ClassComponent extends Component<MyComponentProps & GroupedChildrenProps<typeof childrenSpec>> {
      render() {
        return createElement("div", {}, this.props.title, this.props.header, this.props.footer, this.props.children)
      }
    }
    const Wrapped = withGroupedChildren({ childrenSpec })(ClassComponent)
    expect(Wrapped.displayName).toBe("WithGroupedChildren(ClassComponent)")
    expect(
      renderToStaticMarkup(
        createElement(
          Wrapped,
          { title: "a" },
          "rest",
          createElement(Wrapped.Footer, {}, "f"),
          createElement(Wrapped.Header, {}, "h"),
        ),
      ),
    ).toBe("<div>a<header>h</header>frest</div>")
  })

  it("does not share generated proxies between wrapped components", () => {
    const A = withGroupedChildren({ childrenSpec })(MyComponentInternal)
    const B = withGroupedChildren({ childrenSpec })(MyComponentInternal)
    expect(A.Footer).not.toBe(B.Footer)
    expect(A.Header).toBe(B.Header)
  })
})

describe("config options", () => {
  const Main = jest.fn<React.ReactElement | null, [Record<string, unknown>]>(() => null)

  beforeEach(() => Main.mockClear())

  it("uses a custom componentMatcher", () => {
    const componentMatcher = jest.fn<boolean, Parameters<ChildMatcher>>(
      (c, key) => key === "Slot" && isValidElement(c) && c.type === "slot",
    )
    const Wrapped = withGroupedChildren({ childrenSpec: { Slot: null }, componentMatcher })(Main)
    renderToStaticMarkup(
      createElement(Wrapped, {}, createElement("slot", { key: "s" }, "slotted"), createElement("p", { key: "p" })),
    )
    expect(componentMatcher).toHaveBeenCalledWith(expect.anything(), "Slot", Wrapped.Slot)
    const props = Main.mock.calls[0][0]
    expect(props.slot).toEqual(["slotted"])
    expect(props.children).toHaveLength(1)
  })

  it("falls back to the default name when getComponentName returns an empty string", () => {
    const Named = () => null
    const Wrapped = withGroupedChildren({ childrenSpec: {}, getComponentName: () => "" })(Named)
    expect(Wrapped.displayName).toBe("WithGroupedChildren(Named)")
  })

  it("skips falsy values returned by traverseChildren", () => {
    const Wrapped = withGroupedChildren({ childrenSpec: { Slot: null }, traverseChildren: () => 0 })(Main)
    renderToStaticMarkup(createElement(Wrapped, {}, createElement(Wrapped.Slot, {}, "x")))
    expect(Main.mock.calls[0][0].slot).toEqual([])
  })
})

describe("parseGroupingSpec", () => {
  it("does not mutate the provided spec", () => {
    const Existing = () => null
    const spec = { Existing, Generated: null }
    const factory = jest.fn((key: string) => {
      const C = () => null
      C.displayName = key
      return C
    })
    const parsed = parseGroupingSpec(spec, factory)
    expect(spec.Generated).toBeNull()
    expect(parsed.Existing).toBe(Existing)
    expect(parsed.Generated).toEqual(expect.any(Function))
    expect(parsed.Generated._groupGenerated).toBe(true)
    expect(factory).toHaveBeenCalledTimes(1)
    expect(factory).toHaveBeenCalledWith("Generated")
  })
})

describe("extractChildren", () => {
  const Header = () => null
  const parsed = parseGroupingSpec({ Header, Footer: null }, getDefaultFactory("Root"))

  it("splits children into groups and rest", () => {
    const { specChildren, restChildren } = extractChildren(
      [
        createElement(parsed.Footer, { key: "f" }, "foot"),
        createElement(Header, { key: "h" }),
        "rest",
        null,
        false,
        undefined,
      ],
      parsed,
      {},
    )
    expect(specChildren.footer).toEqual(["foot"])
    expect(specChildren.header).toHaveLength(1)
    expect(restChildren).toEqual(["rest"])
  })

  it("handles undefined children", () => {
    const { specChildren, restChildren } = extractChildren(undefined, parsed, {})
    expect(specChildren).toEqual({ header: [], footer: [] })
    expect(restChildren).toEqual([])
  })
})

describe("defaults", () => {
  it("getDefaultFactory names proxies as root.key", () => {
    expect(getDefaultFactory("Root")("Key")).toHaveProperty("displayName", "Root.Key")
  })

  it("defaultTraverseChildren returns children of elements and undefined otherwise", () => {
    expect(defaultTraverseChildren(createElement("a", {}, "child"))).toBe("child")
    expect(defaultTraverseChildren(createElement("a", {}))).toBeUndefined()
    expect(defaultTraverseChildren("text")).toBeUndefined()
    expect(defaultTraverseChildren(null)).toBeUndefined()
  })

  it("defaultComponentMatcher matches element type by reference", () => {
    const A = () => null
    const B = () => null
    expect(defaultComponentMatcher(createElement(A), "A", A)).toBe(true)
    expect(defaultComponentMatcher(createElement(A), "A", B)).toBe(false)
    expect(defaultComponentMatcher("text", "A", A)).toBe(false)
  })
})
