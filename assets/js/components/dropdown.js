/**
 * Dropdown — vanilla, accessible.
 *
 * CSS classes (mirrors Bootstrap convention):
 * - show       — menu is visible
 * - showing    — added during open transition, removed on shown
 * - hiding     — added during close transition, removed on hidden
 * - is-open    — alias kept for CSS targeting
 *
 * Events (full lifecycle, dispatched on trigger, bubbles):
 * - component:show   — before opening
 * - component:shown  — after opening (transition ends)
 * - component:hide   — before closing
 * - component:hidden — after closing (transition ends)
 *
 * A11y:
 * - aria-expanded on trigger
 * - Escape to close
 * - Click outside to close
 * - Arrow keys to navigate items
 *
 * Placement: the menu opens on the side its CSS gives it (.dropdown-menu-end
 * or not), and on the other side of its trigger when that one would push it
 * past an edge of the viewport. Where CSS anchor positioning is supported,
 * the browser does it (css-components dropdown.css, the menu is fixed);
 * elsewhere, and inside a containing block (_isContained()), _place() does.
 */
const ANCHORED = CSS.supports('anchor-scope: all') && CSS.supports('position-try-fallbacks: flip-inline');

class Dropdown {
  constructor(trigger) {
    this.trigger = trigger;
    this.menu = trigger.nextElementSibling;
    this.isOpen = false;
    this._bind();
  }

  _bind() {
    this.trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isOpen ? this.hide() : this.show();
    });

    this.trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); this.show(); this._focusItem(0); }
      if (e.key === 'Escape') this.hide();
    });

    this.menu?.addEventListener('keydown', (e) => {
      const items = this._items();
      const index = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); this._focusItem(index + 1); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); this._focusItem(index - 1); }
      if (e.key === 'Escape')    { this.hide(); this.trigger.focus(); }
      if (e.key === 'Tab')       { this.hide(); }
    });

    document.addEventListener('click', () => this.hide());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.hide(); });
  }

  _items() {
    return [...(this.menu?.querySelectorAll('a,button') ?? [])];
  }

  _focusItem(index) {
    const items = this._items();
    const target = items[Math.max(0, Math.min(index, items.length - 1))];
    target?.focus();
  }

  /*
   * Whether the menu's fixed containing block is something else than the
   * viewport: an ancestor with a transform, a filter, contain: layout,
   * will-change… (the list: css-components dropdown.css). An
   * anchored menu would turn at that ancestor's edges, or be squeezed into
   * it when it is a strip, such as a header. Measured rather than read from
   * the ancestors' styles, so no property is missed: a fixed box with inset 0
   * covers its containing block, and one at the root covers the viewport.
   * Next to the menu, not inside it: its own transform makes it one too.
   */
  _isContained() {
    const probe = () => {
      const elm = document.createElement('span');
      elm.style.cssText = 'position: fixed; inset: 0; visibility: hidden; pointer-events: none;';
      return elm;
    };
    const local = probe();
    const root = probe();
    this.menu.after(local);
    document.documentElement.append(root);
    const a = local.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    local.remove();
    root.remove();
    return ['top', 'left', 'width', 'height'].some((side) => Math.abs(a[side] - b[side]) > 1);
  }

  _overflow() {
    const { left, right } = this.menu.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    return { left: Math.max(0, -left), right: Math.max(0, right - width) };
  }

  /*
   * Keep the menu on screen. A menu aligned on the end of its trigger
   * (.dropdown-menu-end, the share button's) runs off the screen when the
   * trigger sits at the start of the page, and the other way round. The menu
   * is measured where its CSS puts it; if it overflows one edge, it is pinned
   * on the other side of the dropdown instead, by physical inline styles that
   * win over any rule. If it overflows that way too (a menu wider than the
   * room on both sides), it goes back to the side its CSS gives it.
   *
   * Only an absolute menu is moved: a fixed one is placed by the browser
   * (CSS anchor positioning) or by the project's own rules, and a static one,
   * the sub-list of the main menu in its panel, stays in the flow.
   */
  _place() {
    const { menu } = this;
    if (!menu || getComputedStyle(menu).position !== 'absolute') return;

    menu.style.removeProperty('left');
    menu.style.removeProperty('right');

    const overflow = this._overflow();
    if (!overflow.left && !overflow.right) return;

    const pinned = overflow.left ? 'left' : 'right';
    menu.style.setProperty(pinned, '0');
    menu.style.setProperty(pinned === 'left' ? 'right' : 'left', 'auto');

    const flipped = this._overflow();
    if (flipped.left || flipped.right) {
      menu.style.removeProperty('left');
      menu.style.removeProperty('right');
    }
  }

  _afterTransition(fn) {
    const duration = this.menu
      ? parseFloat(getComputedStyle(this.menu).transitionDuration) * 1000 || 0
      : 0;
    setTimeout(fn, duration);
  }

  show() {
    this.isOpen = true;
    this.trigger.setAttribute('aria-expanded', 'true');
    // At each opening: a media query can add or remove the containment
    if (ANCHORED && this.menu) this.menu.classList.toggle('is-contained', this._isContained());
    this.menu?.classList.add('showing');
    this._place();
    this.trigger.dispatchEvent(new CustomEvent('component:show', { bubbles: true }));

    void this.menu?.offsetHeight; // force reflow for CSS transition
    this.menu?.classList.add('is-open', 'show');

    this._afterTransition(() => {
      this.menu?.classList.remove('showing');
      this.trigger.dispatchEvent(new CustomEvent('component:shown', { bubbles: true }));
    });
  }

  hide() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.menu?.classList.add('hiding');
    this.menu?.classList.remove('is-open', 'show');
    this.trigger.dispatchEvent(new CustomEvent('component:hide', { bubbles: true }));

    this._afterTransition(() => {
      this.menu?.classList.remove('hiding');
      this.trigger.dispatchEvent(new CustomEvent('component:hidden', { bubbles: true }));
    });
  }
}

const instances = [...document.querySelectorAll('.js-dropdown-toggle')].map(
  (trigger) => new Dropdown(trigger)
);

// Close other dropdowns when one opens
instances.forEach((instance) => {
  instance.trigger.addEventListener('component:show', () => {
    instances.forEach((other) => { if (other !== instance) other.hide(); });
  });
});
