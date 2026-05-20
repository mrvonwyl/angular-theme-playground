# Stack — vertical spacing for Angular

A small set of SCSS mixins for vertical rhythm that survives Angular's
component wrappers without `display: contents` hacks.

## The idea

- **One primitive: `flow`** — a vertical flex container that applies
  `margin-block-start` _and_ `margin-block-end` to its children. Each
  element contributes spacing **on both sides** via
  `--flow-space-before` and `--flow-space-after`. The gap between two
  children is `previous.after + next.before` (flex doesn't margin-
  collapse). That's what lets a heading claim a fat envelope while
  paragraphs sit tight against each other.
- **Each element declares its own contributions** via the `flowable`
  mixin (components) or the token sheet (native tags).
- **First child** has no margin-block-start; **last child** has no
  margin-block-end. The flow only puts space _between_ children.
- **Horizontal layouts** use raw flex with `gap`. **Grids** use raw
  CSS Grid with `gap`. This system is vertical only.

There's no `<Stack>` Angular component and no global `.stack`/`.flow`
class — the whole point is _not_ adding wrappers between siblings.
`flow` is a mixin each component applies where it wants: typically
`:host` (the component _is_ a flow) or a local class for internal use.

## Files

```
stack/
  _config.scss               data-only: $base-spacing, $semantic-default,
                             $densities, $native-tags (no CSS emitted)
  app/
    _base.scss               consumes _config and emits :root vars
                             + native-tag rules (the ONLY file that
                             emits global CSS)
  includable/
    mixins/
      _flow.scss             flow mixin (the rhythm primitive)
      _flowable.scss         flowable($name) for component hosts
      _density.scss          density / density-tight / density-default / density-loose
  example-card.component.ts/.scss
```

### Rule: mixins consume `_config.scss`, never `_base.scss`

`_base.scss` is a _sink_ — it pulls data and emits global CSS. Mixins
are _sources_ of reusable behavior — they may need the same data, but
they pull it from `_config.scss` directly. This keeps `_base.scss` the
only place that emits root styles and avoids accidental double-emission
if a component were to `@use` it.

Once at the app entry stylesheet, include the base sheet (it emits all
the `:root` variables and native-tag rules):

```scss
@use 'app/base';
```

In any component SCSS, pull in only the mixins you need:

```scss
@use 'includable/mixins/flow' as *;
@use 'includable/mixins/flowable' as *;
@use 'includable/mixins/density' as *;

:host {
  @include flowable(card);
  @include flow;
}

.meta {
  @include density-tight;
}
```

`as *` exposes the mixins without a namespace prefix. Use a namespace
(`@use 'includable/mixins/flow';`) if you prefer the `flow.flow` form.

## How spacing is calculated

A child's space above = its own `--flow-space-before`.
A child's space below = its own `--flow-space-after`.
Both are emitted; flex doesn't collapse them, so the **visible gap**
between two children is `previous.after + next.before`.

Example with the current default tokens (`$base-spacing: 8px`):

```
p:  before=8,  after=0     // (1, 0) in the semantic map
h2: before=24, after=8     // (3, 1)

  p
  │
  │  p.after(0) + h2.before(24) = 24  ← space above h2
  │
  h2
  │
  │  h2.after(8) + p.before(8)  = 16  ← space below h2
  │
  p
  │
  │  p.after(0) + p.before(8)   = 8   ← space between paragraphs
  │
  p                                   ← last child, no margin-block-end
```

Headings declare a heavy _envelope_ on both sides; paragraphs sit
flush against the previous element (`before=0`) and contribute their
own modest `after`. Mixing components in works the same way — they
just read their tuple from the map by name.

## Usage

### A component that _is_ a flow

No inner wrapper — the host element participates in the parent flow
_and_ is itself a flow for its own children.

```scss
// my-page.component.scss
@use 'includable/mixins/flow' as *;
@use 'includable/mixins/flowable' as *;

:host {
  @include flowable(default);
  @include flow;
}
```

```html
<!-- my-page.component.html -->
<h1>Page title</h1>
<p>Intro paragraph.</p>
<h2>Section</h2>
<p>Body.</p>
<example-card title="Card A">Body</example-card>
<example-card title="Card B">Body</example-card>
```

