// Moving between pages without a reload.
import React from 'react';

export const goTo = (href) => {
  const go = () => {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    requestAnimationFrame(() => {
      const id = href.split("#")[1];
      if (id) document.getElementById(id)?.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
  };
  if (document.startViewTransition) document.startViewTransition(go);
  else go();
};
const navigate = (event, href) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  goTo(href);
};
export const SiteLink = ({ href, children, ...props }) => (
  <a href={href} onClick={(e) => navigate(e, href)} {...props}>
    {children}
  </a>
);
