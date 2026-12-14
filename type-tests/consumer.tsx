/**
 * Consumer type tests. These compile against the *built* `dist/index.d.ts` (see tsconfig paths)
 * to guard the public type surface against accidental breaking changes.
 * Run with `npm run test:types` after `npm run build`.
 */
import { Component } from "react"
import type { ComponentProps, ComponentType, FC, PropsWithChildren, ReactNode } from "react"
import { extractChildren, parseGroupingSpec, withGroupedChildren } from "react-grouped-children"
import type { GroupedChildrenProps, OmitGroupedChildren, WithGroupedChildrenComponent } from "react-grouped-children"

type Equals<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false
type MutuallyAssignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const assertTrue = <T extends true>(): T | void => undefined

// ---- README usage --------------------------------------------------------------------------------

const Header: FC<PropsWithChildren> = ({ children }) => <div>{children}</div>

const childrenSpec = {
  Header,
  Footer: null,
} as const

type MyComponentProps = PropsWithChildren<{ title: string; count?: number }>

const MyComponentInternal: FC<MyComponentProps & GroupedChildrenProps<typeof childrenSpec>> = ({
  title,
  header,
  footer,
  children,
}) => (
  <section>
    <h1>{title}</h1>
    {header}
    {children}
    {footer}
  </section>
)

const MyComponent = withGroupedChildren({ childrenSpec })(MyComponentInternal)

export const usage = (
  <MyComponent title="Title" count={1}>
    <MyComponent.Header>This is header</MyComponent.Header>
    <MyComponent.Footer>This is footer 1</MyComponent.Footer>
    <MyComponent.Footer>This is footer 2</MyComponent.Footer>
    plain child
  </MyComponent>
)

export const usageWithoutChildren = <MyComponent title="Title" />

// @ts-expect-error required prop `title` is missing
export const missingProp = <MyComponent />

// @ts-expect-error wrong prop type
export const wrongProp = <MyComponent title={1} />

// @ts-expect-error grouped props are not part of the public props of the wrapped component
export const groupedPropNotPublic = <MyComponent title="t" unknownProp="x" />

// @ts-expect-error unknown group
export const unknownGroup = MyComponent.Unknown

// ---- Generated props types -----------------------------------------------------------------------

type Grouped = GroupedChildrenProps<typeof childrenSpec>
assertTrue<Equals<keyof Grouped, "header" | "footer">>()
assertTrue<Equals<Grouped["header"], ReactNode[]>>()
assertTrue<Equals<Grouped["footer"], Array<ReactNode | undefined>>>()

type GroupedNumber = GroupedChildrenProps<typeof childrenSpec, number>
assertTrue<Equals<GroupedNumber["footer"], Array<number | undefined>>>()
// NOTE: current (pre-existing) behaviour: the `null extends S[key]` check indexes S with the
// uncapitalized key, so component groups also get the custom traverse type `T | undefined`.
// Pinned here so that any change to it is a deliberate decision.
assertTrue<Equals<GroupedNumber["header"], Array<number | undefined>>>()

type FullProps = MyComponentProps & Grouped
assertTrue<Equals<OmitGroupedChildren<FullProps, typeof childrenSpec>, Omit<FullProps, "header" | "footer">>>()

// ---- Wrapped component shape ---------------------------------------------------------------------

assertTrue<MutuallyAssignable<ComponentProps<typeof MyComponent>, MyComponentProps>>()
const asWithGrouped: WithGroupedChildrenComponent<typeof childrenSpec, MyComponentProps> = MyComponent
assertTrue<Equals<(typeof MyComponent)["Header"], FC<PropsWithChildren>>>()

const asFc: FC<MyComponentProps> = MyComponent
const footerComponent: ComponentType<PropsWithChildren> = MyComponent.Footer
const generatedFlag: true | undefined = MyComponent.Footer._groupGenerated
export { asWithGrouped, asFc, footerComponent, generatedFlag }

// ---- Config options ------------------------------------------------------------------------------

const CountedInternal: FC<GroupedChildrenProps<{ Item: null }, number>> = ({ item }) => <>{item.length}</>

const Counted = withGroupedChildren<{ Item: null }, number>({
  childrenSpec: { Item: null },
  traverseChildren: (child) => (child ? 1 : 0),
  getComponentName: () => "Counted",
  childrenToArray: (children) =>
    (Array.isArray(children) ? [...children] : [children]).filter(
      (c): c is Exclude<ReactNode, boolean | null | undefined> => c != null && typeof c !== "boolean",
    ),
  componentMatcher: (component, key, type) =>
    typeof component === "object" && "type" in component && component.type === type && key === "Item",
  proxyComponentFactory: (key) => {
    const Proxy: FC<PropsWithChildren> = ({ children }) => <>{children}</>
    Proxy.displayName = key
    return Proxy
  },
})(CountedInternal)

export const counted = (
  <Counted>
    <Counted.Item>a</Counted.Item>
  </Counted>
)

// Non-`as const` spec and class components
const looseSpec: { Slot: null; Other: ComponentType<PropsWithChildren> } = { Slot: null, Other: Header }

class ClassMain extends Component<PropsWithChildren<{ label: string }> & GroupedChildrenProps<typeof looseSpec>> {
  render() {
    return (
      <div>
        {this.props.label}
        {this.props.slot}
        {this.props.other}
      </div>
    )
  }
}

const WrappedClass = withGroupedChildren({ childrenSpec: looseSpec })(ClassMain)

export const classUsage = (
  <WrappedClass label="x">
    <WrappedClass.Slot>slot</WrappedClass.Slot>
    <WrappedClass.Other>other</WrappedClass.Other>
  </WrappedClass>
)

// ---- Lower level helpers -------------------------------------------------------------------------

const parsed = parseGroupingSpec(childrenSpec, (key) => {
  const Proxy: FC<PropsWithChildren> = ({ children }) => <>{children}</>
  Proxy.displayName = key
  return Proxy
})
assertTrue<Equals<(typeof parsed)["Header"], FC<PropsWithChildren>>>()

const extracted = extractChildren<typeof childrenSpec, ReactNode>(usage, parsed, {})
const headerChildren: ReactNode[] = extracted.specChildren.header
const restChildren: ReactNode[] = extracted.restChildren
export { headerChildren, restChildren }