### A component with an internal flow

When the host isn't the natural flow (e.g. the component also has
non-flowing siblings like a header), apply the mixin to a local class:

```scss
// my-thing.component.scss
@use 'includable/mixins/flow' as *;

.flow {
  @include flow;
}
```

```html
<header>…</header>
<div class="flow">
  <h2>…</h2>
  <p>…</p>
</div>
```

### Density

Three mixins ship: `density-tight`, `density-default`, `density-loose`.
Each remaps the same set of semantic tokens to different
`(before, after)` tuples — they do **not** rescale the 8 px base, so
headings can still breathe while cards tighten.

Apply on whichever selector scopes the region you want. Cascades to
descendants via CSS custom-property inheritance; a nested subtree opts
out by applying a different density mixin.

```scss
// my-sidebar.component.scss
@use 'includable/mixins/flow' as *;
@use 'includable/mixins/density' as *;

:host {
  @include density-tight;
  @include flow;
}
```

## Layers

```
$base-spacing * multiplier            ← Sass, compile-time
        ▼
--space-{name}-before/after   ← only CSS-var layer; density re-pins these
        ▼
--flow-space-before/after     ← set by flowable / native-tag rules
        ▼
margin-block-{start,end}      ← emitted by flow
```

There is no `--space-N` scale layer. `$base-spacing` (default `8px`) and the
multipliers in `$semantic-default` / `$densities` are multiplied at
Sass compile time and emitted as fixed px values into the per-semantic
CSS variables. The intermediate semantic vars (`--space-p-before` etc.)
exist solely so the density mixin has something to re-pin without
touching every component.

Multipliers may be fractional (`0.5`, `1.5`, …); Sass evaluates
`8px * 0.5` as `4px`.

## Adding a new semantic token

Edit `$semantic-default` in `stack/_config.scss` — add one entry mapping
the semantic name to a `(before, after)` tuple. The build will then
**fail** until every density in `$densities` (same file) provides a
tuple for that same key. That's intentional: you can't silently drift
a density out of sync with the token set.

```scss
// stack/_config.scss
$semantic-default: (
  … callout: (2, 1) // new
);

$densities: (
  default: $semantic-default,
  tight: (
    …,
    callout: (1, 0),
  ),
  // must add
  loose: (
      …,
      callout: (3, 2),
    ), // must add
);
```

## Adding rhythm to a new native tag

Native tags are wired by the `$native-tags` map in `stack/_config.scss`.
Keys are CSS selectors; values are semantic names already present in
`$semantic-default`. A loop turns each row into a CSS rule.

### Reusing an existing semantic

Most common case — `<ul>`, `<ol>`, `<blockquote>` all behave like a
paragraph:

```scss
// stack/_config.scss
$native-tags: (
  h1: h1,
  h2: h2,
  h3: h3,
  p: p,
  ul: p,
  // ← new
  ol: p,
  // ← new
  blockquote: p, // ← new
);
```

No changes anywhere else.

### Introducing a new semantic

When the new tag is its own typographic category, follow "Adding a
new semantic token" _and_ add the tag to `$native-tags` pointing at
the new semantic name. The build errors out if the referenced
semantic isn't registered.

### Why not `flowable`?

`flowable` is the _component_ contract — it forces `display: block`,
which you don't want on every `<ul>` or `<table>` (they already have
their own block behavior). Native tags only need the two
`--flow-space-*` vars set, which is what the private `-apply-rhythm`
helper in `app/_base.scss` does.

## Adding a new participating component

1. Decide which semantic token expresses its intent (or add a new one
   per the sections above).
2. In the component's SCSS, inside the existing `:host` rule:
   ```scss
   @use 'includable/mixins/flowable' as *;
   :host {
     @include flowable(callout);
   }
   ```
   `flowable` validates the name against `$semantic-default` at
   compile time, so a typo fails the build.
3. If the component has vertical content of its own, give it a flow
   internally — either a local class with `@include flow;`, or
   `:host { @include flow; }` when the host is the natural container.

That's the whole contract.
