import React from 'react';
import './safety-overview.css';

export function SafetySection({id,title,description,children}){
 return <section className="safety-setup-section" aria-labelledby={id}>
  <header className="safety-setup-heading">
   <h3 id={id}>{title}</h3>
   <p>{description}</p>
  </header>
  {children}
 </section>;
}

export function SafetyRow({title,description,children}){
 return <div className="safety-setup-row">
  <span className="safety-setup-copy"><b>{title}</b><small>{description}</small></span>
  <div className="safety-setup-control">{children}</div>
 </div>;
}
