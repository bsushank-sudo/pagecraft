export function generateRuntimeJs(): string {
  return `(function () {
  var page = document.querySelector('.pc-page');
  if (!page) return;

  var mode = page.getAttribute('data-mode') || 'scroll';
  var ambient = page.getAttribute('data-ambient') || 'none';
  var enableParallax = page.getAttribute('data-parallax') === 'true';
  var showProgress = page.getAttribute('data-progress') === 'true';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sections = Array.prototype.slice.call(page.querySelectorAll('.pc-section'));
  var progressBar = document.querySelector('.pc-progress-bar');

  // --- Intro Reveal (Envelope / Curtain) ---
  var revealOverlay = document.querySelector('.pc-reveal-overlay');
  var revealOpened = false;
  if (revealOverlay) {
    var openBtn = revealOverlay.querySelector('.pc-reveal-btn');
    var openReveal = function () {
      if (revealOpened) return;
      revealOpened = true;
      revealOverlay.classList.add('is-open');
      revealOverlay.setAttribute('aria-hidden', 'true');
      var main = page.querySelector('.pc-sections');
      if (main) {
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
      activateInitial();
    };
    if (openBtn) {
      openBtn.addEventListener('click', openReveal);
      openBtn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openReveal();
        }
      });
    }
  }

  // --- Typewriter helper (emoji-safe, replayable) ---
  var activeTwTimers = [];
  function clearTypewriterTimers() {
    while (activeTwTimers.length > 0) {
      var id = activeTwTimers.pop();
      clearTimeout(id);
      clearInterval(id);
    }
  }

  function runTypewriter(section) {
    if (reducedMotion) return;
    var nodes = section.querySelectorAll('[data-entrance="typewriter"]');
    nodes.forEach(function (node) {
      if (node.getAttribute('data-tw-done') === 'true') return;
      node.setAttribute('data-tw-done', 'true');
      var target = node.querySelector('.pc-md') || node;
      var originalHtml = node.getAttribute('data-tw-html') || target.innerHTML;
      node.setAttribute('data-tw-html', originalHtml);
      var fullText = node.getAttribute('data-tw-text') || (target.textContent || '');
      node.setAttribute('data-tw-text', fullText);
      var chars = Array.from(fullText);
      if (!fullText.trim()) return;
      var delay = parseInt(node.getAttribute('data-delay') || '0', 10) || 0;
      var duration = parseInt(node.getAttribute('data-dur') || '900', 10) || 900;
      var stepMs = Math.max(16, Math.min(60, Math.floor(duration / Math.max(1, chars.length))));
      target.textContent = '';
      var idx = 0;
      var delayTimer = setTimeout(function () {
        var timer = setInterval(function () {
          idx += 1;
          target.textContent = chars.slice(0, idx).join('');
          if (idx >= chars.length) {
            clearInterval(timer);
            target.innerHTML = originalHtml;
          }
        }, stepMs);
        activeTwTimers.push(timer);
      }, delay);
      activeTwTimers.push(delayTimer);
    });
  }

  function revealSection(section) {
    section.classList.add('is-visible');
    runTypewriter(section);
  }

  // --- Scroll mode ---
  function setupScrollMode() {
    if (!('IntersectionObserver' in window) || reducedMotion) {
      sections.forEach(revealSection);
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revealSection(entry.target);
          }
        });
      },
      { threshold: 0.01 }
    );
    sections.forEach(function (sec) {
      observer.observe(sec);
    });

    if (sections[0]) {
      revealSection(sections[0]);
    }

    var parallaxItems = enableParallax && !reducedMotion
      ? Array.prototype.slice.call(page.querySelectorAll('[data-parallax-speed]'))
      : [];

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
        var docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (showProgress && progressBar) {
          progressBar.style.width = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) + '%';
        }
        if (parallaxItems.length > 0) {
          parallaxItems.forEach(function (el) {
            var speed = parseFloat(el.getAttribute('data-parallax-speed') || '0');
            if (!speed) return;
            var sec = el.closest('.pc-section');
            if (!sec) return;
            var rect = sec.getBoundingClientRect();
            var centerDelta = rect.top + rect.height / 2 - window.innerHeight / 2;
            var shift = Math.max(-48, Math.min(48, centerDelta * speed * -0.14));
            var baseRot = parseFloat(el.getAttribute('data-rotation') || '0') || 0;
            el.style.transform = 'translateY(' + shift.toFixed(1) + 'px) rotate(' + baseRot + 'deg)';
          });
        }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --- Deck mode ---
  var currentSlide = 0;
  var goToSlide = function (_idx) {};

  function resolveHashIndex(hash) {
    if (!hash) return -1;
    var slideMatch = /^#slide-(\\d+)$/.exec(hash);
    if (slideMatch) {
      return Math.max(0, Math.min(sections.length - 1, parseInt(slideMatch[1], 10) - 1));
    }
    var idTarget = hash.slice(1);
    return sections.findIndex(function (s) {
      return s.getAttribute('data-section-id') === idTarget;
    });
  }

  function setupDeckMode() {
    var prevBtn = document.querySelector('.pc-deck-prev');
    var nextBtn = document.querySelector('.pc-deck-next');
    var counter = document.querySelector('.pc-deck-counter');
    var dots = Array.prototype.slice.call(document.querySelectorAll('.pc-deck-dot'));

    function syncHash(index) {
      try {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#slide-' + (index + 1));
        }
      } catch (_err) {
        // ignore sandboxed srcDoc history restriction
      }
    }

    goToSlide = function (nextIndex) {
      if (sections.length === 0) return;
      clearTypewriterTimers();
      var clamped = Math.max(0, Math.min(sections.length - 1, nextIndex));
      currentSlide = clamped;
      sections.forEach(function (sec, idx) {
        sec.classList.toggle('is-active', idx === currentSlide);
        sec.classList.toggle('is-before', idx < currentSlide);
        if (idx === currentSlide) {
          sec.querySelectorAll('[data-tw-done]').forEach(function (n) {
            n.removeAttribute('data-tw-done');
            var orig = n.getAttribute('data-tw-html');
            if (orig !== null) {
              var tgt = n.querySelector('.pc-md') || n;
              tgt.innerHTML = orig;
            }
          });
          sec.classList.remove('is-visible');
          void sec.offsetWidth;
          revealSection(sec);
          sec.scrollTop = 0;
        }
      });
      if (prevBtn) prevBtn.disabled = currentSlide === 0;
      if (nextBtn) nextBtn.disabled = currentSlide === sections.length - 1;
      if (counter) counter.textContent = (currentSlide + 1) + ' / ' + sections.length;
      dots.forEach(function (dot, idx) {
        dot.classList.toggle('is-active', idx === currentSlide);
      });
      if (showProgress && progressBar) {
        var pct = sections.length > 1 ? (currentSlide / (sections.length - 1)) * 100 : 100;
        progressBar.style.width = pct + '%';
      }
      syncHash(currentSlide);
    };

    var initialHashIdx = resolveHashIndex(window.location.hash || '');
    if (initialHashIdx >= 0) {
      currentSlide = initialHashIdx;
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goToSlide(currentSlide - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToSlide(currentSlide + 1); });
    dots.forEach(function (dot, idx) {
      dot.addEventListener('click', function () { goToSlide(idx); });
    });

    document.addEventListener('keydown', function (e) {
      if (modalBackdrop && !modalBackdrop.hidden) return;
      if (revealOverlay && !revealOverlay.classList.contains('is-open')) return;
      var targetTag = e.target && e.target.tagName ? e.target.tagName : '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(targetTag)) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToSlide(currentSlide + 1);
      } else if (e.key === ' ') {
        if (/^(BUTTON|A)$/.test(targetTag)) return;
        e.preventDefault();
        goToSlide(currentSlide + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(currentSlide - 1);
      }
    });

    var touchStartX = 0;
    var touchStartY = 0;
    page.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches[0]) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    page.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) goToSlide(currentSlide + 1);
        else goToSlide(currentSlide - 1);
      }
    }, { passive: true });

    var wheelLocked = false;
    page.addEventListener('wheel', function (e) {
      if (modalBackdrop && !modalBackdrop.hidden) return;
      if (revealOverlay && !revealOverlay.classList.contains('is-open')) return;
      var activeSec = sections[currentSlide];
      if (activeSec) {
        var canScrollDown = activeSec.scrollTop + activeSec.clientHeight < activeSec.scrollHeight - 4;
        var canScrollUp = activeSec.scrollTop > 4;
        if ((e.deltaY > 0 && canScrollDown) || (e.deltaY < 0 && canScrollUp)) {
          return;
        }
      }
      if (wheelLocked || Math.abs(e.deltaY) < 28) return;
      wheelLocked = true;
      if (e.deltaY > 0) goToSlide(currentSlide + 1);
      else goToSlide(currentSlide - 1);
      setTimeout(function () { wheelLocked = false; }, 520);
    }, { passive: true });

    goToSlide(currentSlide);
  }

  function activateInitial() {
    if (mode === 'deck') {
      setupDeckMode();
    } else {
      setupScrollMode();
    }
  }

  if (!revealOverlay) {
    activateInitial();
  }

  // --- Copy to clipboard (only shows Copied! on real success) ---
  function showCopied(btn) {
    var origLabel = btn.getAttribute('data-orig-label');
    if (origLabel === null) {
      origLabel = btn.textContent || '';
      btn.setAttribute('data-orig-label', origLabel);
    }
    btn.textContent = 'Copied!';
    setTimeout(function () {
      btn.textContent = origLabel;
    }, 1400);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-copy]') : null;
    if (!btn) return;
    var val = btn.getAttribute('data-copy') || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(
        function () { showCopied(btn); },
        function () { if (fallbackCopy(val)) showCopied(btn); }
      );
    } else if (fallbackCopy(val)) {
      showCopied(btn);
    }
  });

  // --- Goto section & internal anchor links ---
  function jumpToSection(targetId) {
    var idx = sections.findIndex(function (s) {
      return s.getAttribute('data-section-id') === targetId;
    });
    if (idx === -1) return false;
    if (mode === 'deck') {
      goToSlide(idx);
    } else {
      var tall = sections[idx].scrollHeight > window.innerHeight;
      sections[idx].scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: tall ? 'start' : 'center',
      });
    }
    return true;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-goto]') : null;
    if (btn) {
      var targetId = btn.getAttribute('data-goto');
      if (targetId) jumpToSection(targetId);
      return;
    }
    var anchor = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (anchor && mode === 'deck') {
      var href = anchor.getAttribute('href') || '';
      var idx = resolveHashIndex(href);
      if (idx >= 0) {
        e.preventDefault();
        goToSlide(idx);
      }
    }
  });

  // --- Accessible Detail Modal ---
  var modalBackdrop = document.querySelector('.pc-modal-backdrop');
  var modalTitle = modalBackdrop ? modalBackdrop.querySelector('.pc-modal-title') : null;
  var modalBody = modalBackdrop ? modalBackdrop.querySelector('.pc-modal-body') : null;
  var modalImg = modalBackdrop ? modalBackdrop.querySelector('.pc-modal-image') : null;
  var modalClose = modalBackdrop ? modalBackdrop.querySelector('.pc-modal-close') : null;
  var lastModalTrigger = null;

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    if (modalImg) modalImg.removeAttribute('src');
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
      lastModalTrigger = null;
    }
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target && e.target.closest ? e.target.closest('[data-modal-id]') : null;
    if (!trigger || !modalBackdrop) return;
    var modalId = trigger.getAttribute('data-modal-id');
    var payload = document.getElementById('modal-data-' + modalId);
    if (!payload) return;
    lastModalTrigger = trigger;
    if (modalTitle) modalTitle.textContent = payload.getAttribute('data-title') || '';
    if (modalBody) modalBody.innerHTML = payload.innerHTML;
    var imgSrc = payload.getAttribute('data-image');
    if (modalImg) {
      if (imgSrc) {
        modalImg.setAttribute('src', imgSrc);
        modalImg.setAttribute('alt', payload.getAttribute('data-title') || '');
        modalImg.hidden = false;
      } else {
        modalImg.removeAttribute('src');
        modalImg.hidden = true;
      }
    }
    modalBackdrop.hidden = false;
    if (modalClose) modalClose.focus();
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', function (e) {
      if (e.target === modalBackdrop) closeModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalBackdrop && !modalBackdrop.hidden) {
      closeModal();
    }
  });

  // --- Ambient Particles ---
  var ambientLayer = document.querySelector('.pc-ambient-layer');
  if (ambientLayer && !reducedMotion) {
    if (ambient === 'sparkles' || ambient === 'petals' || ambient === 'hearts') {
      var glyph = ambient === 'hearts' ? '♥' : ambient === 'petals' ? '✿' : '✦';
      var count = ambient === 'sparkles' ? 18 : 16;
      for (var i = 0; i < count; i++) {
        var span = document.createElement('span');
        span.className = 'pc-particle' + (ambient === 'sparkles' ? ' pc-particle-sparkle' : '');
        span.textContent = glyph;
        span.style.left = (Math.random() * 98) + '%';
        if (ambient === 'sparkles') {
          span.style.top = (Math.random() * 96) + '%';
          span.style.fontSize = (10 + Math.random() * 12) + 'px';
          span.style.animationDuration = (2.6 + Math.random() * 3.4) + 's';
        } else {
          span.style.fontSize = (14 + Math.random() * 14) + 'px';
          span.style.color = ambient === 'hearts' ? 'var(--pc-accent)' : '#f472b6';
          span.style.animationDuration = (7 + Math.random() * 8) + 's';
        }
        span.style.animationDelay = (-Math.random() * 8) + 's';
        ambientLayer.appendChild(span);
      }
    }
  }

  // --- Auto-play / Auto-scroll controller (for in-app preview & clean video export) ---
  var autoplayActive = false;
  var autoplayTimers = [];
  var autoplayRafId = 0;

  function notifyParent(payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    } catch (_err) {
      // ignore postMessage errors in restricted hosts
    }
  }

  function stopAutoplay(emitStopped) {
    autoplayActive = false;
    while (autoplayTimers.length > 0) {
      clearTimeout(autoplayTimers.pop());
    }
    if (autoplayRafId) {
      cancelAnimationFrame(autoplayRafId);
      autoplayRafId = 0;
    }
    if (emitStopped) {
      notifyParent({ type: 'pc-autoplay-stopped' });
    }
  }

  function scheduleAutoplay(fn, ms) {
    var id = setTimeout(function () {
      if (!autoplayActive) return;
      fn();
    }, ms);
    autoplayTimers.push(id);
  }

  function smoothScrollCurve(t) {
    var r = 0.08;
    var v = 1 / (1 - r);
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < r) return 0.5 * v * ((t * t) / r);
    if (t <= 1 - r) return 0.5 * v * r + v * (t - r);
    var u = 1 - t;
    return 1 - 0.5 * v * ((u * u) / r);
  }

  function runDeckAutoplay(slideHoldMs) {
    if (sections.length === 0) {
      stopAutoplay(false);
      notifyParent({ type: 'pc-autoplay-done' });
      return;
    }
    var idx = 0;
    goToSlide(0);
    notifyParent({ type: 'pc-slide-progress', current: 1, total: sections.length });

    function stepNext() {
      if (!autoplayActive) return;
      if (idx >= sections.length - 1) {
        stopAutoplay(false);
        notifyParent({ type: 'pc-autoplay-done' });
        return;
      }
      idx += 1;
      goToSlide(idx);
      notifyParent({ type: 'pc-slide-progress', current: idx + 1, total: sections.length });
      scheduleAutoplay(stepNext, slideHoldMs);
    }

    scheduleAutoplay(stepNext, slideHoldMs);
  }

  function runScrollAutoplay(slideHoldMs) {
    window.scrollTo(0, 0);
    if (sections[0]) revealSection(sections[0]);
    notifyParent({ type: 'pc-slide-progress', current: 1, total: sections.length });

    var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var totalDuration = Math.max(2400, Math.max(1, sections.length) * slideHoldMs);

    if (maxScroll < 8) {
      scheduleAutoplay(function () {
        stopAutoplay(false);
        notifyParent({ type: 'pc-autoplay-done' });
      }, totalDuration);
      return;
    }

    var lastReported = 1;
    scheduleAutoplay(function () {
      var startTime = performance.now();
      function tick(now) {
        if (!autoplayActive) return;
        var t = Math.min(1, (now - startTime) / totalDuration);
        var eased = smoothScrollCurve(t);
        window.scrollTo(0, eased * maxScroll);

        // Reveal sections & report progress as they glide past the viewport center
        var mid = window.innerHeight * 0.5;
        var closest = 0;
        var bestDist = Infinity;
        for (var s = 0; s < sections.length; s++) {
          var rect = sections[s].getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
            revealSection(sections[s]);
          }
          var dist = Math.abs(rect.top + rect.height / 2 - mid);
          if (dist < bestDist) {
            bestDist = dist;
            closest = s;
          }
        }
        if (closest + 1 !== lastReported) {
          lastReported = closest + 1;
          notifyParent({ type: 'pc-slide-progress', current: lastReported, total: sections.length });
        }

        if (t < 1) {
          autoplayRafId = requestAnimationFrame(tick);
        } else {
          autoplayRafId = 0;
          scheduleAutoplay(function () {
            stopAutoplay(false);
            notifyParent({ type: 'pc-autoplay-done' });
          }, 1100);
        }
      }
      autoplayRafId = requestAnimationFrame(tick);
    }, 900);
  }

  function startAutoplay(rawHoldMs) {
    stopAutoplay(false);
    autoplayActive = true;
    var slideHoldMs = Math.max(1200, Math.min(12000, Number(rawHoldMs) || 3200));

    // If modal is open, close it cleanly first so the recording is unobstructed
    if (modalBackdrop && !modalBackdrop.hidden) {
      closeModal();
    }

    var begin = function () {
      if (!autoplayActive) return;
      if (mode === 'deck') runDeckAutoplay(slideHoldMs);
      else runScrollAutoplay(slideHoldMs);
    };

    if (revealOverlay && !revealOverlay.classList.contains('is-open')) {
      notifyParent({ type: 'pc-slide-progress', current: 0, total: sections.length });
      scheduleAutoplay(function () {
        if (typeof openReveal === 'function') openReveal();
        scheduleAutoplay(begin, 850);
      }, 1100);
    } else {
      begin();
    }
  }

  window.addEventListener('message', function (e) {
    var data = e && e.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'pc-autoplay-start') {
      startAutoplay(data.slideHoldMs);
    } else if (data.type === 'pc-autoplay-stop') {
      stopAutoplay(true);
    }
  });
})();`;
}
