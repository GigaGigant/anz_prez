/* =========================================================
   ANGELA GRIGORYAN — CASE STUDY
   GSAP + ScrollTrigger — smooth, mobile-aware choreography
   ========================================================= */

(function () {
    "use strict";

    const PRM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 760px)").matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    /* ---------- Falling decorative blocks (hero, desktop only) ---------- */
    const fbWrap = document.getElementById("falling-blocks");
    if (fbWrap && !PRM && !isMobile) {
        const COUNT = 10;
        for (let i = 0; i < COUNT; i++) {
            const el = document.createElement("div");
            el.className = "fb";
            const left = Math.random() * 100;
            const delay = Math.random() * 8;
            const dur = 14 + Math.random() * 10;
            const size = 22 + Math.random() * 22;
            el.style.left = left + "%";
            el.style.width = size + "px";
            el.style.height = size + "px";
            el.style.animationDelay = "-" + delay + "s";
            el.style.animationDuration = dur + "s";
            el.style.opacity = (0.06 + Math.random() * 0.12).toFixed(2);
            fbWrap.appendChild(el);
        }
    }

    /* ---------- Nav scroll state + progress bar ---------- */
    const nav = document.getElementById("nav");
    const progress = document.getElementById("progress");

    let scrollTicking = false;
    const onScroll = () => {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
            const y = window.scrollY;
            if (nav) nav.classList.toggle("scrolled", y > 30);
            if (progress) {
                const max = document.documentElement.scrollHeight - window.innerHeight;
                progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
            }
            scrollTicking = false;
        });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* ---------- .reveal fallback (no GSAP) ---------- */
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (e.isIntersecting) {
                        e.target.classList.add("in");
                        io.unobserve(e.target);
                    }
                });
            },
            // Use a tiny threshold so that very tall blocks (e.g. an entire
            // game-block article) trigger reveal as soon as any pixel
            // crosses into view — an 8% threshold is unreachable when the
            // element is several viewports tall.
            { threshold: 0, rootMargin: "0px 0px -8% 0px" }
        );
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add("in"));
    }

    if (typeof gsap === "undefined" || PRM) return;

    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ force3D: true });
    gsap.defaults({ ease: "power2.out", overwrite: "auto" });

    /* ----------  SAFE FROM  ----------
       Wrap gsap.from() so the fade-in opacity is preserved (animation
       only plays when ScrollTrigger fires), but always clear inline
       state when the tween completes — otherwise leaked FROM state can
       leave content invisible if a trigger misfires. The reliability
       safety net at the bottom of this file is the second line of
       defence for any element that is left hidden. */
    const _origFrom = gsap.from.bind(gsap);
    gsap.from = function (target, vars) {
        const v = Object.assign({}, vars || {});
        if (v.scrollTrigger && v.clearProps === undefined && !v.scrollTrigger.scrub) {
            v.clearProps = "opacity,transform,translate,rotate,scale";
        }
        return _origFrom(target, v);
    };

    // Tunables — magnitudes scale down on mobile
    const M = isMobile ? 0.45 : 1;
    const D = isMobile ? 0.7 : 1; // shorter durations on mobile

    /* Helper: reveal once children with the same vars (lighter than per-item) */
    const groupReveal = (selector, vars, opts = {}) => {
        document.querySelectorAll(selector).forEach((wrap) => {
            const items = opts.children
                ? wrap.querySelectorAll(opts.children)
                : Array.from(wrap.children);
            if (!items.length) return;
            gsap.from(items, {
                ...vars,
                duration: (vars.duration || 0.9) * D,
                stagger: opts.stagger || 0.07,
                scrollTrigger: {
                    trigger: wrap,
                    start: opts.start || "top 85%",
                    once: true,
                },
            });
        });
    };

    /* ============================================================
       BACKGROUND PARALLAX — desktop only
       ============================================================ */
    if (!isMobile && !isTouch) {
        const heroTemple = document.querySelector(".hero-temple");
        if (heroTemple) {
            gsap.to(heroTemple, {
                y: 180, scale: 1.1, ease: "none",
                scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.8 },
            });
        }

        // Hero title mouse follow (desktop only)
        const heroTitle = document.querySelector(".hero-title");
        const hero = document.querySelector(".hero");
        if (heroTitle && hero) {
            hero.addEventListener("mousemove", (e) => {
                const x = (e.clientX / window.innerWidth - 0.5) * 14;
                const y = (e.clientY / window.innerHeight - 0.5) * 10;
                gsap.to(heroTitle, { x, y, duration: 1, ease: "power3.out" });
            });
            hero.addEventListener("mouseleave", () => {
                gsap.to(heroTitle, { x: 0, y: 0, duration: 1, ease: "power3.out" });
            });
        }

        // Cosmic orbs slow drift
        document.querySelectorAll(".cosmic-orb").forEach((orb, i) => {
            gsap.to(orb, {
                x: i % 2 === 0 ? 50 : -50,
                y: i % 2 === 0 ? -30 : 30,
                duration: 18 + i * 4,
                repeat: -1, yoyo: true, ease: "sine.inOut",
            });
        });

        // Light parallax on scene/split images (desktop only)
        document.querySelectorAll(".scene img").forEach((img) => {
            gsap.fromTo(img, { y: 0 }, {
                y: -18, ease: "none",
                scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: 1 },
            });
        });
        document.querySelectorAll(".split-image").forEach((el) => {
            const img = el.querySelector("img");
            if (!img) return;
            gsap.fromTo(img, { scale: 1.03, y: -10 }, {
                scale: 1, y: 10, ease: "none",
                scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1 },
            });
        });
    }

    /* ============================================================
       STATS — count-up + soft entry
       ============================================================ */
    document.querySelectorAll(".stats-grid > div").forEach((el, i) => {
        gsap.from(el, {
            y: 40 * M, opacity: 0, scale: 0.85,
            duration: 0.9 * D, ease: "power3.out", delay: i * 0.06,
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
    });
    document.querySelectorAll(".stat-num").forEach((el) => {
        const target = parseInt(el.textContent, 10);
        if (!isFinite(target)) return;
        const obj = { v: 0 };
        ScrollTrigger.create({
            trigger: el, start: "top 92%", once: true,
            onEnter: () => {
                gsap.to(obj, {
                    v: target, duration: 1.4 * D, ease: "power2.out",
                    onUpdate: () => { el.textContent = String(Math.round(obj.v)).padStart(2, "0"); },
                });
            },
        });
    });

    /* ============================================================
       SECTION HEADINGS + EYEBROWS
       ============================================================ */
    document.querySelectorAll("section h2").forEach((h) => {
        gsap.from(h, {
            y: 40 * M, opacity: 0,
            duration: 1.0 * D, ease: "power3.out",
            scrollTrigger: { trigger: h, start: "top 88%", once: true },
        });
    });
    document.querySelectorAll(".section-eyebrow").forEach((e) => {
        gsap.from(e, {
            opacity: 0, y: 14, duration: 0.7 * D, ease: "power2.out",
            scrollTrigger: { trigger: e, start: "top 94%", once: true },
        });
    });

    /* ============================================================
       SIGNATURE BUT GENTLE choreographies
       Magnitudes are dampened (M) so motion feels smooth, not janky
       ============================================================ */

    // Nav cards — soft 3D rise
    groupReveal("#part-cards", {
        opacity: 0, y: 50 * M, scale: 0.92, rotationX: -16 * M,
        transformPerspective: 1200, transformOrigin: "center bottom",
        duration: 0.9, ease: "power3.out",
    });

    // Intro phases — gentle spiral (small magnitudes)
    document.querySelectorAll("#intro .phases").forEach((wrap) => {
        const items = wrap.children;
        Array.from(items).forEach((el, i) => {
            gsap.from(el, {
                opacity: 0, scale: 0.85, rotation: (i - 1) * 6 * M, y: 40 * M,
                duration: 0.95 * D, ease: "power3.out", delay: i * 0.08,
                scrollTrigger: { trigger: wrap, start: "top 86%", once: true },
            });
        });
    });

    // Strategy phases — alternating side slide (whirl-lite)
    document.querySelectorAll("#strategy .phases").forEach((wrap) => {
        const items = wrap.children;
        Array.from(items).forEach((el, i) => {
            const left = i % 2 === 0;
            gsap.from(el, {
                opacity: 0, x: (left ? -1 : 1) * 80 * M, rotation: (left ? -1 : 1) * 8 * M, scale: 0.9,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.1,
                scrollTrigger: { trigger: wrap, start: "top 86%", once: true },
            });
        });
    });

    // Design phases (5) — fan reveal (small angles)
    document.querySelectorAll("#design .phases").forEach((wrap) => {
        const items = wrap.children;
        const total = items.length;
        Array.from(items).forEach((el, i) => {
            const a = -25 + (i / Math.max(total - 1, 1)) * 50;
            const rad = (a * Math.PI) / 180;
            gsap.from(el, {
                opacity: 0,
                x: Math.sin(rad) * 90 * M,
                y: 60 * M,
                rotation: a * 0.4 * M,
                scale: 0.9,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.08,
                scrollTrigger: { trigger: wrap, start: "top 86%", once: true },
            });
        });
    });

    // Problem cards — diagonal slide, alternating (gentle)
    document.querySelectorAll(".problems").forEach((wrap) => {
        const items = wrap.children;
        Array.from(items).forEach((el, i) => {
            const left = i % 2 === 0;
            gsap.from(el, {
                opacity: 0, x: (left ? -1 : 1) * 50 * M, y: 30 * M, rotation: (left ? -1 : 1) * 4 * M, scale: 0.95,
                duration: 0.8 * D, ease: "power3.out", delay: i * 0.05,
                scrollTrigger: { trigger: el, start: "top 92%", once: true },
            });
        });
    });

    // Recommendations — staircase from left
    document.querySelectorAll(".recs").forEach((wrap) => {
        const items = wrap.children;
        Array.from(items).forEach((el, i) => {
            gsap.from(el, {
                opacity: 0, x: -60 * M, skewX: 4 * M,
                duration: 0.7 * D, ease: "power3.out", delay: i * 0.05,
                scrollTrigger: { trigger: el, start: "top 94%", once: true },
            });
        });
    });

    // SWOT — Strengths slide left, Weaknesses slide right
    document.querySelectorAll(".swot").forEach((wrap) => {
        wrap.querySelectorAll(".swot-box").forEach((el, i) => {
            const isStrength = el.classList.contains("s");
            gsap.from(el, {
                opacity: 0,
                x: (isStrength ? -1 : 1) * 80 * M,
                rotationY: (isStrength ? -1 : 1) * 14 * M,
                transformPerspective: 1000,
                scale: 0.94,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.1,
                scrollTrigger: { trigger: wrap, start: "top 88%", once: true },
            });
        });
    });

    // Scene gallery — soft cascade with light rotation
    document.querySelectorAll(".scene-strip").forEach((wrap) => {
        wrap.querySelectorAll(".scene").forEach((el, i) => {
            gsap.from(el, {
                opacity: 0, y: 50 * M, scale: 0.9,
                rotation: ((i % 3) - 1) * 3 * M,
                duration: 0.95 * D, ease: "power3.out", delay: (i % 4) * 0.06,
                scrollTrigger: { trigger: el, start: "top 95%", once: true },
            });
        });
    });

    // Asset groups — alternate flip
    document.querySelectorAll(".assets").forEach((wrap) => {
        Array.from(wrap.children).forEach((el, i) => {
            const left = i % 2 === 0;
            gsap.from(el, {
                opacity: 0, rotationY: (left ? -1 : 1) * 30 * M,
                transformPerspective: 1200,
                transformOrigin: left ? "left center" : "right center",
                x: (left ? -1 : 1) * 30 * M,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.07,
                scrollTrigger: { trigger: el, start: "top 94%", once: true },
            });
        });
    });

    // Doc cards — bounce-in
    document.querySelectorAll(".docs-grid").forEach((wrap) => {
        Array.from(wrap.children).forEach((el, i) => {
            gsap.from(el, {
                opacity: 0, y: 50 * M, scale: 0.85, rotation: (i % 2 === 0 ? -3 : 3) * M,
                duration: 0.9 * D, ease: "back.out(1.4)", delay: i * 0.07,
                scrollTrigger: { trigger: el, start: "top 94%", once: true },
            });
        });
    });

    // Funnel rows — sweep with subtle skew
    document.querySelectorAll(".funnel-table").forEach((wrap) => {
        wrap.querySelectorAll(".ft-row:not(.head)").forEach((row, i) => {
            const left = i % 2 === 0;
            gsap.from(row, {
                opacity: 0, x: (left ? -1 : 1) * 80 * M, skewX: (left ? -1 : 1) * 3 * M,
                duration: 0.7 * D, ease: "power3.out", delay: i * 0.05,
                scrollTrigger: { trigger: row, start: "top 95%", once: true },
            });
        });
    });

    // Flow rows — wave with gentle depth
    document.querySelectorAll(".flow").forEach((wrap) => {
        wrap.querySelectorAll(".flow-row:not(.head)").forEach((row, i) => {
            gsap.from(row, {
                opacity: 0, y: 40 * M, rotationX: -8 * M, transformPerspective: 1200,
                duration: 0.9 * D, ease: "power3.out", delay: i * 0.07,
                scrollTrigger: { trigger: row, start: "top 95%", once: true },
            });
        });
    });

    // Rules grid — alternating diagonals (group by row)
    document.querySelectorAll(".rules").forEach((wrap) => {
        const cells = wrap.querySelectorAll("div:not(.head)");
        cells.forEach((c, i) => {
            const isLeft = i % 2 === 0;
            gsap.from(c, {
                opacity: 0, x: (isLeft ? -1 : 1) * 30 * M, y: 18 * M,
                duration: 0.55 * D, ease: "power2.out", delay: Math.floor(i / 2) * 0.05,
                scrollTrigger: { trigger: c, start: "top 96%", once: true },
            });
        });
    });

    // Verdict cards — soft burst
    document.querySelectorAll(".verdict").forEach((wrap) => {
        const items = wrap.querySelectorAll(".v-card");
        items.forEach((el, i) => {
            const angles = [-1, 0, 1];
            const a = angles[i] || 0;
            gsap.from(el, {
                opacity: 0, x: a * 60 * M, y: 40 * M, scale: 0.85,
                duration: 0.95 * D, ease: "back.out(1.3)", delay: i * 0.08,
                scrollTrigger: { trigger: wrap, start: "top 88%", once: true },
            });
        });
    });

    // AI tools — orbital lite
    document.querySelectorAll(".ai-tools").forEach((wrap) => {
        const items = wrap.children;
        const total = items.length;
        Array.from(items).forEach((el, i) => {
            const angle = (i / total) * 360;
            const rad = (angle * Math.PI) / 180;
            gsap.from(el, {
                opacity: 0, x: Math.cos(rad) * 60 * M, y: Math.sin(rad) * 30 * M, scale: 0.7,
                duration: 0.9 * D, ease: "back.out(1.4)", delay: i * 0.08,
                scrollTrigger: { trigger: wrap, start: "top 92%", once: true },
            });
        });
    });

    // AI tasks — alternate flip-in
    document.querySelectorAll(".ai-tasks").forEach((wrap) => {
        Array.from(wrap.children).forEach((el, i) => {
            const left = i % 2 === 0;
            gsap.from(el, {
                opacity: 0, rotationY: (left ? -1 : 1) * 22 * M,
                x: (left ? -1 : 1) * 50 * M, transformPerspective: 1200,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.1,
                scrollTrigger: { trigger: wrap, start: "top 90%", once: true },
            });
        });
    });

    // Panels — soft rise
    document.querySelectorAll(".panel").forEach((p) => {
        gsap.from(p, {
            opacity: 0, y: 40 * M, scale: 0.97,
            duration: 1.0 * D, ease: "power3.out",
            scrollTrigger: { trigger: p, start: "top 90%", once: true },
        });
    });

    // Splits — text rises, image swings in (gentle)
    document.querySelectorAll(".split").forEach((wrap) => {
        Array.from(wrap.children).forEach((c, i) => {
            const isImage = c.classList.contains("split-image");
            gsap.from(c, {
                opacity: 0,
                x: isImage ? (i === 0 ? -1 : 1) * 50 * M : 0,
                y: isImage ? 0 : 30 * M,
                rotationY: isImage ? (i === 0 ? -1 : 1) * 12 * M : 0,
                transformPerspective: 1200,
                scale: isImage ? 0.94 : 1,
                duration: 1.0 * D, ease: "power3.out", delay: i * 0.08,
                scrollTrigger: { trigger: wrap, start: "top 84%", once: true },
            });
        });
    });

    // Spec lists
    document.querySelectorAll(".spec").forEach((wrap) => {
        gsap.from(wrap.querySelectorAll("dt, dd"), {
            opacity: 0, x: -16 * M,
            duration: 0.5 * D, ease: "power2.out", stagger: 0.03,
            scrollTrigger: { trigger: wrap, start: "top 95%", once: true },
        });
    });

    // Timeline items
    document.querySelectorAll(".timeline").forEach((wrap) => {
        wrap.querySelectorAll(".tl-item").forEach((el, i) => {
            gsap.from(el, {
                opacity: 0, x: -30 * M, y: 16 * M, scale: 0.97,
                duration: 0.7 * D, ease: "power3.out", delay: i * 0.05,
                scrollTrigger: { trigger: el, start: "top 95%", once: true },
            });
        });
    });

    // Game header
    document.querySelectorAll(".game-header").forEach((wrap) => {
        const title = wrap.querySelector(".game-name");
        const tags = wrap.querySelectorAll(".tag");
        if (title) gsap.from(title, {
            opacity: 0, x: -40 * M, scale: 0.95, duration: 0.95 * D, ease: "power3.out",
            scrollTrigger: { trigger: wrap, start: "top 88%", once: true },
        });
        if (tags.length) gsap.from(tags, {
            opacity: 0, y: 14, scale: 0.85, duration: 0.55 * D, ease: "back.out(1.6)",
            stagger: 0.05, delay: 0.2,
            scrollTrigger: { trigger: wrap, start: "top 88%", once: true },
        });
    });

    /* ---------- Smooth scroll ---------- */
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener("click", (e) => {
            const id = a.getAttribute("href");
            if (id.length < 2) return;
            const target = document.querySelector(id);
            if (!target) return;
            e.preventDefault();
            const offset = 60;
            const top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: "smooth" });
        });
    });

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    /* ----------  RELIABILITY SAFETY NET  ----------
       Refresh ScrollTrigger after full load (covers lazy-loaded images
       that shift layout) and, as a last-resort sweep, force visibility
       on any element STILL stuck at opacity:0 only when its trigger
       zone has already been scrolled past. This intentionally avoids
       touching elements that are still below the fold — those are
       supposed to stay hidden until the user scrolls to them. */
    const SKIP_DECOR = ".cosmic-orb, .starfield, .progress, .fb, .page-bg, .falling-blocks, .hero-temple, .hero-vignette";
    const restoreVisible = () => {
        const vh = window.innerHeight;
        document.querySelectorAll('[style*="opacity"]').forEach((el) => {
            if (el.matches(SKIP_DECOR)) return;
            const op = parseFloat(getComputedStyle(el).opacity);
            if (op > 0.05) return;
            // Only restore if the element is in the current viewport or has
            // already been scrolled past — never reveal content the user
            // hasn't reached yet, that breaks the scroll-driven animations.
            const r = el.getBoundingClientRect();
            const triggerPassed = r.top < vh * 0.92;
            if (!triggerPassed) return;
            el.style.opacity = "";
            el.style.transform = "";
            el.style.translate = "";
            el.style.rotate = "";
            el.style.scale = "";
        });
    };
    const onReady = () => {
        ScrollTrigger.refresh(true);
        setTimeout(() => ScrollTrigger.refresh(true), 400);
        setTimeout(restoreVisible, 2000);
        setTimeout(restoreVisible, 4000);
    };
    if (document.readyState === "complete") {
        onReady();
    } else {
        window.addEventListener("load", onReady, { once: true });
    }

    /* Re-run the safety net after the user scrolls (debounced).
       This catches elements whose ScrollTrigger never fired even after
       they came into view — animation never plays in that edge case,
       so we just restore them once they're past the trigger zone. */
    let safetyTick = null;
    window.addEventListener("scroll", () => {
        if (safetyTick) return;
        safetyTick = setTimeout(() => {
            safetyTick = null;
            restoreVisible();
        }, 600);
    }, { passive: true });
})();
