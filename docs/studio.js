'use strict';
/* The home page is navigable without JS. The pond owns its animation state. */
document.addEventListener('click',({target})=>{
  const a=target.closest?.('.mast nav a');
  if(!a)return;
  document.querySelectorAll('.mast nav [aria-current]').forEach(link=>link.removeAttribute('aria-current'));
  a.setAttribute('aria-current','location');
});
