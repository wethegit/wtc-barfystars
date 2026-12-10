# wtc-barfystars

## 2.0.0

### Major Changes

- Scope built-in styles with CSS Modules and remove the old global wrapper and
  particle classes. To migrate particle styles, use `[data-barfystars-particle]`
  or a numeric variant such as `[data-barfystars-particle="2"]`. Use
  `additionalClasses` to style the wrapper or particle layer, and
  `barfyStarsClasses.target` and `.layer` for custom particle layouts.
  The `wtc-barfystars/style.css` import is unchanged.
- Add optional React 19 support with `BarfyStars` and `useBarfyStars`, typed
  package exports, and explicit emitter cleanup.
- Publish typed ES modules and a standalone browser bundle for classic `<script>`
  tags.
