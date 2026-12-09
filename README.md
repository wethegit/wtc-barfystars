# wtc-barfystars

Turn any element into a particle system fountain.  
[Demo](https://codepen.io/team/wtc/pen/YzpmzRz)

## Usage

```sh
npm i wtc-barfystars
```

```html
<button id="unicorns" data-config='{ "numUniqueParticles": 3 }'>
  Hover me 🦄
</button>
```

```jsx
import "wtc-barfystars/style.css";
import BarfyStars from "wtc-barfystars";

const barfUnicorns = new BarfyStars(document.getElementById("unicorns"));
```

Customize it as you want:

```scss
#unicorns {
  [data-barfystars-particle]::after {
    content: "🦄";
    font-size: 30px;
  }
  [data-barfystars-particle="2"]::after {
    content: "⭐️";
    font-size: 20px;
  }
  [data-barfystars-particle="3"]::after {
    content: "☄️";
    font-size: 25px;
  }
}
```

## React

```tsx
import { useRef, useState } from "react";
import { BarfyStars } from "wtc-barfystars/react";
import "wtc-barfystars/style.css";

function Celebration() {
  const [enabled, setEnabled] = useState(true);
  const button = useRef<HTMLButtonElement>(null);

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.currentTarget.checked)}
        />
        Enable particles
      </label>
      <BarfyStars
        as="button"
        type="button"
        ref={button}
        className="celebration"
        options={{ action: "click", numParticles: 30 }}
        enabled={enabled}
      >
        Celebrate
      </BarfyStars>
    </>
  );
}
```

`as` defaults to `"div"` and infers props, events, and refs from the selected
element or React component. It does not inject children or styles into the
target, so void elements such as `input` and `img`, as well as `textarea`,
`table`, and SVG elements, keep their native markup rules. Custom components
must pass their ref to a DOM element to emit particles.

The component mounts an overlay in the target's document body and aligns it
with the target while particles are animating. Use `options.additionalClasses`
to style that overlay, since it is not a descendant of the target:

```tsx
<BarfyStars as="input" type="button" value="Celebrate"
  options={{ action: "click", additionalClasses: "celebration-particles" }}
/>
```

```css
.celebration-particles [data-barfystars-particle]::after {
  content: "⭐";
  font-size: 24px;
}
```

With CSS Modules, pass the generated class (for example,
`additionalClasses: styles.celebrationParticles`) and use
`.celebrationParticles [data-barfystars-particle]::after` in your module.
In v2, built-in class names are hashed. Use `[data-barfystars-particle]` to
style all particles or match its numeric value to style a specific variant.
Keep importing `wtc-barfystars/style.css` for the default styles.

For custom markup or imperative triggers, attach both refs from the hook:

```tsx
import { barfyStarsClasses } from "wtc-barfystars";
import { useBarfyStars } from "wtc-barfystars/react";
import "wtc-barfystars/style.css";

function CustomCelebration() {
  const { ref, containerRef, barf } = useBarfyStars<HTMLButtonElement>({
    action: false,
  });

  return (
    <div className={barfyStarsClasses.target}>
      <button ref={ref} onClick={barf}>Celebrate</button>
      <span
        ref={containerRef}
        aria-hidden="true"
        className={barfyStarsClasses.layer}
      />
    </div>
  );
}
```

By default, the hook leaves placement and positioning of the particle layer to you. The
stylesheet provides overridable `barfyStarsClasses.target` and `barfyStarsClasses.layer`
defaults for layouts like the example above. The hook's second
argument is the same enabled flag, defaulting to `true`. Pass `true` as the third
argument to use the component's body-mounted overlay without attaching `containerRef`.
`barf` is stable and safely
does nothing while disabled or before mounting. Keep React-managed children outside
the particle layer.

## Options

Properties can be provided to the controller through the `data-config` attribute on the HTML element, this attribute must be **JSON** formatted, alternatively you can pass an object to the class instance as a second parameter.

Properies can be as follows:

**action** | String || Boolean | default: `'hover'`  
The action that triggers the barfy stars.  
Can be one of:

- **hover** Triggers the action on hover (default)
- **click** Triggers the action on click
- **callback** Triggers the action on callback
- **false** Events are turned off

You can find examples of all `action` options on the [demo](https://codepen.io/team/wtc/pen/YzpmzRz).

**momentum** | Float | default: `null`  
The initial momentum for the particles.

**gravity** | Float | default: `null`  
The gravity to apply to the particles.

**friction** | Float | default: `null`  
The friction to apply to the particles' momentum.

**numParticles** | Integer | default: `20`  
The number of particles to spawn.

**numUniqueParticles** | Integer | default: `5`

**scaleInitial** | Float | default: `null`  
The initial scale of the particles

**scaleFactor** | Float | default: `null`  
A multiplier used to reduce the scale of the particles over time.

**removeAt** | Float | default: `null`  
The point, in scale, at which the particles need to be removed.

**additionalClasses** | String | default: `''`  
Additional classes to be provided to the containing element.

**respondToResize** | Boolean | default: `true`  
Controls the window resize listener for the standalone emitter's legacy wrapper.
The React overlay instead reads the target's bounds on every active animation
frame. With the hook's default mode or a custom `particleContainer`, CSS determines placement.

**eventName** | String | default: `'barf_stars'`  
This indicates the event to custom listen to on the window that causes the stars to barf if the controller is set to `action:callback`

**particleContainer** | HTMLElement | default: the target element

Provide a separate particle container to avoid the legacy wrapper and style
copying. Position the container yourself. The React component and hook manage this
option internally.

## Cleanup

Call `barfUnicorns.destroy()` when a vanilla emitter is no longer needed. This
removes its event listeners and particles, cancels its animation and pending style
updates, and restores the original DOM placement and inline styles when using the
legacy wrapper. Calling `destroy()` more than once is safe.

## Development

```sh
npm ci
npm run dev
```

Open the URL printed by Vite to use the local React playground. It runs against
the TypeScript sources in Strict Mode and includes click/hover components, a hook
trigger, a standalone emitter, fixed positioning, option updates, enable/disable,
and mount/unmount controls.

`npm run typecheck` checks library and playground types. `npm run build` builds
the library with Vite and generates declarations from the TypeScript sources,
preserving the ESM/CommonJS exports and optional React entry. To build and preview
the playground separately, run `npm run build:playground` and `npm run preview`.
The playground is not included in the published package.
