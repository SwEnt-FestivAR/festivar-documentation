// Circular light/dark switch, run in the browser.
//
// The darkmode plugin toggles the theme on a click of its `.darkmode` button. This script
// catches that click first (capture phase on window, before the button's own listener),
// and makes the same change inside a View Transition: the new theme is revealed by a
// circle that grows from the centre of the button until it covers the screen.
//
// The theme change itself mirrors the darkmode plugin exactly: the `saved-theme`
// attribute, localStorage "theme", the `theme-*` class on <body> and the "themechange"
// event that the graph and other components listen to.
//
// Browsers without View Transitions, and visitors who ask for reduced motion, keep the
// plugin's instant switch: the click is then left alone.
;(() => {
  if (window.__themeTransitionInstalled) return
  window.__themeTransitionInstalled = true

  const DURATION_MS = 550

  function applyTheme(theme) {
    document.documentElement.setAttribute("saved-theme", theme)
    localStorage.setItem("theme", theme)
    document.body?.classList.remove("theme-dark", "theme-light")
    document.body?.classList.add(`theme-${theme}`)
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }))
  }

  // Radius that reaches the farthest corner of the viewport from (x, y).
  function coverRadius(x, y) {
    return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  }

  function onClick(event) {
    const button = event.target instanceof Element ? event.target.closest(".darkmode") : null
    if (!button) return
    if (!document.startViewTransition) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return

    event.stopImmediatePropagation()
    event.preventDefault()

    const box = button.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = coverRadius(x, y)
    const current = document.documentElement.getAttribute("saved-theme")
    const next = current === "dark" ? "light" : "dark"

    const transition = document.startViewTransition(() => applyTheme(next))
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: DURATION_MS, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      )
    })
  }

  window.addEventListener("click", onClick, { capture: true })
})()
