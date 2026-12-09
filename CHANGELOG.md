# wtc-barfystars

## 2.0.0

### Major Changes

- Hash built-in CSS class names. Replace `.barfystars-particle` and numbered
  variant selectors with `[data-barfystars-particle]` and
  `[data-barfystars-particle="2"]` (or the desired variant number). Use the
  exported `barfyStarsClasses.target` and `.layer` for custom particle layouts.
  The `wtc-barfystars/style.css` import is unchanged.
  
  Add optional React 19 support with `BarfyStars` and `useBarfyStars`, typed
  package exports, and explicit emitter cleanup.
