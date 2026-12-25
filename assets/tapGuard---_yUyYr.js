let t=0;const e=450;function o(n=e,a=Date.now()){t=Math.max(t,a+n),typeof window<"u"&&(window.__tapsHeld=t)}function d(n=Date.now()){return n<t}export{e as H,o as h,d as t};
