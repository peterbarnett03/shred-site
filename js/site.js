/* Shred site — motion.
 *
 * GSAP + ScrollTrigger, vendored in js/vendor so the page still makes no third-party request —
 * the site describes a privacy product, and "no ad network, nothing shared" should be true of
 * the page saying it, not just the app.
 *
 * Everything here is an enhancement on a page that is complete without it. The failure ladder:
 * no JS, missing vendor file, or an old browser all land on the static page, because nothing is
 * hidden in CSS ahead of time — initial states are set from this file only, so there is nothing
 * a failed script leaves invisible.
 *
 * Reduced motion is decided here, not in the stylesheet. style.css kills CSS animations under
 * `prefers-reduced-motion`, but GSAP drives inline styles from rAF and never consults that rule,
 * so the check has to guard the tweens themselves. `gsap.matchMedia` also re-runs this whole
 * block when the preference or the breakpoint changes mid-visit, and reverts what it built.
 */
(() => {
  "use strict";

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  mm.add(
    {
      motionOK: "(prefers-reduced-motion: no-preference)",
      wide: "(min-width: 900px)",
      pointer: "(hover: hover) and (pointer: fine)",
    },
    (ctx) => {
      const { motionOK, wide, pointer } = ctx.conditions;
      if (!motionOK) return;

      const phone = document.querySelector(".phone.near-left");
      if (!phone) return;

      /* The resting pose comes from the computed style, not constants copied out of style.css —
         the stylesheet straightens the phone at two breakpoints, and matchMedia re-runs this
         context across the 900px line, so reading it here keeps the CSS as the one source of
         truth for how tilted a phone at each width is allowed to be. */
      const cs = getComputedStyle(phone);
      const pose = {
        ry: parseFloat(cs.getPropertyValue("--ry")) || 0,
        rx: parseFloat(cs.getPropertyValue("--rx")) || 0,
        rz: parseFloat(cs.getPropertyValue("--rz")) || 0,
      };

      /* ---- Arrival ---------------------------------------------------- */

      /* The underline draws left to right as a scaleX on the whole svg, not a dashoffset on the
         path. Dash maths is the classic way, but `preserveAspectRatio="none"` forces
         `non-scaling-stroke` to keep the line's weight, and the three together disagree about
         what a dash unit is — Chromium renders the "complete" stroke gapped. A left-anchored
         scale is indistinguishable on a near-horizontal line and has no units to argue over.
         Without this file the underline simply sits there complete, which is the right static
         fallback. */
      const uline = document.querySelector(".uline svg");
      if (uline) gsap.set(uline, { scaleX: 0, transformOrigin: "0% 50%" });

      const arrive = gsap.timeline({ defaults: { ease: "power3.out" } });
      arrive
        .from(".hero .eyebrow", { y: 16, autoAlpha: 0, duration: 0.5 })
        .from(".hero h1", { y: 24, autoAlpha: 0, duration: 0.7 }, "-=0.3")
        .from(".hero .lede", { y: 18, autoAlpha: 0, duration: 0.6 }, "-=0.45")
        .from(".hero .status", { y: 14, autoAlpha: 0, duration: 0.5 }, "-=0.4")
        /* The phone rises as a whole, then turns into its pose. The rotation animates the CSS
           custom properties the stylesheet's own transform reads — never `transform` on
           `.phone-body` directly, which would flatten the var-driven rotate into a matrix and
           disconnect the tilt from its breakpoint overrides for good. */
        .from(phone, { autoAlpha: 0, y: 44, duration: 0.9, ease: "power2.out" }, 0.15)
        .fromTo(
          phone,
          { "--ry": "0deg", "--rx": "0deg", "--rz": "0deg" },
          {
            "--ry": pose.ry + "deg",
            "--rx": pose.rx + "deg",
            "--rz": pose.rz + "deg",
            duration: 1.2,
            ease: "power2.inOut",
          },
          0.3
        );
      if (uline) {
        arrive.to(uline, { scaleX: 1, duration: 0.55, ease: "power2.inOut" }, "-=0.55");
      }

      /* The scroll drift and the cursor tilt are both created only after the arrival finishes,
         so three writers never argue over the same properties in the first second. */
      arrive.eventCallback("onComplete", () => {
        gsap.to(phone, {
          y: -34,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 },
        });
        if (pointer) enableTilt();
      });

      /* ---- Cursor tilt ------------------------------------------------- */

      /* The phone leans a few degrees toward the cursor while it crosses the hero. A lerp on
         gsap's ticker rather than a tween per event: pointermove arrives faster than frames, and
         retargeting one eased value each frame is what makes the glass feel weighted instead of
         twitchy. The ticker detaches whenever the phone has settled, so an idle page runs no
         per-frame work. */
      const grid = document.querySelector(".hero-grid");
      let tiltOn = false;
      let over = false;
      const cur = { ry: pose.ry, rx: pose.rx };
      const tgt = { ry: pose.ry, rx: pose.rx };

      const tick = () => {
        cur.ry += (tgt.ry - cur.ry) * 0.1;
        cur.rx += (tgt.rx - cur.rx) * 0.1;
        phone.style.setProperty("--ry", cur.ry.toFixed(3) + "deg");
        phone.style.setProperty("--rx", cur.rx.toFixed(3) + "deg");
        if (!over && Math.abs(tgt.ry - cur.ry) < 0.01 && Math.abs(tgt.rx - cur.rx) < 0.01) {
          gsap.ticker.remove(tick);
          tiltOn = false;
        }
      };
      const move = (e) => {
        const r = grid.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        over = true;
        tgt.ry = pose.ry + nx * 5;
        tgt.rx = pose.rx - ny * 3.5;
        if (!tiltOn) {
          tiltOn = true;
          gsap.ticker.add(tick);
        }
      };
      const leave = () => {
        over = false;
        tgt.ry = pose.ry;
        tgt.rx = pose.rx;
      };
      const enableTilt = () => {
        grid.addEventListener("pointermove", move);
        grid.addEventListener("pointerleave", leave);
      };

      /* ---- Scroll reveals ---------------------------------------------- */

      /* Each block rises once as it enters and then stays put — `once: true`, because content
         that re-hides itself when you scroll back up punishes rereading, and rereading is what
         this page's copy is for. */
      const rise = (targets, trigger, vars = {}) =>
        gsap.from(targets, {
          y: 26,
          autoAlpha: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger, start: "top 84%", once: true },
          ...vars,
        });

      document.querySelectorAll("main .narrow").forEach((n) => rise(n.children, n));
      rise(".points li", ".points", { stagger: 0.08 });

      /* Gallery: the reveal animates the figure's children while the slow drift animates the
         figure itself, so the two never own the same transform. The drift amounts differ per
         column — one plane of screenshots moving in lockstep reads as the page scrolling, three
         speeds read as depth. */
      const drift = [22, 44, 30];
      gsap.utils.toArray(".gallery figure").forEach((f, i) => {
        gsap.from(f.children, {
          y: 28,
          autoAlpha: 0,
          duration: 0.75,
          ease: "power3.out",
          stagger: 0.1,
          delay: (i % 3) * 0.09,
          scrollTrigger: { trigger: f, start: "top 86%", once: true },
        });
        if (wide) {
          gsap.fromTo(
            f,
            { y: drift[i % 3] },
            {
              y: -drift[i % 3],
              ease: "none",
              scrollTrigger: { trigger: f, start: "top bottom", end: "bottom top", scrub: 0.7 },
            }
          );
        }
      });

      /* The watches wake rather than rise: the case fades in, then the display scales up under
         the bezel the way a real watch face does when the wrist turns. `overflow: hidden` on
         `.watch-screen` keeps the overshoot inside the glass. */
      gsap.utils.toArray(".wrist figure").forEach((f, i) => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: f, start: "top 86%", once: true },
          delay: (i % 3) * 0.12,
        });
        tl.from(f, { y: 24, autoAlpha: 0, duration: 0.6, ease: "power3.out" }).from(
          f.querySelector(".watch-screen img"),
          { scale: 0.82, autoAlpha: 0, duration: 0.7, ease: "back.out(1.6)" },
          "-=0.25"
        );
      });

      /* matchMedia reverts every tween and trigger made here on its own; the listeners and the
         ticker callback are the two things it cannot know about. */
      return () => {
        grid.removeEventListener("pointermove", move);
        grid.removeEventListener("pointerleave", leave);
        gsap.ticker.remove(tick);
      };
    }
  );
})();
