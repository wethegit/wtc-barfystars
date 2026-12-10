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

The package exports ES modules. For a classic `<script>` tag, the standalone
browser bundle is `dist/wtc-barfystars.iife.js` and exposes
`wtcBarfystars.default`. Load `dist/wtc-barfystars.css` alongside it.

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
import { useRef } from "react";
import { BarfyStars } from "wtc-barfystars/react";
import "wtc-barfystars/style.css";

function Celebration() {
  const button = useRef<HTMLButtonElement>(null);

  return (
    <>
      <BarfyStars
        as="button"
        type="button"
        ref={button}
        className="celebration"
        options={{ action: "click", numParticles: 30 }}
      >
        Celebrate
      </BarfyStars>
    </>
  );
}
```

`as` defaults to `"div"` and infers props, events, and refs, It does not inject children or styles into the target, so void elements such as `input` and `img`, as well as `textarea`, `table`, and SVG elements, keep their native markup rules.

The component aligns a separate overlay with the target while particles are animating. The overlay mounts in the document body or, for a target inside a modal dialog, in that dialog. Use `options.additionalClasses` to style this particle layer since it is not a descendant of the target:

```tsx
<BarfyStars
  as="input"
  type="button"
  value="Celebrate"
  options={{ action: "click", additionalClasses: "celebration-particles" }}
/>
```

```css
.celebration-particles [data-barfystars-particle]::after {
  content: "⭐";
  font-size: 24px;
}
```

The built-in classes are scoped with CSS Modules. Use `[data-barfystars-particle]` to style all particles or match its numeric value to style a specific variant. Keep importing `wtc-barfystars/style.css` for the default styles.

For custom markup or imperative triggers, attach `triggerRef` to the element
that triggers the effect and `containerRef` to the separate particle layer.

```tsx
import { barfyStarsClasses } from "wtc-barfystars";
import { useBarfyStars } from "wtc-barfystars/react";
import "wtc-barfystars/style.css";

function CustomCelebration() {
  const { triggerRef, containerRef, barf } = useBarfyStars<HTMLButtonElement>({
    action: false,
  });

  return (
    <div className={barfyStarsClasses.target}>
      <button ref={triggerRef} onClick={barf}>
        Celebrate
      </button>
      <span
        ref={containerRef}
        aria-hidden="true"
        className={barfyStarsClasses.layer}
      />
    </div>
  );
}
```

By default, the hook leaves placement and positioning of the particle layer to you. The stylesheet provides overridable `barfyStarsClasses.target` and `barfyStarsClasses.layer` defaults for layouts like the example above. The hook's second argument is the same `enabled` flag, defaulting to `true`. Pass `true` as the third argument to use the component's overlay without attaching `containerRef`.

## Options

For a standalone emitter, pass an options object as the constructor's second argument. The target's JSON `data-config` overrides only the keys it specifies.
Call `emitter.updateOptions({ action: "click", numParticles: 12 })` to apply a new options snapshot without clearing active particles. Omitted options return to their defaults unless supplied by `data-config`. The particle container is set by the constructor and cannot be changed with `updateOptions()`.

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
removes its event listeners and particles, cancels its animation and pending
particle and style updates, and restores the original DOM placement and inline
styles when using the legacy wrapper. Calling `destroy()` more than once is safe.
