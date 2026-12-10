import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Emitter, { barfyStarsClasses } from "wtc-barfystars";
import { BarfyStars, useBarfyStars } from "wtc-barfystars/react";
import styles from "./playground.module.css";

type ExampleProps = { enabled: boolean; numParticles: number };

function HookExample({ enabled, numParticles }: ExampleProps) {
  const { triggerRef, containerRef, barf } = useBarfyStars<HTMLButtonElement>(
    { action: false, numParticles },
    enabled
  );

  return (
    <div className={barfyStarsClasses.target}>
      <button ref={triggerRef} onClick={barf}>Hook trigger</button>
      <span ref={containerRef} className={`${barfyStarsClasses.layer} ${styles.particles}`} aria-hidden="true" />
    </div>
  );
}

function StandaloneExample({ enabled, numParticles }: ExampleProps) {
  const target = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const instance = useRef<Emitter<HTMLButtonElement>>(null);

  useEffect(() => {
    if (!enabled || !target.current || !layer.current) return;
    const emitter = new Emitter(target.current, {
      action: false,
      particleContainer: layer.current,
    });
    instance.current = emitter;
    return () => {
      instance.current = null;
      emitter.destroy();
    };
  }, [enabled]);

  useEffect(() => {
    instance.current?.updateOptions({ action: "click", numParticles });
  }, [enabled, numParticles]);

  return (
    <div className={barfyStarsClasses.target}>
      <button ref={target}>Standalone emitter</button>
      <span ref={layer} className={`${barfyStarsClasses.layer} ${styles.particles}`} aria-hidden="true" />
    </div>
  );
}

function ModalExample({ enabled, numParticles }: ExampleProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Open modal
      </button>
      <dialog ref={dialog} aria-labelledby="particle-modal-title">
        <h2 id="particle-modal-title">Modal example</h2>
        <p>Trigger a burst, then close and reopen the modal to try it again.</p>
        <BarfyStars
          as="button"
          type="button"
          enabled={enabled}
          options={{
            action: "click",
            numParticles,
            additionalClasses: styles.particles,
          }}
        >
          Emit particles
        </BarfyStars>{" "}
        <button type="button" onClick={() => dialog.current?.close()}>
          Close modal
        </button>
      </dialog>
    </>
  );
}

function App() {
  const [enabled, setEnabled] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [numParticles, setNumParticles] = useState(30);

  return (
    <main className={styles.main}>
      <h1>BarfyStars playground</h1>
      <p>Test component props, option updates, cleanup and Strict Mode locally.</p>
      <label>
        <input type="checkbox" checked={enabled}
          onChange={(event) => setEnabled(event.currentTarget.checked)} />
        Enable particles
      </label>
      <label>
        <input type="checkbox" checked={mounted}
          onChange={(event) => setMounted(event.currentTarget.checked)} />
        Mount examples
      </label>
      <label>
        Particles: {numParticles}
        <input type="range" min="1" max="60" value={numParticles}
          onChange={(event) => setNumParticles(Number(event.currentTarget.value))} />
      </label>
      {mounted && (
        <section>
          <BarfyStars as="button" enabled={enabled}
            options={{ action: "click", numParticles, additionalClasses: styles.particles }}>Click component</BarfyStars>
          <BarfyStars as="button" enabled={enabled}
            options={{ action: "hover", numParticles, additionalClasses: styles.particles }}>Hover component</BarfyStars>
          <BarfyStars as="input" type="button" value="Void element" enabled={enabled}
            options={{ action: "click", numParticles, additionalClasses: styles.particles }} />
          <HookExample enabled={enabled} numParticles={numParticles} />
          <StandaloneExample enabled={enabled} numParticles={numParticles} />
          <ModalExample enabled={enabled} numParticles={numParticles} />
          <BarfyStars as="button" className={styles.fixed} enabled={enabled}
            options={{ action: "click", numParticles, additionalClasses: styles.particles }}>Fixed-position component</BarfyStars>
        </section>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
