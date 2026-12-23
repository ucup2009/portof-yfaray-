/* ============================================================
   Magnetic Typography
   Splits every [data-magnetic] heading into words and letters.
   Letters near the pointer are pulled toward it with a small
   spring, then settle back when the pointer leaves.
   ============================================================ */
(() => {
    'use strict';

    const headings = document.querySelectorAll('[data-magnetic]');
    if (!headings.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (reduceMotion.matches || !finePointer.matches) return;

    const wrapText = (node) => {
        const frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(part));
                return;
            }

            const word = document.createElement('span');
            word.className = 'magnet-word';

            Array.from(part).forEach((letter) => {
                const char = document.createElement('span');
                char.className = 'magnet-char';
                char.textContent = letter;
                word.appendChild(char);
            });

            frag.appendChild(word);
        });
        node.replaceWith(frag);
    };

    const split = (element) => {
        Array.from(element.childNodes).forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                wrapText(node);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                split(node);
            }
        });
    };

    headings.forEach((heading) => {
        split(heading);

        const letters = Array.from(heading.querySelectorAll('.magnet-char')).map((el) => ({
            el,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0
        }));

        if (!letters.length) return;

        const pointer = { x: -9999, y: -9999, active: false };
        let running = false;
        let rafId = 0;
        let lastTime = 0;

        const radius = () => (parseFloat(getComputedStyle(heading).fontSize) || 48) * 2.2;

        const frame = (now) => {
            const dt = Math.min(0.033, Math.max(0.008, (now - lastTime) / 1000));
            lastTime = now;

            const reach = radius();
            const bounds = heading.getBoundingClientRect();
            const inZone = pointer.active
                && pointer.x > bounds.left - reach
                && pointer.x < bounds.right + reach
                && pointer.y > bounds.top - reach
                && pointer.y < bounds.bottom + reach;

            const stiffness = 190;
            const damping = Math.exp(-14 * dt);
            let busy = false;

            letters.forEach((letter) => {
                let targetX = 0;
                let targetY = 0;

                if (inZone) {
                    const rect = letter.el.getBoundingClientRect();
                    const cx = rect.left + rect.width / 2 - letter.x;
                    const cy = rect.top + rect.height / 2 - letter.y;
                    const dx = pointer.x - cx;
                    const dy = pointer.y - cy;
                    const dist = Math.hypot(dx, dy);

                    if (dist < reach) {
                        const pull = (1 - dist / reach) * 0.5;
                        targetX = dx * pull;
                        targetY = dy * pull;
                    }
                }

                letter.vx += (targetX - letter.x) * stiffness * dt;
                letter.vy += (targetY - letter.y) * stiffness * dt;
                letter.vx *= damping;
                letter.vy *= damping;
                letter.x += letter.vx * dt;
                letter.y += letter.vy * dt;

                const settled = targetX === 0 && targetY === 0
                    && Math.abs(letter.x) < 0.02 && Math.abs(letter.y) < 0.02
                    && Math.abs(letter.vx) < 0.02 && Math.abs(letter.vy) < 0.02;

                if (settled) {
                    letter.x = 0;
                    letter.y = 0;
                    letter.vx = 0;
                    letter.vy = 0;
                    if (letter.el.style.transform) letter.el.style.transform = '';
                } else {
                    letter.el.style.transform = `translate3d(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px, 0)`;
                    busy = true;
                }
            });

            if (busy || inZone) {
                rafId = window.requestAnimationFrame(frame);
            } else {
                running = false;
                rafId = 0;
            }
        };

        const start = () => {
            if (running) return;
            running = true;
            lastTime = performance.now();
            rafId = window.requestAnimationFrame(frame);
        };

        window.addEventListener('pointermove', (event) => {
            if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;

            pointer.x = event.clientX;
            pointer.y = event.clientY;
            pointer.active = true;

            if (!running) {
                const bounds = heading.getBoundingClientRect();
                const reach = radius();
                const near = pointer.x > bounds.left - reach
                    && pointer.x < bounds.right + reach
                    && pointer.y > bounds.top - reach
                    && pointer.y < bounds.bottom + reach;
                if (!near) return;
            }

            start();
        }, { passive: true });

        document.addEventListener('mouseleave', () => {
            pointer.active = false;
        });

        window.addEventListener('blur', () => {
            pointer.active = false;
        });

        // Stop an idle loop if the tab is hidden.
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
                running = false;
            }
        });
    });
})();
