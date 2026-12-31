/* ZOHAR — the entire client runtime. No framework, no dependencies.
   Everything here is progressive: the page is complete and readable without it. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Preview deployments contain every locale on one Vercel hostname. Keep
     language changes inside that deployment so review never jumps to the
     older production domains. Production links remain absolute and keep the
     approved two-domain locale architecture unchanged. */
  if (/\.vercel\.app$/i.test(window.location.hostname)) {
    Array.prototype.forEach.call(document.querySelectorAll("a[data-preview-href]"), function (link) {
      link.setAttribute("href", link.getAttribute("data-preview-href"));
    });
  }

  /* ── menu sheet: focus trap, scroll lock, Escape ───────────────────── */
  var burger = document.getElementById("burger");
  var sheet = document.getElementById("sheet");
  var sheetClose = document.getElementById("sheetClose");
  var langBtn = document.getElementById("langBtn");
  var lastFocus = null;

  function focusables(el) {
    return Array.prototype.filter.call(
      el.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'),
      function (n) { return n.offsetParent !== null; });
  }
  function openSheet() {
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.hidden = false; sheet.classList.add("open");
    document.documentElement.style.overflow = "hidden";
    if (burger) burger.setAttribute("aria-expanded", "true");
    if (langBtn) langBtn.setAttribute("aria-expanded", "true");
    var f = focusables(sheet); if (f.length) f[0].focus();
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove("open"); sheet.hidden = true;
    document.documentElement.style.overflow = "";
    if (burger) burger.setAttribute("aria-expanded", "false");
    if (langBtn) langBtn.setAttribute("aria-expanded", "false");
    if (lastFocus) lastFocus.focus();
  }
  if (burger) burger.addEventListener("click", openSheet);
  if (langBtn) langBtn.addEventListener("click", openSheet);
  if (sheetClose) sheetClose.addEventListener("click", closeSheet);
  if (sheet) {
    sheet.addEventListener("click", function (e) {
      if (e.target.tagName === "A") closeSheet();
    });
    document.addEventListener("keydown", function (e) {
      if (sheet.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
      if (e.key !== "Tab") return;
      var f = focusables(sheet); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ── work rail: native scrolling, correct RTL key mapping ──────────── */
  var rail = document.getElementById("rail");
  if (rail) {
    var rtl = getComputedStyle(rail).direction === "rtl";
    var dots = document.getElementById("dots");
    function step(dir) { /* dir +1 always means further into the list */
      var card = rail.firstElementChild; if (!card) return;
      var w = card.getBoundingClientRect().width + 20;
      rail.scrollBy({ left: (rtl ? -1 : 1) * dir * w,
        behavior: reduce.matches ? "auto" : "smooth" });
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-rail]"), function (b) {
      b.addEventListener("click", function () { step(b.dataset.rail === "next" ? 1 : -1); });
    });
    rail.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(rtl ? -1 : 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); step(rtl ? 1 : -1); }
      else if (e.key === "Home") { e.preventDefault(); rail.scrollTo({ left: 0 }); }
      else if (e.key === "End") { e.preventDefault();
        rail.scrollTo({ left: rtl ? -rail.scrollWidth : rail.scrollWidth }); }
    });
    if (dots) {
      var btns = Array.prototype.slice.call(dots.querySelectorAll("button"));
      btns.forEach(function (d, i) {
        d.addEventListener("click", function () {
          var c = rail.children[i]; if (!c) return;
          rail.scrollTo({ left: rtl ? -(rail.scrollWidth - c.offsetLeft - c.offsetWidth) : c.offsetLeft,
            behavior: reduce.matches ? "auto" : "smooth" });
        });
      });
      rail.addEventListener("scroll", function () {
        var card = rail.firstElementChild; if (!card) return;
        var w = card.getBoundingClientRect().width + 20;
        var i = Math.round(Math.abs(rail.scrollLeft) / w);
        btns.forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); });
      }, { passive: true });
    }
  }

  /* ── project brief ─────────────────────────────────────────────────────
        Answers live only in the page. The visitor reviews them, then chooses
        WhatsApp or email; the site never posts them to a server. Using a
        same-tab location handoff (rather than window.open) keeps the action
        reliable in iOS Safari and avoids popup blockers. ─────────────── */
  var brief = document.getElementById("briefForm");
  if (brief) {
    var steps = Array.prototype.slice.call(brief.querySelectorAll("[data-brief-step]"));
    var fields = steps.map(function (step) { return step.querySelector("textarea"); });
    var err = brief.querySelector(".err");
    var next = brief.querySelector("[data-brief-next]");
    var back = brief.querySelector("[data-brief-back]");
    var nav = brief.querySelector("[data-brief-nav]");
    var review = brief.querySelector("[data-brief-review]");
    var edit = brief.querySelector("[data-brief-edit]");
    var stepLabel = document.getElementById("briefStepLabel");
    var progress = brief.querySelector(".prog");
    var bars = Array.prototype.slice.call(progress.querySelectorAll("i"));
    var index = 0;

    brief.dataset.enhanced = "true";

    function stepText(current) {
      return (brief.dataset.stepTemplate || "{current} / {total}")
        .replace("{current}", String(current)).replace("{total}", String(steps.length));
    }
    function clearError(field) {
      if (field) field.removeAttribute("aria-invalid");
      err.textContent = ""; err.dataset.show = "0";
    }
    function showStep(n) {
      index = Math.max(0, Math.min(n, steps.length - 1));
      steps.forEach(function (step, i) { step.hidden = i !== index; });
      review.hidden = true; nav.hidden = false;
      back.hidden = index === 0;
      next.textContent = index === steps.length - 1 ? next.dataset.reviewLabel : next.dataset.nextLabel;
      stepLabel.textContent = stepText(index + 1);
      progress.setAttribute("aria-valuenow", String(index + 1));
      bars.forEach(function (bar, i) { bar.dataset.active = i <= index ? "true" : "false"; });
      clearError(fields[index]);
    }
    function validCurrent() {
      var field = fields[index];
      var value = (field.value || "").trim();
      var min = Number(field.dataset.minlength || 0);
      var message = "";
      if (field.required && !value) message = err.dataset.empty;
      else if (value && value.length < min) message = err.dataset.short;
      if (!message) { clearError(field); return true; }
      err.textContent = message; err.dataset.show = "1";
      field.setAttribute("aria-invalid", "true"); field.focus();
      return false;
    }
    function labelsAndAnswers() {
      return steps.map(function (step, i) {
        return {
          label: (step.querySelector("legend").textContent || "").trim(),
          answer: (fields[i].value || "").trim() || "—"
        };
      });
    }
    function composeBrief() {
      var blocks = labelsAndAnswers().map(function (item, i) {
        return (i + 1) + ". " + item.label + "\n" + item.answer;
      });
      return brief.dataset.messageTitle + "\n\n" + blocks.join("\n\n");
    }
    function showReview() {
      labelsAndAnswers().forEach(function (item, i) {
        var target = review.querySelector('[data-brief-answer="' + i + '"]');
        if (target) target.textContent = item.answer;
      });
      steps.forEach(function (step) { step.hidden = true; });
      nav.hidden = true; review.hidden = false;
      stepLabel.textContent = brief.querySelector("[data-brief-review] h3").textContent;
      bars.forEach(function (bar) { bar.dataset.active = "true"; });
      progress.setAttribute("aria-valuenow", String(steps.length));
      review.querySelector("button").focus();
    }

    next.dataset.nextLabel = next.textContent;
    next.dataset.reviewLabel = brief.dataset.reviewLabel;
    showStep(0);
    next.addEventListener("click", function () {
      if (!validCurrent()) return;
      if (index === steps.length - 1) showReview();
      else { showStep(index + 1); fields[index].focus(); }
    });
    back.addEventListener("click", function () { showStep(index - 1); fields[index].focus(); });
    edit.addEventListener("click", function () { showStep(0); fields[0].focus(); });
    fields.forEach(function (field) {
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true" && field.value.trim()) clearError(field);
      });
    });
    brief.addEventListener("submit", function (e) { e.preventDefault(); });
    Array.prototype.forEach.call(brief.querySelectorAll("[data-brief-send]"), function (button) {
      button.addEventListener("click", function () {
        var message = composeBrief();
        var destination = "";
        if (button.dataset.briefSend === "whatsapp" && brief.dataset.whatsapp) {
          destination = "https://wa.me/" + brief.dataset.whatsapp + "?text=" + encodeURIComponent(message);
        } else if (button.dataset.briefSend === "email" && brief.dataset.email) {
          destination = "mailto:" + brief.dataset.email + "?subject=" +
            encodeURIComponent(brief.dataset.emailSubject) + "&body=" + encodeURIComponent(message);
        }
        if (destination) window.location.href = destination;
        else {
          err.textContent = err.dataset.disabled; err.dataset.show = "1";
          button.focus();
        }
      });
    });
  }

  /* ── hero stage motion ───────────────────────────────────────────────────
        Nothing is fetched until motion is both PERMITTED and NEEDED.
          permitted = not prefers-reduced-motion AND not Save-Data
          needed    = the stage is near the viewport and the tab is visible
        The <source> elements ship with data-src, so until this promotes them
        the <video autoplay> has no resolvable source and downloads zero bytes.
        Only one of the desktop/mobile pair can ever match, so they never both
        load. The control now lives outside the stage, so it is looked up from
        the document rather than from within the frame. */
  var stage = document.querySelector("[data-hero-motion]");
  if (stage) {
    var vid = stage.querySelector("video");
    var btn = document.querySelector("[data-motion-toggle]");
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    var wanted = !reduce.matches && !saveData;
    var armed = false, paused = false, ended = false;

    // The complete desktop captures follow the existing film's crossfades.
    // Their responsive box sits beside the copy, independently of the video's
    // cover-fit background. Mobile keeps its approved film and poster.
    var desktopMotion = window.matchMedia("(min-width:1001px)");
    var projects = stage.querySelector("[data-hero-projects]");
    var shots = projects ? Array.prototype.slice.call(projects.querySelectorAll("img")) : [];
    var shotsRequested = false, shotsReady = false, compositionFrame = 0;
    function paintProjects() {
      compositionFrame = 0;
      if (!shotsReady || !desktopMotion.matches) return;
      var time = vid.currentTime;
      // The poster occupies both ends; the same 550ms fade joins every shot.
      var fade = .55, step = 2.45, finish = step * (shots.length + 1);
      var visibility = Math.max(0, Math.min(1, (time - step) / fade, (finish + fade - time) / fade));
      projects.style.opacity = String(visibility);
      shots.forEach(function (shot, i) {
        var start = step * (i + 1), end = start + step;
        // Keep the outgoing shot opaque underneath the incoming one. Fading
        // both at once exposes the dark canvas and causes a brightness dip.
        var alpha = time < end + fade ? Math.max(0, Math.min(1, (time - start) / fade)) : 0;
        // The parent supplies the first/last fade against the studio poster.
        if (i === 0 && time < start + fade) alpha = 1;
        if (i === shots.length - 1 && time >= end) alpha = 1;
        shot.style.opacity = String(alpha);
      });
      if (!vid.paused && !vid.ended) compositionFrame = requestAnimationFrame(paintProjects);
    }
    function refreshComposition() {
      if (compositionFrame) cancelAnimationFrame(compositionFrame);
      compositionFrame = 0;
      paintProjects();
    }
    function prepareProjects() {
      if (!desktopMotion.matches || shotsRequested || !shots.length) return;
      shotsRequested = true;
      Promise.all(shots.map(function (shot) {
        return new Promise(function (resolve, reject) {
          shot.onload = function () {
            // Keep the studio poster until every foreground image is decoded,
            // not merely downloaded; the first visible frame must be ready.
            if (shot.decode) shot.decode().then(resolve, reject);
            else resolve();
          };
          shot.onerror = reject;
          shot.src = shot.dataset.projectSrc;
        });
      })).then(function () {
        shotsReady = true;
        stage.setAttribute("data-full-projects", "1");
        refreshComposition();
      }).catch(function () { /* Keep the original film if a capture fails. */ });
    }
    desktopMotion.addEventListener("change", function () {
      if (armed) prepareProjects();
      refreshComposition();
    });
    vid.addEventListener("playing", refreshComposition);
    vid.addEventListener("seeked", refreshComposition);
    vid.addEventListener("pause", refreshComposition);
    vid.addEventListener("ended", refreshComposition);

    /* The film plays ONCE and comes to rest on its final frame. That frame is
       also the poster, rendered from the same scene at the same timestamp, so
       when the video fades out at the end the image underneath is identical
       and nothing visibly changes. A loop would make the hero restless and
       would keep a decode running for as long as the tab is open. */
    function sync() {
      if (!btn) return;
      var state = ended ? "ended" : (vid.paused ? "paused" : "playing");
      btn.setAttribute("data-state", state);
      btn.setAttribute("aria-label",
        state === "ended" ? btn.dataset.labelReplay
          : state === "paused" ? btn.dataset.labelPlay : btn.dataset.labelPause);
    }
    function arm() {
      if (armed) return;
      armed = true;
      prepareProjects();
      Array.prototype.forEach.call(vid.querySelectorAll("source[data-src]"), function (el) {
        el.setAttribute("src", el.dataset.src);
      });
      vid.load();
    }
    function start() {
      if (!wanted || paused || ended) return;
      arm();
      var pr = vid.play();
      if (pr && pr.catch) pr.catch(function () { stage.removeAttribute("data-playing"); });
    }
    function stop() { if (!vid.paused) vid.pause(); }

    vid.addEventListener("ended", function () {
      ended = true; stage.removeAttribute("data-playing");
      stage.setAttribute("data-ended", "1"); sync();
    });
    vid.addEventListener("playing", function () {
      stage.removeAttribute("data-ended");
      stage.setAttribute("data-playing", "1"); sync();
    });
    vid.addEventListener("pause", function () { stage.removeAttribute("data-playing"); sync(); });
    vid.addEventListener("error", function () { stage.removeAttribute("data-playing"); });

    if (btn) {
      btn.hidden = false;
      sync();
      /* Under Save-Data the control is the manual opt-in: one tap loads and
         plays the motion, and nothing is fetched before that. */
      btn.addEventListener("click", function () {
        if (!wanted) { wanted = true; paused = false; ended = false; start(); }
        else if (ended) { ended = false; paused = false; stage.removeAttribute("data-ended"); vid.currentTime = 0; start(); }
        else if (vid.paused) { paused = false; start(); }
        else { paused = true; stop(); }
        sync();
      });
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.isIntersecting ? start() : stop(); });
      }, { threshold: .2 }).observe(stage);
    } else { start(); }

    document.addEventListener("visibilitychange", function () {
      document.hidden ? stop() : start();
    });
  }

  /* ── continuously moving visual rails ──────────────────────────────────
       Both rails move on desktop and touch screens. Touch/pointer contact,
       keyboard focus, an explicit pause, an offscreen rail or a hidden tab
       pauses immediately. Reduced-motion visitors get a static manual row. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-showcase],[data-rail]"), function (el) {
    var toggle = el.matches("[data-showcase]")
      ? document.querySelector("[data-showcase-toggle]") : null;
    var explicit = false, visible = true;

    function setPaused() {
      var pausedNow = reduce.matches || explicit || !visible || document.hidden;
      el.dataset.paused = pausedNow ? "1" : "0";
      if (toggle) {
        toggle.dataset.paused = pausedNow ? "1" : "0";
        toggle.setAttribute("aria-pressed", explicit ? "true" : "false");
        toggle.setAttribute("aria-label",
          explicit ? toggle.dataset.labelPlay : toggle.dataset.labelPause);
      }
    }
    function interact(on) { el.dataset.interacting = on ? "1" : "0"; }
    el.addEventListener("pointerdown", function () { interact(true); });
    el.addEventListener("pointerup", function () { interact(false); });
    el.addEventListener("pointercancel", function () { interact(false); });
    el.addEventListener("pointerleave", function () { interact(false); });
    if (toggle) toggle.addEventListener("click", function () {
      explicit = !explicit; setPaused();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = !!entries[0].isIntersecting; setPaused();
      }, { threshold: .08 }).observe(el);
    }
    document.addEventListener("visibilitychange", setPaused);
    if (reduce.addEventListener) reduce.addEventListener("change", setPaused);
    setPaused();
  });

  /* Stage-specific prefetch: prioritise the hero and load subsequent
     screenshots shortly before their sections enter the viewport. */
  if(window.IntersectionObserver){
    var imageAhead=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(!entry.isIntersecting)return;
        entry.target.querySelectorAll('img[loading="lazy"]').forEach(function(img){img.loading="eager"});
        imageAhead.unobserve(entry.target);
      });
    },{rootMargin:"320px 0px",threshold:0});
    document.querySelectorAll("[data-depth-carousel],[data-rail],[data-cap-carousel]").forEach(function(el){imageAhead.observe(el)});
  }

  /* Depth gallery: autoplay by default, mouse/touch/keyboard navigation and
     a persistent pause control. No cloned cards or duplicate links. */
  var depth = document.querySelector("[data-depth-carousel]");
  if (depth) {
    var cards = Array.from(depth.querySelectorAll(".showcase-item"));
    var controls = depth.querySelector("[data-depth-controls]");
    var dots = Array.from(depth.querySelectorAll("[data-depth-index]"));
    var stageDepth = depth.querySelector("[data-depth-stage]");
    var statusDepth = depth.querySelector("[data-depth-live]");
    var toggleDepth = depth.querySelector("[data-depth-toggle]");
    var activeDepth = 0, depthOrbitStep=0, startX=0, startY=0, dragId=null, moved=false;
    var direction = document.documentElement.dir === "rtl" ? -1 : 1;
    var depthTimer=0, depthInView=!window.IntersectionObserver, depthPaused=reduce.matches;
    var depthDelay=4200;
    function scheduleDepth() {
      clearTimeout(depthTimer);
      depth.removeAttribute("data-running");
      if (depthPaused || !depthInView || document.hidden || dragId!==null ||
          depth.querySelector(".showcase-item a:focus")) return;
      requestAnimationFrame(function(){
        if (!depthPaused && depthInView && !document.hidden && dragId===null)
          depth.setAttribute("data-running","");
      });
      depthTimer=setTimeout(function(){selectDepth(activeDepth+1,false)},depthDelay);
    }
    function selectDepth(n, announce) {
      var next=((n%cards.length)+cards.length)%cards.length;
      var delta=(next-activeDepth+cards.length)%cards.length;
      if(delta>cards.length/2)delta-=cards.length;
      depthOrbitStep+=delta;
      activeDepth=next;
      cards.forEach(function(card,i){
        card.style.setProperty("--gallery-angle",((i-depthOrbitStep)*360/cards.length*direction)+"deg");
        var slot=i-activeDepth;
        if(slot>cards.length/2)slot-=cards.length;
        if(slot< -cards.length/2)slot+=cards.length;
        card.dataset.slot=String(slot*direction);
        var link=card.querySelector("a");
        link.tabIndex=slot===0?0:-1;
        if(slot===0)card.removeAttribute("aria-hidden"); else {if(link===document.activeElement)link.blur();card.setAttribute("aria-hidden","true")}
      });
      dots.forEach(function(dot,i){ if(i===activeDepth)dot.setAttribute("aria-current","true");else dot.removeAttribute("aria-current");});
      if(announce)statusDepth.textContent=cards[activeDepth].querySelector(".showcase-name").textContent+" · "+(activeDepth+1)+"/"+cards.length;
      scheduleDepth();
    }
    function updateDepthToggle(){
      toggleDepth.setAttribute("aria-label",depthPaused?toggleDepth.dataset.play:toggleDepth.dataset.pause);
      toggleDepth.firstElementChild.textContent=depthPaused?"▶":"Ⅱ";
      scheduleDepth();
    }
    selectDepth(0,false);depth.dataset.enhanced="true";controls.hidden=false;updateDepthToggle();
    if(window.IntersectionObserver)new IntersectionObserver(function(entries){
      depthInView=entries[0].isIntersecting;scheduleDepth();
    },{threshold:.12}).observe(stageDepth);
    document.addEventListener("visibilitychange",scheduleDepth);
    reduce.addEventListener("change",function(){depthPaused=reduce.matches;updateDepthToggle()});
    toggleDepth.addEventListener("click",function(){depthPaused=!depthPaused;updateDepthToggle()});
    depth.querySelector("[data-depth-prev]").addEventListener("click",function(){selectDepth(activeDepth-1,true)});
    depth.querySelector("[data-depth-next]").addEventListener("click",function(){selectDepth(activeDepth+1,true)});
    dots.forEach(function(dot,i){dot.addEventListener("click",function(){selectDepth(i,true)})});
    cards.forEach(function(card,i){card.addEventListener("click",function(e){
      if(moved){e.preventDefault();moved=false;return}
      if(i!==activeDepth){e.preventDefault();selectDepth(i,true)}
    })});
    stageDepth.addEventListener("dragstart",function(e){e.preventDefault()});
    stageDepth.addEventListener("pointerdown",function(e){
      if(!e.isPrimary || e.button!==0)return;
      startX=e.clientX;startY=e.clientY;dragId=e.pointerId;moved=false;scheduleDepth();
    });
    window.addEventListener("pointerup",function(e){
      if(dragId!==e.pointerId)return;
      var x=e.clientX-startX,y=e.clientY-startY;
      dragId=null;
      if(Math.abs(x)>30&&Math.abs(x)>Math.abs(y)*1.15){
        moved=true;selectDepth(activeDepth+(x*direction<0?1:-1),true);
        setTimeout(function(){moved=false},400);
      }
      scheduleDepth();
    });
    window.addEventListener("pointercancel",function(e){if(dragId===e.pointerId){dragId=null;moved=false;scheduleDepth()}});
    depth.addEventListener("focusin",scheduleDepth);
    depth.addEventListener("focusout",function(){setTimeout(scheduleDepth,0)});
    depth.addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();var cardFocus=e.target.closest(".showcase-item");
      selectDepth(activeDepth+(e.key==="ArrowRight"?direction:-direction),true);
      if(cardFocus)cards[activeDepth].querySelector("a").focus();
    }});
    /* Text wraps differently in six locales: measure the real cards so the
       controls never sit above card content, even on very narrow devices. */
    function fitDepth(){
      var tallest=cards.reduce(function(h,card){return Math.max(h,card.offsetHeight)},0);
      if(tallest>0){var h=(tallest+18)+"px";if(stageDepth.style.height!==h)stageDepth.style.height=h;}
    }
    fitDepth();
    if(window.ResizeObserver){var depthResize=new ResizeObserver(fitDepth);cards.forEach(function(card){depthResize.observe(card)})}
    else window.addEventListener("resize",fitDepth);
  }

  /* Capabilities: equal cards on a true, shallow perspective orbit.
     Only animate during a transition, and only while the section is visible. */
  var capability=document.querySelector("[data-cap-carousel]");
  if(capability){
    var capStage=capability.querySelector("[data-cap-stage]");
    var capCards=Array.from(capStage.querySelectorAll(".cap-item"));
    var capControls=capability.querySelector("[data-cap-controls]");
    var capToggle=capability.querySelector("[data-cap-toggle]");
    var capIndex=capability.querySelector("[data-cap-index]");
    var capLive=capability.querySelector("[data-cap-live]");
    var capDir=document.documentElement.dir==="rtl"?-1:1;
    var capPos=0,capTarget=0,capFrame=0,capTimer=0,capVisible=!window.IntersectionObserver;
    var capPaused=reduce.matches,capPointer=null,capX=0,capY=0,capMoved=false,capWidth=340;
    function capMod(n){return ((n%capCards.length)+capCards.length)%capCards.length}
    function capLayout(pos){
      capPos=pos;
      var active=capMod(Math.round(pos));
      capCards.forEach(function(card,i){
        var angle=(i-pos)*2*Math.PI/capCards.length*capDir;
        var cos=Math.cos(angle),sin=Math.sin(angle),back=1-cos;
        var spacing=Math.sin(Math.PI/4)/Math.sin(2*Math.PI/capCards.length);
        var x=sin*capWidth*1.42*spacing,z=-back*capWidth*.65*spacing,y=back*capWidth*.07;
        var scale=.98+Math.max(0,cos)*.045;
        card.style.transform="translate(-50%,-50%) translate3d("+x+"px,"+y+"px,"+z+"px) rotateY("+(-sin*37)+"deg) scale("+scale+")";
        card.style.zIndex=String(Math.round((cos+1)*100));
        card.style.opacity=String(Math.max(0,Math.min(1,(cos+.08)*1.75)));
        card.style.pointerEvents=cos>.03?"auto":"none";
        if(i===active)card.setAttribute("data-front","");else card.removeAttribute("data-front");
        var link=card.querySelector(".cap-link");if(link)link.tabIndex=i===active?0:-1;
      });
    }
    function capSchedule(){
      clearTimeout(capTimer);
      if(!capPaused&&capVisible&&!document.hidden&&capPointer===null&&!capStage.contains(document.activeElement)&&!reduce.matches)
        capTimer=setTimeout(function(){capGo(capTarget+1,false)},4400);
    }
    function capGo(target,announce){
      cancelAnimationFrame(capFrame);clearTimeout(capTimer);
      capTarget=target;
      var start=capPos,begin=performance.now(),duration=reduce.matches||!capVisible?0:850;
      function tick(now){
        var p=duration?Math.min(1,(now-begin)/duration):1;
        var smooth=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
        capLayout(start+(target-start)*smooth);
        if(p<1)capFrame=requestAnimationFrame(tick);
        else{capFrame=0;capPos=capMod(target);capTarget=capPos;capLayout(capPos);capSchedule()}
      }
      if(duration)capFrame=requestAnimationFrame(tick);else tick(begin);
      var active=capMod(target);
      capIndex.textContent=(active+1)+" / "+capCards.length;
      if(announce)capLive.textContent=capCards[active].textContent.trim()+" · "+(active+1)+" / "+capCards.length;
    }
    function capSize(){capWidth=capCards[0].offsetWidth||340;capLayout(capPos)}
    function capToggleLabel(){
      capToggle.hidden=reduce.matches;
      capToggle.textContent=capPaused?capToggle.dataset.play:capToggle.dataset.pause;
      capToggle.setAttribute("aria-pressed",String(capPaused));capSchedule();
    }
    capIndex.textContent="1 / "+capCards.length;
    capability.dataset.enhanced="";capControls.hidden=false;capSize();capToggleLabel();
    if(window.ResizeObserver)new ResizeObserver(capSize).observe(capStage);else window.addEventListener("resize",capSize);
    if(window.IntersectionObserver)new IntersectionObserver(function(entries){
      capVisible=entries[0].isIntersecting;
      if(!capVisible&&capFrame){cancelAnimationFrame(capFrame);capFrame=0;capLayout(capTarget)}
      capSchedule();
    },{threshold:.12}).observe(capStage);
    document.addEventListener("visibilitychange",function(){
      if(document.hidden&&capFrame){cancelAnimationFrame(capFrame);capFrame=0;capLayout(capTarget)}capSchedule()
    });
    reduce.addEventListener("change",function(){capPaused=reduce.matches;if(capFrame){cancelAnimationFrame(capFrame);capFrame=0;capLayout(capTarget)}capToggleLabel()});
    capToggle.addEventListener("click",function(){capPaused=!capPaused;capToggleLabel()});
    capability.querySelector("[data-cap-prev]").addEventListener("click",function(){capGo(capTarget-1,true)});
    capability.querySelector("[data-cap-next]").addEventListener("click",function(){capGo(capTarget+1,true)});
    capStage.addEventListener("keydown",function(e){
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();capGo(capTarget+(e.key==="ArrowRight"?capDir:-capDir),true)}
    });
    capStage.addEventListener("focusin",function(){clearTimeout(capTimer)});
    capStage.addEventListener("focusout",function(){setTimeout(capSchedule,0)});
    capCards.forEach(function(card,i){card.addEventListener("click",function(e){
      if(capMoved){e.preventDefault();return;}
      var delta=capMod(i-capTarget);if(delta>capCards.length/2)delta-=capCards.length;
      if(delta){e.preventDefault();capGo(capTarget+delta,true);}
    })});
    capStage.addEventListener("dragstart",function(e){e.preventDefault()});
    capStage.addEventListener("pointerdown",function(e){
      if(!e.isPrimary||e.button!==0)return;capPointer=e.pointerId;capX=e.clientX;capY=e.clientY;capMoved=false;
      capability.setAttribute("data-dragging","");clearTimeout(capTimer);
    });
    window.addEventListener("pointerup",function(e){
      if(capPointer!==e.pointerId)return;
      var x=e.clientX-capX,y=e.clientY-capY;capPointer=null;capability.removeAttribute("data-dragging");
      if(Math.abs(x)>30&&Math.abs(x)>Math.abs(y)*1.15){capMoved=true;capGo(capTarget+(x*capDir<0?1:-1),true);setTimeout(function(){capMoved=false},350)}
      capSchedule();
    });
    window.addEventListener("pointercancel",function(e){if(capPointer===e.pointerId){capPointer=null;capability.removeAttribute("data-dragging");capSchedule()}});
  }

  /* Atmosphere and cinematic depth. Keep motion outside the document flow,
     and stop autonomous animation when the hero is off screen. */
  var hero=document.querySelector("[data-studio-hero]");
  if(hero){
    var heroToggle=hero.querySelector("[data-studio-motion]");
    var heroStage=hero.querySelector(".studio-stage");
    var heroPaused=reduce.matches, heroVisible=!window.IntersectionObserver, heroFrame=0, heroScene=0, heroTimer=0, heroWarmTimer=0, sceneToken=0;
    var heroScreens=hero.querySelectorAll("[data-hero-screens]");
    var heroCards=Array.from(hero.querySelectorAll("[data-orbit-card]"));
    var heroSelectors=Array.from(hero.querySelectorAll("[data-hero-select]"));
    var heroOrbitStep=0, heroCount=heroCards.length;
    var heroVisit=hero.querySelector("[data-hero-visit]");
    function setHeroLink(el,card){
      el.setAttribute("href",card.getAttribute("href"));
      if(card.hasAttribute("target")){el.target="_blank";el.rel="noopener noreferrer"}
      else{el.removeAttribute("target");el.removeAttribute("rel")}
    }
    function prepareHeroScene(next){
      return Array.from(heroScreens).map(function(el){
        var img=el.querySelectorAll("img")[next];
        if(img.dataset.src){
          if(img.dataset.srcset)img.srcset=img.dataset.srcset;
          img.src=img.dataset.src;
          delete img.dataset.src;delete img.dataset.srcset;
        }
        return img;
      });
    }
    function showHeroScene(next){
      // Retain the absolute angle: the 4→1 transition continues around
      // the same orbit instead of rewinding past the other cards.
      var delta=(next-heroScene+heroCount)%heroCount;
      if(delta>heroCount/2)delta-=heroCount;
      heroOrbitStep+=delta;
      heroScene=next;
      heroCards.forEach(function(card,i){
        card.dataset.orbitSlot=String((i-next+heroCount)%heroCount);
        card.style.setProperty("--studio-angle",((i-heroOrbitStep)*360/heroCount)+"deg");
      });
      heroSelectors.forEach(function(button,i){button.setAttribute("aria-pressed",String(i===next))});
      setHeroLink(heroVisit,heroCards[next]);
      heroVisit.textContent=(heroCards[next].hasAttribute("target")?heroVisit.dataset.externalLabel:heroVisit.dataset.internalLabel)+" · "+heroCards[next].dataset.projectName;
    }
    function syncPhone(next,token){
      var imgs=prepareHeroScene(next);
      var ready=imgs.map(function(img){return img.decode?img.decode().catch(function(){return null}):Promise.resolve()});
      var deadline=new Promise(function(resolve){setTimeout(resolve,1700)});
      return Promise.race([Promise.all(ready),deadline]).then(function(){
        if(token!==sceneToken||heroScene!==next)return;
        if(imgs.every(function(img){return img.complete&&img.naturalWidth>0})){
          heroScreens.forEach(function(el){el.dataset.scene=String(next);setHeroLink(el,heroCards[next])});
        }
      });
    }
    function heroCycle(){
      clearTimeout(heroTimer);clearTimeout(heroWarmTimer);
      var token=++sceneToken;
      if(heroPaused||!heroVisible||document.hidden||heroCount<2||document.activeElement===heroVisit)return;
      var next=(heroScene+1)%heroCount;
      // Desktop cards have compact AVIFs; mobile scenes warm after first paint.
      heroWarmTimer=setTimeout(function(){prepareHeroScene(next)},2400);
      heroTimer=setTimeout(function(){
        if(token!==sceneToken||heroPaused||!heroVisible||document.hidden)return;
        var card=heroCards[next].querySelector("img");
        if(!card.complete||!card.naturalWidth){heroCycle();return}
        showHeroScene(next);
        syncPhone(next,token).then(function(){if(token===sceneToken)heroCycle()});
      },4200);
    }
    var orbitSelect=hero.querySelector("[data-orbit-select]");
    if(orbitSelect)orbitSelect.hidden=false;
    function chooseHero(i){
      clearTimeout(heroTimer);clearTimeout(heroWarmTimer);
      var token=++sceneToken;
      showHeroScene(i);
      syncPhone(i,token).then(function(){if(token===sceneToken)heroCycle()});
    }
    heroSelectors.forEach(function(button,i){button.addEventListener("click",function(){chooseHero(i)})});
    heroCards.forEach(function(card,i){card.addEventListener("click",function(e){
      if(i!==heroScene){e.preventDefault();chooseHero(i)}
    })});
    heroVisit.addEventListener("focus",function(){clearTimeout(heroTimer);clearTimeout(heroWarmTimer)});
    heroVisit.addEventListener("blur",heroCycle);
    function heroMotion(){
      hero.toggleAttribute("data-motion-paused",heroPaused||!heroVisible||document.hidden);
      heroToggle.setAttribute("aria-label",heroPaused?heroToggle.dataset.play:heroToggle.dataset.pause);
      heroToggle.firstElementChild.textContent=heroPaused?"▶":"Ⅱ";
      heroCycle();
      if(heroPaused){heroStage.style.removeProperty("--tilt-x");heroStage.style.removeProperty("--tilt-y");heroStage.style.removeProperty("--scene-scroll")}
    }
    heroToggle.hidden=false;heroMotion();
    heroToggle.addEventListener("click",function(){heroPaused=!heroPaused;heroMotion()});
    reduce.addEventListener("change",function(){heroPaused=reduce.matches;heroMotion()});
    document.addEventListener("visibilitychange",heroMotion);
    if(window.IntersectionObserver)new IntersectionObserver(function(entries){heroVisible=entries[0].isIntersecting;heroMotion()}).observe(hero);
    if(window.matchMedia("(pointer:fine)").matches){
      heroStage.addEventListener("pointermove",function(e){
        if(heroPaused||reduce.matches)return;
        var r=heroStage.getBoundingClientRect();
        heroStage.style.setProperty("--tilt-x",((e.clientY-r.top)/r.height-.5)*-7+"deg");
        heroStage.style.setProperty("--tilt-y",((e.clientX-r.left)/r.width-.5)*9+"deg");
      });
      heroStage.addEventListener("pointerleave",function(){heroStage.style.setProperty("--tilt-x","0deg");heroStage.style.setProperty("--tilt-y","0deg")});
    }
    window.addEventListener("scroll",function(){
      if(heroFrame||heroPaused||!heroVisible||reduce.matches||!window.matchMedia("(pointer:fine)").matches)return;
      heroFrame=requestAnimationFrame(function(){
        heroFrame=0;var r=hero.getBoundingClientRect();
        heroStage.style.setProperty("--scene-scroll",Math.min(44,Math.max(0,-r.top*.09))+"px");
      });
    },{passive:true});
  }

  /* Interactive, explicitly illustrative capability lab. All three demos
     operate only on values in this document: no backend or network requests. */
  var exp=document.querySelector("[data-experience]");
  if(exp){
    var expScreen=exp.querySelector("[data-exp-screen]");
    var expTabs=Array.from(exp.querySelectorAll("[data-experience-tab]"));
    var expShots=Array.from(exp.querySelectorAll("[data-experience-shot]"));
    var expDetails=Array.from(exp.querySelectorAll("[data-experience-detail]"));
    exp.dataset.ready="";
    function expSelect(k){
      expTabs.forEach(function(t){t.setAttribute("aria-pressed",String(t.dataset.experienceTab===k))});
      expShots.forEach(function(s){s.hidden=s.dataset.experienceShot!==k});
      expDetails.forEach(function(s){s.hidden=s.dataset.experienceDetail!==k});
      expScreen.dataset.theme=k==="web" && exp.querySelector("[data-demo-theme]").getAttribute("aria-pressed")==="true"?"warm":"default";
    }
    expTabs.forEach(function(t){t.addEventListener("click",function(){expSelect(t.dataset.experienceTab)})});
    function expHash(){if(location.hash==="#experience-system")expSelect("system")}
    window.addEventListener("hashchange",expHash);expHash();
    document.addEventListener("click",function(e){if(!e.defaultPrevented&&e.target.closest('a[href="#experience-system"]'))expSelect("system")});
    exp.querySelectorAll("[data-exp-device]").forEach(function(b){b.addEventListener("click",function(){
      expScreen.dataset.mode=b.dataset.expDevice;
      exp.querySelectorAll("[data-exp-device]").forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});
    })});
    var themeBtn=exp.querySelector("[data-demo-theme]");
    themeBtn.addEventListener("click",function(){
      var on=themeBtn.getAttribute("aria-pressed")!=="true";
      themeBtn.setAttribute("aria-pressed",String(on));expScreen.dataset.theme=on?"warm":"default";
    });
    var qty=1, qtyOut=exp.querySelector("[data-demo-count]"), totalOut=exp.querySelector("[data-demo-total]");
    var plus=exp.querySelector("[data-demo-plus]"),minus=exp.querySelector("[data-demo-minus]");
    function changeQty(delta){
      qty=Math.max(0,Math.min(9,qty+delta));qtyOut.textContent=String(qty);totalOut.textContent="₪"+(149*qty);
      minus.disabled=qty===0;plus.disabled=qty===9;
    }
    plus.addEventListener("click",function(){changeQty(1)});minus.addEventListener("click",function(){changeQty(-1)});
    var statusBtn=exp.querySelector("[data-demo-status]");
    statusBtn.addEventListener("click",function(){
      var on=statusBtn.getAttribute("aria-pressed")!=="true";
      statusBtn.setAttribute("aria-pressed",String(on));statusBtn.textContent=on?statusBtn.dataset.done:statusBtn.dataset.new;
      exp.querySelectorAll("[data-exp-system-view]").forEach(function(img){img.hidden=img.dataset.expSystemView!==(on?"form":"overview")});
    });
    /* On scroll the device stage eases from a shallow 3D entrance into its
       full, interactive resting position. Never hijack native scrolling. */
    var expFrame=0, expVisible=false;
    function expScroll(){
      if(expFrame||reduce.matches||!expVisible||!window.matchMedia("(pointer:fine)").matches)return;
      expFrame=requestAnimationFrame(function(){
        expFrame=0;var r=exp.getBoundingClientRect();
        var p=Math.min(1,Math.max(0,(window.innerHeight-r.top)/(window.innerHeight*.65)));
        exp.style.setProperty("--exp-rise",((1-p)*36)+"px");
        exp.style.setProperty("--exp-turn",((1-p)*11)+"deg");
      });
    }
    if(window.IntersectionObserver)new IntersectionObserver(function(entries){expVisible=entries[0].isIntersecting;if(expVisible)expScroll()}).observe(exp);
    window.addEventListener("scroll",expScroll,{passive:true});
  }

  /* Short, staggered entrances as the visitor moves down the document.
     Visible content stays visible if JS is unavailable or motion is reduced. */
  if(window.IntersectionObserver&&!reduce.matches){
    var revealObserver=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){entry.target.classList.add("z-in-view");revealObserver.unobserve(entry.target)}
      });
    },{threshold:.06,rootMargin:"0px 0px -24px"});
    document.querySelectorAll("main .sec-head, .offer-grid>.panel, .pillars>.pillar, .steps>.step, .trust>.tile, .experience-shell, .roadmap, .faq, .brief").forEach(function(el,i){
      if(el.getBoundingClientRect().top>window.innerHeight-25){
        el.classList.add("z-scroll-in");el.style.setProperty("--reveal-delay",Math.min(i%3,2)*65+"ms");revealObserver.observe(el);
      }
    });
  }
})();
