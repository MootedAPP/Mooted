// The footer of the website.
import React from 'react';
import {footer as footerCopy} from '../generated/site-footer.js';
import {SiteLink} from './navigation.jsx';

const footerGroups=footerCopy.groups;

export function SiteFooter({ description = footerCopy.description, homepage = false } = {}) {
  return (
    <footer className={homepage ? "mega-footer lp-wave-footer" : "mega-footer"}>
      <div className="footer-intro">
        <SiteLink className="brand" href="/">
          <img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/>
        </SiteLink>
        <p>{description}</p>
        <div className="footer-badge">
          <span className="pulse" /> {footerCopy.status}
        </div>
      </div>
      <div className="footer-groups">
        {footerGroups.map(([title, links]) => (
          <section key={title}>
            <h3>{title}</h3>
            {links.map(([label, href]) =>
              href.startsWith("/") && href !== "/status" ? (
                <SiteLink key={label} href={href}>
                  {label}
                </SiteLink>
              ) : (
                <a key={label} href={href}>
                  {label}
                </a>
              ),
            )}
          </section>
        ))}
      </div>
      <div className="footer-base">
        {homepage ? <small className="footer-made-in">© 2026 Mooted - Made In the <img src="/flags/gb.svg" alt="" width={16} height={12}/> United Kingdom</small> : <>
          <small>{footerCopy.copyright}</small>
          <span>{footerCopy.location}</span>
        </>}
      </div>
    </footer>
  );
}
export const homepageFooterDescription = 'Mooted is a platform created in the United Kingdom. It has no external influence so your best interests are always at heart.';
