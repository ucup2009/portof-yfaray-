/* ============================================================
   Exploded View Photo
   Splits every [data-explode] photo into numbered bands that lift
   apart on hover / tap, then snap back together. The photo plays
   a short automatic preview the first time it scrolls into view.
   ============================================================ */
(() => {
    'use strict';

    const stages = document.querySelectorAll('[data-explode]');
    if (!stages.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    stages.forEach(setup);

    function setup(stage) {
        if (stage.dataset.explodeBound === 'true') return;
        stage.dataset.explodeBound = 'true';

        const base = stage.querySelector('.explode-base');
        if (!base) return;

        let layers = [];
        let lastWidth = 0;
        let previewTimer = 0;
        let interacted = false;

        const build = () => {
            if (reduceMotion.matches) return;

            const rect = stage.getBoundingClientRect();
            if (!rect.height || !rect.width) return;

            const total = rect.height < 460 ? 4 : 5;
            const gap = Math.max(10, Math.min(30, Math.round(rect.height * 0.055)));
            const spreadX = Math.max(4, Math.min(12, rect.width * 0.02));
            const center = (total - 1) / 2;
            const src = base.currentSrc || base.src;

            layers.forEach((layer) => layer.remove());
            layers = [];

            for (let i = 0; i < total; i += 1) {
                const offset = i - center;

                const layer = document.createElement('div');
                layer.className = 'explode-layer';
                layer.setAttribute('aria-hidden', 'true');
                layer.style.setProperty('--ex-i', i);
                layer.style.setProperty('--ex-n', total);
                layer.style.setProperty('--ex-y', `${offset * gap}px`);
                layer.style.setProperty('--ex-x', `${offset * spreadX * 0.5}px`);
                layer.style.setProperty('--ex-rot', `${offset * -0.7}deg`);
                layer.style.setProperty('--ex-delay', `${Math.abs(offset) * 45 + 40}ms`);

                const slice = document.createElement('img');
                slice.src = src;
                slice.alt = '';
                slice.draggable = false;
                slice.className = 'explode-slice';

                const tag = document.createElement('span');
                tag.className = 'explode-tag';
                tag.textContent = String(i + 1).padStart(2, '0');

                layer.append(slice, tag);
                stage.append(layer);
                layers.push(layer);
            }

            lastWidth = rect.width;
        };

        const explode = () => {
            if (!layers.length) build();
            stage.classList.add('is-exploded');
        };

        const collapse = () => {
            stage.classList.remove('is-exploded');
        };

        if (base.complete) {
            build();
        } else {
            base.addEventListener('load', build, { once: true });
        }

        if (finePointer.matches) {
            stage.addEventListener('pointerenter', () => {
                interacted = true;
                window.clearTimeout(previewTimer);
                explode();
            });

            stage.addEventListener('pointerleave', () => {
                if (interacted) collapse();
            });
        } else {
            stage.addEventListener('click', () => {
                interacted = true;
                window.clearTimeout(previewTimer);
                stage.classList.toggle('is-exploded');
            });
        }

        if ('IntersectionObserver' in window && !reduceMotion.matches) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    observer.disconnect();
                    window.setTimeout(() => {
                        if (interacted) return;
                        window.clearTimeout(previewTimer);
                        explode();
                        previewTimer = window.setTimeout(() => {
                            if (!interacted) collapse();
                        }, 2600);
                    }, 900);
                });
            }, { threshold: 0.55 });

            observer.observe(stage);
        }

        let resizeTimer = 0;
        window.addEventListener('resize', () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                if (Math.abs(stage.getBoundingClientRect().width - lastWidth) > 2) build();
            }, 180);
        });
    }
})();
