var et=globalThis,it=et.ShadowRoot&&(et.ShadyCSS===void 0||et.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ut=Symbol(),It=new WeakMap;class st{constructor(t,e,i){if(this._$cssResult$=!0,i!==ut)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(it&&t===void 0){let i=e!==void 0&&e.length===1;i&&(t=It.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),i&&It.set(e,t))}return t}toString(){return this.cssText}}var Ft=(t)=>new st(typeof t=="string"?t:t+"",void 0,ut),v=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((s,n,r)=>s+((o)=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(n)+t[r+1],t[0]);return new st(i,t,ut)},Bt=(t,e)=>{if(it)t.adoptedStyleSheets=e.map((i)=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let s=document.createElement("style"),n=et.litNonce;n!==void 0&&s.setAttribute("nonce",n),s.textContent=i.cssText,t.appendChild(s)}},mt=it?(t)=>t:(t)=>t instanceof CSSStyleSheet?((e)=>{let i="";for(let s of e.cssRules)i+=s.cssText;return Ft(i)})(t):t;var{is:Ke,defineProperty:Xe,getOwnPropertyDescriptor:Ye,getOwnPropertyNames:Je,getOwnPropertySymbols:Qe,getPrototypeOf:Ze}=Object,nt=globalThis,jt=nt.trustedTypes,ti=jt?jt.emptyScript:"",ei=nt.reactiveElementPolyfillSupport,G=(t,e)=>t,ft={toAttribute(t,e){switch(e){case Boolean:t=t?ti:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch(s){i=null}}return i}},Gt=(t,e)=>!Ke(t,e),qt={attribute:!0,type:String,converter:ft,reflect:!1,useDefault:!1,hasChanged:Gt};Symbol.metadata??=Symbol("metadata"),nt.litPropertyMetadata??=new WeakMap;class R extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=qt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(t,i,e);s!==void 0&&Xe(this.prototype,t,s)}}static getPropertyDescriptor(t,e,i){let{get:s,set:n}=Ye(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:s,set(r){let o=s?.call(this);n?.call(this,r),this.requestUpdate(t,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??qt}static _$Ei(){if(this.hasOwnProperty(G("elementProperties")))return;let t=Ze(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(G("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(G("properties"))){let e=this.properties,i=[...Je(e),...Qe(e)];for(let s of i)this.createProperty(s,e[s])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[i,s]of e)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[e,i]of this.elementProperties){let s=this._$Eu(e,i);s!==void 0&&this._$Eh.set(s,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let i=new Set(t.flat(1/0).reverse());for(let s of i)e.unshift(mt(s))}else t!==void 0&&e.push(mt(t));return e}static _$Eu(t,e){let i=e.attribute;return i===!1?void 0:typeof i=="string"?i:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise((t)=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach((t)=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let i of e.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Bt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach((t)=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach((t)=>t.hostDisconnected?.())}attributeChangedCallback(t,e,i){this._$AK(t,i)}_$ET(t,e){let i=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,i);if(s!==void 0&&i.reflect===!0){let n=(i.converter?.toAttribute!==void 0?i.converter:ft).toAttribute(e,i.type);this._$Em=t,n==null?this.removeAttribute(s):this.setAttribute(s,n),this._$Em=null}}_$AK(t,e){let i=this.constructor,s=i._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let n=i.getPropertyOptions(s),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:ft;this._$Em=s;let o=r.fromAttribute(e,n.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(t,e,i,s=!1,n){if(t!==void 0){let r=this.constructor;if(s===!1&&(n=this[t]),i??=r.getPropertyOptions(t),!((i.hasChanged??Gt)(n,e)||i.useDefault&&i.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,i))))return;this.C(t,e,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:i,reflect:s,wrapped:n},r){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),n!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||i||(e=void 0),this._$AL.set(t,e)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,n]of this._$Ep)this[s]=n;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,n]of i){let{wrapped:r}=n,o=this[s];r!==!0||this._$AL.has(s)||o===void 0||this.C(s,void 0,n,o)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach((i)=>i.hostUpdate?.()),this.update(e)):this._$EM()}catch(i){throw t=!1,this._$EM(),i}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach((e)=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach((e)=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}}R.elementStyles=[],R.shadowRootOptions={mode:"open"},R[G("elementProperties")]=new Map,R[G("finalized")]=new Map,ei?.({ReactiveElement:R}),(nt.reactiveElementVersions??=[]).push("2.1.2");var gt=globalThis,Wt=(t)=>t,rt=gt.trustedTypes,Kt=rt?rt.createPolicy("lit-html",{createHTML:(t)=>t}):void 0;var C=`lit$${Math.random().toFixed(9).slice(2)}$`,_t="?"+C,ii=`<${_t}>`,H=document,K=()=>H.createComment(""),X=(t)=>t===null||typeof t!="object"&&typeof t!="function",bt=Array.isArray,te=(t)=>bt(t)||typeof t?.[Symbol.iterator]=="function";var W=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Xt=/-->/g,Yt=/>/g,z=RegExp(`>|[ 	
\f\r](?:([^\\s"'>=/]+)([ 	
\f\r]*=[ 	
\f\r]*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Jt=/'/g,Qt=/"/g,ee=/^(?:script|style|textarea|title)$/i,xt=(t)=>(e,...i)=>({_$litType$:t,strings:e,values:i}),d=xt(1),w=xt(2),Si=xt(3),M=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),Zt=new WeakMap,O=H.createTreeWalker(H,129);function ie(t,e){if(!bt(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return Kt!==void 0?Kt.createHTML(e):e}var se=(t,e)=>{let i=t.length-1,s=[],n,r=e===2?"<svg>":e===3?"<math>":"",o=W;for(let a=0;a<i;a++){let c=t[a],f,h,p=-1,m=0;for(;m<c.length&&(o.lastIndex=m,h=o.exec(c),h!==null);)m=o.lastIndex,o===W?h[1]==="!--"?o=Xt:h[1]!==void 0?o=Yt:h[2]!==void 0?(ee.test(h[2])&&(n=RegExp("</"+h[2],"g")),o=z):h[3]!==void 0&&(o=z):o===z?h[0]===">"?(o=n??W,p=-1):h[1]===void 0?p=-2:(p=o.lastIndex-h[2].length,f=h[1],o=h[3]===void 0?z:h[3]==='"'?Qt:Jt):o===Qt||o===Jt?o=z:o===Xt||o===Yt?o=W:(o=z,n=void 0);let u=o===z&&t[a+1].startsWith("/>")?" ":"";r+=o===W?c+ii:p>=0?(s.push(f),c.slice(0,p)+"$lit$"+c.slice(p)+C+u):c+C+(p===-2?a:u)}return[ie(t,r+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]};class Y{constructor({strings:t,_$litType$:e},i){let s;this.parts=[];let n=0,r=0,o=t.length-1,a=this.parts,[c,f]=se(t,e);if(this.el=Y.createElement(c,i),O.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(s=O.nextNode())!==null&&a.length<o;){if(s.nodeType===1){if(s.hasAttributes())for(let h of s.getAttributeNames())if(h.endsWith("$lit$")){let p=f[r++],m=s.getAttribute(h).split(C),u=/([.?@])?(.*)/.exec(p);a.push({type:1,index:n,name:u[2],strings:m,ctor:u[1]==="."?$t:u[1]==="?"?yt:u[1]==="@"?wt:V}),s.removeAttribute(h)}else h.startsWith(C)&&(a.push({type:6,index:n}),s.removeAttribute(h));if(ee.test(s.tagName)){let h=s.textContent.split(C),p=h.length-1;if(p>0){s.textContent=rt?rt.emptyScript:"";for(let m=0;m<p;m++)s.append(h[m],K()),O.nextNode(),a.push({type:2,index:++n});s.append(h[p],K())}}}else if(s.nodeType===8)if(s.data===_t)a.push({type:2,index:n});else{let h=-1;for(;(h=s.data.indexOf(C,h+1))!==-1;)a.push({type:7,index:n}),h+=C.length-1}n++}}static createElement(t,e){let i=H.createElement("template");return i.innerHTML=t,i}}function L(t,e,i=t,s){if(e===M)return e;let n=s!==void 0?i._$Co?.[s]:i._$Cl,r=X(e)?void 0:e._$litDirective$;return n?.constructor!==r&&(n?._$AO?.(!1),r===void 0?n=void 0:(n=new r(t),n._$AT(t,i,s)),s!==void 0?(i._$Co??=[])[s]=n:i._$Cl=n),n!==void 0&&(e=L(t,n._$AS(t,e.values),n,s)),e}class vt{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:i}=this._$AD,s=(t?.creationScope??H).importNode(e,!0);O.currentNode=s;let n=O.nextNode(),r=0,o=0,a=i[0];for(;a!==void 0;){if(r===a.index){let c;a.type===2?c=new N(n,n.nextSibling,this,t):a.type===1?c=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(c=new kt(n,this,t)),this._$AV.push(c),a=i[++o]}r!==a?.index&&(n=O.nextNode(),r++)}return O.currentNode=H,s}p(t){let e=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(t,i,e),e+=i.strings.length-2):i._$AI(t[e])),e++}}class N{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,i,s){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=L(this,t,e),X(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==M&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):te(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&X(this._$AH)?this._$AA.nextSibling.data=t:this.T(H.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:i}=t,s=typeof i=="number"?this._$AC(t):(i.el===void 0&&(i.el=Y.createElement(ie(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(e);else{let n=new vt(s,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(t){let e=Zt.get(t.strings);return e===void 0&&Zt.set(t.strings,e=new Y(t)),e}k(t){bt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,i,s=0;for(let n of t)s===e.length?e.push(i=new N(this.O(K()),this.O(K()),this,this.options)):i=e[s],i._$AI(n),s++;s<e.length&&(this._$AR(i&&i._$AB.nextSibling,s),e.length=s)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let i=Wt(t).nextSibling;Wt(t).remove(),t=i}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}}class V{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,i,s,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=s,this.options=n,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=l}_$AI(t,e=this,i,s){let n=this.strings,r=!1;if(n===void 0)t=L(this,t,e,0),r=!X(t)||t!==this._$AH&&t!==M,r&&(this._$AH=t);else{let o=t,a,c;for(t=n[0],a=0;a<n.length-1;a++)c=L(this,o[i+a],e,a),c===M&&(c=this._$AH[a]),r||=!X(c)||c!==this._$AH[a],c===l?t=l:t!==l&&(t+=(c??"")+n[a+1]),this._$AH[a]=c}r&&!s&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}}class $t extends V{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}}class yt extends V{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}}class wt extends V{constructor(t,e,i,s,n){super(t,e,i,s,n),this.type=5}_$AI(t,e=this){if((t=L(this,t,e,0)??l)===M)return;let i=this._$AH,s=t===l&&i!==l||t.capture!==i.capture||t.once!==i.once||t.passive!==i.passive,n=t!==l&&(i===l||s);s&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}}class kt{constructor(t,e,i){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(t){L(this,t)}}var ne={M:"$lit$",P:C,A:_t,C:1,L:se,R:vt,D:te,V:L,I:N,H:V,N:yt,U:wt,B:$t,F:kt},si=gt.litHtmlPolyfillSupport;si?.(Y,N),(gt.litHtmlVersions??=[]).push("3.3.3");var re=(t,e,i)=>{let s=i?.renderBefore??e,n=s._$litPart$;if(n===void 0){let r=i?.renderBefore??null;s._$litPart$=n=new N(e.insertBefore(K(),r),r,void 0,i??{})}return n._$AI(t),n};var At=globalThis;class k extends R{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=re(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return M}}k._$litElement$=!0,k.finalized=!0,At.litElementHydrateSupport?.({LitElement:k});var ni=At.litElementPolyfillSupport;ni?.({LitElement:k});(At.litElementVersions??=[]).push("4.2.2");var oe={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ae=(t)=>(...e)=>({_$litDirective$:t,values:e});class St{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,e,i){this._$Ct=t,this._$AM=e,this._$Ci=i}_$AS(t,e){return this.update(t,e)}update(t,e){return this.render(...e)}}var{I:ri}=ne,le=(t)=>t;var ce=()=>document.createComment(""),D=(t,e,i)=>{let s=t._$AA.parentNode,n=e===void 0?t._$AB:e._$AA;if(i===void 0){let r=s.insertBefore(ce(),n),o=s.insertBefore(ce(),n);i=new ri(r,o,t,t.options)}else{let r=i._$AB.nextSibling,o=i._$AM,a=o!==t;if(a){let c;i._$AQ?.(t),i._$AM=t,i._$AP!==void 0&&(c=t._$AU)!==o._$AU&&i._$AP(c)}if(r!==n||a){let c=i._$AA;for(;c!==r;){let f=le(c).nextSibling;le(s).insertBefore(c,n),c=f}}}return i},U=(t,e,i=t)=>(t._$AI(e,i),t),oi={},de=(t,e=oi)=>t._$AH=e,he=(t)=>t._$AH,ot=(t)=>{t._$AR(),t._$AA.remove()};var pe=(t,e,i)=>{let s=new Map;for(let n=e;n<=i;n++)s.set(t[n],n);return s},ue=ae(class extends St{constructor(t){if(super(t),t.type!==oe.CHILD)throw Error("repeat() can only be used in text expressions")}dt(t,e,i){let s;i===void 0?i=e:e!==void 0&&(s=e);let n=[],r=[],o=0;for(let a of t)n[o]=s?s(a,o):o,r[o]=i(a,o),o++;return{values:r,keys:n}}render(t,e,i){return this.dt(t,e,i).values}update(t,[e,i,s]){let n=he(t),{values:r,keys:o}=this.dt(e,i,s);if(!Array.isArray(n))return this.ut=o,r;let a=this.ut??=[],c=[],f,h,p=0,m=n.length-1,u=0,g=r.length-1;for(;p<=m&&u<=g;)if(n[p]===null)p++;else if(n[m]===null)m--;else if(a[p]===o[u])c[u]=U(n[p],r[u]),p++,u++;else if(a[m]===o[g])c[g]=U(n[m],r[g]),m--,g--;else if(a[p]===o[g])c[g]=U(n[p],r[g]),D(t,c[g+1],n[p]),p++,g--;else if(a[m]===o[u])c[u]=U(n[m],r[u]),D(t,n[p],n[m]),m--,u++;else if(f===void 0&&(f=pe(o,u,g),h=pe(a,p,m)),f.has(a[p]))if(f.has(a[m])){let y=h.get(o[u]),E=y!==void 0?n[y]:null;if(E===null){let P=D(t,n[p]);U(P,r[u]),c[u]=P}else c[u]=U(E,r[u]),D(t,n[p],E),n[y]=null;u++}else ot(n[m]),m--;else ot(n[p]),p++;for(;u<=g;){let y=D(t,c[g+1]);U(y,r[u]),c[u++]=y}for(;p<=m;){let y=n[p++];y!==null&&ot(y)}return this.ut=o,de(t,c),M}});var me=["#ff6a3d","#3f9cff","#34d27b","#b27dff"];function S(t){return me[(t-1)%me.length]}function at(t,e){let i=t.settings;if(i?.label)return i.label;let s=i?.food?e.find((n)=>n.id===i.food):void 0;if(s){let n=s.doneness.find((r)=>r.id===i.doneness);return n&&s.doneness.length>1?`${s.name} · ${n.name}`:s.name}if(i)return"Custom cook";if(t.charging)return"In dock";if(!t.connected)return"No probe";return"No cook"}function J(t,e){let i=Math.min(Math.max(Math.round(t/10)*10,0),100);if(e)return i===0?"mdi:battery-charging-outline":`mdi:battery-charging-${i}`;if(i===0)return"mdi:battery-outline";return i===100?"mdi:battery":`mdi:battery-${i}`}var fe=4;function ge(t,e){let i=t.started_at??-1/0,s=e?.find((n)=>n[0]>=i&&n[1]!==null);if(s)return s[1];return Math.min(t.food_c??fe,fe)}function Tt(t){return t.phase!=="idle"}function I(t){return t.connected&&!t.charging}function lt(t){if(t&&typeof t==="object"){let e=t;return{code:typeof e.code==="string"?e.code:"",message:typeof e.message==="string"&&e.message?e.message:"The request failed."}}return{code:"",message:t===3?"Home Assistant is offline.":"The request failed."}}function ai(t){if(t==="pre_alarm")return"amber";if(t==="rest_done")return"green";return"red"}var _e={target:{title:"Target reached",icon:"mdi:thermometer-check"},pre_alarm:{title:"Almost at target",icon:"mdi:thermometer-chevron-up"},ambient_high:{title:"Ambient too hot",icon:"mdi:fire-alert"},ambient_low:{title:"Ambient too cool",icon:"mdi:snowflake-thermometer"},probe_lost:{title:"Probe signal lost",icon:"mdi:access-point-off"},rest_done:{title:"Rest done",icon:"mdi:timer-check-outline"}};function be(t,e){if(!t.length)return l;return d`<section class="alerts" role="alert">
    ${ue(t,(i)=>i.id,(i)=>{let s=e.busy(i);return d`<div class="alert ${ai(i.kind)}">
        <span class="alert-icon"><ha-icon icon=${_e[i.kind].icon}></ha-icon></span>
        <div class="alert-text">
          <div class="alert-title">
            <span class="badge" style="--c:${S(i.probe)}">${i.probe}</span>${_e[i.kind].title}
          </div>
          <div class="alert-msg">${i.message}</div>
        </div>
        <span class="alert-actions">
          ${i.kind==="target"?d`<button class="pill primary" ?disabled=${s} @click=${()=>e.startRest(i)}>
                <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
              </button>`:l}
          <button class="pill" ?disabled=${s} @click=${()=>e.dismiss(i)}>Dismiss</button>
        </span>
      </div>`})}
    ${t.length>1?d`<div class="alert-all">
          <button class="pill" ?disabled=${e.busy(null)} @click=${e.dismissAll}>Dismiss all</button>
        </div>`:l}
  </section>`}var xe=v`
  .alerts {
    position: sticky;
    top: var(--ic-header, 0px);
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .alert {
    --tone: var(--ic-red);
    --tone-rgb: 255, 69, 58;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 14px;
    padding: 10px 10px 10px 12px;
    border-radius: var(--ic-radius-tile);
    border: 1px solid rgba(var(--tone-rgb), 0.45);
    background:
      linear-gradient(rgba(var(--tone-rgb), 0.16), rgba(var(--tone-rgb), 0.16)),
      var(--ic-surface);
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
    animation: glow 1.6s ease-in-out infinite alternate;
  }
  .alert.amber {
    --tone: var(--ic-amber);
    --tone-rgb: 255, 176, 32;
  }
  .alert.green {
    --tone: var(--ic-green);
    --tone-rgb: 50, 215, 75;
    animation: none;
  }
  @keyframes glow {
    from {
      border-color: rgba(var(--tone-rgb), 0.3);
    }
    to {
      border-color: rgba(var(--tone-rgb), 0.95);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .alert {
      animation: none;
    }
  }
  .alert-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--tone);
    color: #0b0d10;
    --mdc-icon-size: 22px;
  }
  .alert-text {
    flex: 1 1 200px;
    min-width: 0;
  }
  .alert-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
  }
  .alert-title .badge {
    width: 20px;
    height: 20px;
    font-size: 12px;
  }
  .alert-msg {
    margin-top: 2px;
    font-size: 14px;
    color: var(--ic-text-2);
  }
  .alert-actions {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
  .alert-all {
    display: flex;
    justify-content: flex-end;
  }
`;class Et{constructor(){}get ready(){return this.ctx?.state==="running"}unlock(){if(!this.ctx){let t=window.AudioContext??window.webkitAudioContext;if(!t)return Promise.resolve();this.ctx=new t}return this.ctx.state==="running"?Promise.resolve():this.ctx.resume().catch(()=>{return})}set playing(t){if(t&&!this.timer)this.pattern(),this.timer=setInterval(()=>this.pattern(),1800);else if(!t&&this.timer)clearInterval(this.timer),this.timer=void 0}pattern(){let t=this.ctx;if(!t||t.state!=="running")return;let e=t.currentTime;for(let i of[0,0.22,0.44]){let s=t.createOscillator(),n=t.createGain();s.type="square",s.frequency.value=2200,n.gain.setValueAtTime(0,e+i),n.gain.linearRampToValueAtTime(0.18,e+i+0.01),n.gain.setValueAtTime(0.18,e+i+0.13),n.gain.linearRampToValueAtTime(0,e+i+0.15),s.connect(n).connect(t.destination),s.start(e+i),s.stop(e+i+0.16)}}}function F(t,e){let i=window.customElements;i.define(t,e),i.whenDefined("home-assistant").then(()=>{let s=window.customElements;if(s!==i&&!s.get(t))s.define(t,e)})}function ve(t){return t==="°F"?"°F":"°C"}function B(t,e){return e==="°F"?t*1.8+32:t}function Q(t,e){return e==="°F"?(t-32)/1.8:t}function Ct(t,e){return e==="°F"?t*1.8:t}function Mt(t,e){return e==="°F"?t/1.8:t}function Pt(t){return t==="°F"?1:0.5}function $e(t,e){let i=Pt(e);return Math.round(t/i)*i}function b(t,e){if(t===null||t===void 0)return"—";return Z(B(t,e),e)}function Z(t,e){let i=e==="°F"?Math.round(t).toString():(Math.round(t*10)/10).toFixed(1);return i==="-0"?"0":i.replace("-","−")}function ye(t,e){let i=Math.round(Ct(t,e)*10)/10;return`${Number.isInteger(i)?i:i.toFixed(1)}°`}function Rt(t){let e=Math.round(t/60);if(e<1)return"<1 min";if(e<60)return`${e} min`;let i=Math.floor(e/60),s=e%60;return s===0?`${i} h`:`${i} h ${s} min`}function we(t,e){if(t===null)return"Estimating…";if(t-e<30)return"Done soon";return`Done in ${Rt(t-e)}`}function ct(t){let e=Math.max(0,Math.ceil(t)),i=Math.floor(e/3600),s=Math.floor(e%3600/60),r=(e%60).toString().padStart(2,"0");return i>0?`${i}:${s.toString().padStart(2,"0")}:${r}`:`${s}:${r}`}var li=new Intl.DateTimeFormat([],{hour:"numeric",minute:"2-digit"});function j(t){return li.format(t*1000)}function ke(t,e,i,s=120){let n=[],r=[],o=-1/0;for(let a of t){let c=a[e];if(c===null||a[0]-o>s){if(r.length)n.push(r);r=[]}if(c!==null)r.push([a[0],i(c)]);o=a[0]}if(r.length)n.push(r);return n}function ci(t,e,i,s){if(t.length<=s*2||i<=e)return t;let n=[],r=-1,o=null,a=null,c=()=>{if(!o||!a)return;if(o===a)n.push(o);else if(o[0]<a[0])n.push(o,a);else n.push(a,o)};for(let f of t){let h=Math.min(Math.floor((f[0]-e)/(i-e)*s),s-1);if(h!==r)c(),r=h,o=a=f;else{if(f[1]<o[1])o=f;if(f[1]>a[1])a=f}}return c(),n}function Ae(t,e,i,s){let n=e===t?0:(s-i)/(e-t);return(r)=>i+(r-t)*n}function di(t,e){let i=Math.max(t,0.000000001)/Math.max(e,1),s=10**Math.floor(Math.log10(i)),n=i/s;return(n<=1?1:n<=2?2:n<=5?5:10)*s}function hi(t,e,i){let s=[];for(let n=Math.ceil(t/i-0.000000001)*i;n<=e+0.000000001;n+=i)s.push(Math.round(n*1e6)/1e6);return s}var Se=[60,120,300,600,900,1800,3600,7200,10800,21600,43200];function pi(t,e,i,s){let n=Se.find((o)=>(e-t)/o<=i)??Se.at(-1),r=[];for(let o=Math.ceil((t+s)/n)*n-s;o<=e;o+=n)r.push(o);return r}function Te(t,e,i){return t.map((s)=>s.map((n,r)=>`${r?"L":"M"}${e(n[0]).toFixed(1)} ${i(n[1]).toFixed(1)}`).join("")).join("")}var x={left:44,right:12,top:12,bottom:28};function Ee(t){let e=(_)=>B(_,t.unit),i=Math.max(t.width,120),s=t.height,n=i-x.left-x.right,r=ke(t.samples,1,e),o=ke(t.samples,2,e),a=t.target===null?null:e(t.target),c=t.rangeMin===null?null:e(t.rangeMin),f=t.rangeMax===null?null:e(t.rangeMax),h=t.samples.length?t.samples[0][0]:Date.now()/1000-1800,p=Math.max(t.samples.length?t.samples.at(-1)[0]:h,h+600),m=[...r.flat(),...o.flat()].map((_)=>_[1]);for(let _ of[a,c,f])if(_!==null)m.push(_);let u=m.length?Math.min(...m):e(0),g=m.length?Math.max(...m):e(100);if(g-u<10)g=u+10;let y=Math.max(2,Math.floor((s-x.top-x.bottom)/40)),E=di(g-u,y);u=Math.floor(u/E)*E,g=Math.ceil(g/E)*E;let P=Ae(h,p,x.left,i-x.right),A=Ae(u,g,s-x.bottom,x.top),je=Math.max(Math.round(n),10),Dt=(_)=>_.map((We)=>ci(We,h,p,je)),qe=-new Date().getTimezoneOffset()*60,Ge=pi(h,p,Math.max(2,Math.floor(n/90)),qe).filter((_)=>P(_)>=x.left+24&&P(_)<=i-x.right-30);return w`<svg class="chart" viewBox="0 0 ${i} ${s}" width=${i} height=${s} role="img" aria-label="Temperature graph">
    ${c!==null&&f!==null?w`<rect x=${x.left} width=${n} y=${A(f)} height=${Math.max(A(c)-A(f),0)} fill="var(--ic-amber)" opacity="0.1"></rect>`:l}
    ${hi(u,g,E).map((_)=>w`<line x1=${x.left} x2=${i-x.right} y1=${A(_)} y2=${A(_)} stroke="var(--ic-grid)"></line>
        <text x=${x.left-8} y=${A(_)+4} text-anchor="end" class="axis">${Z(_,t.unit)}°</text>`)}
    ${Ge.map((_)=>w`<text x=${P(_)} y=${s-8} text-anchor="middle" class="axis">${j(_)}</text>`)}
    ${a!==null?w`<line x1=${x.left} x2=${i-x.right} y1=${A(a)} y2=${A(a)} stroke="var(--ic-text)" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.7"></line>`:l}
    <path d=${Te(Dt(o),P,A)} fill="none" stroke=${t.color} stroke-width="1.5" opacity="0.45" stroke-linejoin="round"></path>
    <path d=${Te(Dt(r),P,A)} fill="none" stroke=${t.color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>
  </svg>`}var Ce=v`
  :host {
    --ic-bg: #0b0d10;
    --ic-surface: #15181d;
    --ic-raised: #1e2228;
    --ic-press: #272c33;
    --ic-text: #e8eaed;
    --ic-text-2: rgba(232, 234, 237, 0.6);
    --ic-text-3: rgba(232, 234, 237, 0.4);
    --ic-hairline: rgba(255, 255, 255, 0.06);
    --ic-track: rgba(255, 255, 255, 0.08);
    --ic-grid: rgba(255, 255, 255, 0.06);
    --ic-accent: #4c8dff;
    --ic-red: #ff453a;
    --ic-amber: #ffb020;
    --ic-green: #32d74b;
    --ic-radius-main: 16px;
    --ic-radius-tile: 12px;
    --ic-gap: 12px;
    --ic-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    display: block;
    color: var(--ic-text);
    font-family: var(--ic-font);
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
  }
`,q=v`
  * {
    box-sizing: border-box;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
  button {
    font: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  /* Small uppercase section labels, as "RECENT ALERTS" in Camera Hub. */
  .section {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ic-text-2);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 18px;
    border: 1px solid var(--ic-hairline);
    border-radius: 999px;
    background: var(--ic-raised);
    color: var(--ic-text);
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    --mdc-icon-size: 20px;
  }
  .pill:active {
    background: var(--ic-press);
  }
  .pill.primary {
    background: var(--ic-accent);
    border-color: var(--ic-accent);
    color: #fff;
  }
  .pill.danger {
    background: var(--ic-red);
    border-color: var(--ic-red);
    color: #fff;
  }
  .pill:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .icon-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ic-raised);
    color: var(--ic-text);
    cursor: pointer;
    --mdc-icon-size: 22px;
  }
  .icon-btn:active {
    background: var(--ic-press);
  }
  .badge {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--c);
    color: #0b0d10;
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .gauge {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .gauge .pulse {
    transform-origin: 100px 100px;
    animation: pulse 1.6s ease-out infinite;
  }
  @keyframes pulse {
    from {
      opacity: 0.5;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(1.14);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .gauge .pulse {
      animation: none;
      opacity: 0.2;
    }
  }
`;var dt=135,Ue=270;function ht(t,e,i,s){let n=s*Math.PI/180;return{x:t+i*Math.cos(n),y:e+i*Math.sin(n)}}function Me(t,e,i,s,n){let r=Math.min(Math.max(n-s,0),359.99),o=ht(t,e,i,s),a=ht(t,e,i,s+r),c=r>180?1:0;return`M ${o.x.toFixed(2)} ${o.y.toFixed(2)} A ${i} ${i} 0 ${c} 1 ${a.x.toFixed(2)} ${a.y.toFixed(2)}`}function Pe(t,e,i){if(t===null)return 0;if(i<=e)return t>=i?1:0;return Math.min(Math.max((t-e)/(i-e),0),1)}function Re(t){return dt+Ue*t}var T=100,tt=86;function ze(t){let e=t.target===null?0:Pe(t.value,t.start,t.target),i=dt+Ue,s=t.target!==null&&t.preAlarm>0&&t.target-t.preAlarm>t.start?Re(Pe(t.target-t.preAlarm,t.start,t.target)):null,n=s===null?null:ht(T,T,tt-11,s),r=s===null?null:ht(T,T,tt+11,s);return w`<svg class="gauge" viewBox="0 0 200 200" aria-hidden="true">
    ${t.pulse?w`<circle class="pulse" cx=${T} cy=${T} r=${tt} fill="none" stroke=${t.color} stroke-width="10"></circle>`:l}
    <path d=${Me(T,T,tt,dt,i)} fill="none" stroke="var(--ic-track)" stroke-width="12" stroke-linecap="round"></path>
    ${e>0?w`<path d=${Me(T,T,tt,dt,Re(e))} fill="none" stroke=${t.color} stroke-width="12" stroke-linecap="round"></path>`:l}
    ${n&&r?w`<line x1=${n.x} y1=${n.y} x2=${r.x} y2=${r.y} stroke="var(--ic-text)" stroke-width="3" stroke-linecap="round"></line>`:l}
  </svg>`}function Ut(t,e,i){if(t.charging)return{text:"In dock",tone:"muted"};if(!t.connected)return t.phase==="idle"?{text:"No probe",tone:"muted"}:{text:"No probe signal",tone:"red"};switch(t.phase){case"idle":return{text:"Not cooking",tone:"muted"};case"cooking":return{text:we(t.eta,e),tone:""};case"almost":return{text:"Almost ready",tone:"amber"};case"ready":return{text:"Ready — take it off",tone:"green"};case"resting":{let s=t.rest_ends_at===null?"":` ${ct(t.rest_ends_at-e)}`,n=t.peak_c===null?void 0:`Peak ${b(t.peak_c,i)}°`;return{text:`Resting${s}`,tone:"",note:n}}case"done":return{text:"Rest done",tone:"green"}}}function ui(t){let e=t.settings;if(!e||t.ambient_c===null)return"";if(e.ambient_max_c!==null&&t.ambient_c>e.ambient_max_c)return"high";if(e.ambient_min_c!==null&&t.ambient_c<e.ambient_min_c)return"low";return""}function zt(t,e){if(t.ambient_c===null||t.charging)return l;let i=t.settings,s=i&&i.ambient_min_c!==null&&i.ambient_max_c!==null?d`<span class="range">${b(i.ambient_min_c,e)}–${b(i.ambient_max_c,e)}°</span>`:l;return d`<div class="ambient ${ui(t)}" title="Ambient">
    <ha-icon icon="mdi:fire"></ha-icon><span class="num">${b(t.ambient_c,e)}°</span>${s}
  </div>`}function Ot(t){if(t.battery===null||t.charging)return l;return d`<span class="batt num" title="Probe battery">
    <ha-icon icon=${J(t.battery,t.charging)}></ha-icon>${t.battery}%
  </span>`}function mi(t,e){let i=t.settings?.target_c??null;if(t.charging)return d`<ha-icon class="g-icon" icon=${J(t.battery??0,!0)}></ha-icon>
      ${t.battery===null?l:d`<span class="g-charge num">${t.battery}%</span>`}
      <span class="g-note">Charging</span>`;if(!t.connected)return d`<ha-icon class="g-icon" icon="mdi:thermometer-off"></ha-icon><span class="g-note">No signal</span>`;if(t.food_c===null)return d`<span class="g-note">No reading</span>`;return d`<span class="g-main num">${b(t.food_c,e)}°</span>
    ${i===null?l:d`<span class="g-sub num">Target ${b(i,e)}°</span>`}`}function Ht(t,e){let i=t.connected&&!t.charging;return d`<div class="gauge-box">
    ${ze({color:S(t.probe),value:i?t.food_c:null,start:ge(t,e.history),target:t.settings?.target_c??null,preAlarm:t.settings?.pre_alarm_c??0,pulse:t.phase==="ready"})}
    <div class="g-centre">${mi(t,e.unit)}</div>
  </div>`}function Oe(t,e){let i=Ut(t,e.now,e.unit),s=t.phase!=="idle",n=!s&&I(t),r=()=>e.open(t.probe),o=(a)=>{if(a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" ")return;a.preventDefault(),r()};return d`<div
    class="tile ${t.phase}"
    style="--c:${S(t.probe)}"
    role="button"
    tabindex="0"
    aria-label=${`Probe ${t.probe} details`}
    @click=${r}
    @keydown=${o}
  >
    <div class="tile-head">
      <span class="badge">${t.probe}</span>
      <span class="title ${t.settings?"":"quiet"}">${at(t,e.foods)}</span>
      ${Ot(t)}
    </div>
    <div class="tile-mid"><div class="tile-gauge">${Ht(t,e)}</div></div>
    <div class="tile-foot">
      ${zt(t,e.unit)}
      ${s?d`<div class="status ${i.tone} num">${i.text}</div>`:l}
      ${s&&i.note?d`<div class="status-note num">${i.note}</div>`:l}
      ${n?d`<button
          class="pill primary set"
          @click=${(a)=>{a.stopPropagation(),e.setCook(t.probe)}}
        >
          <ha-icon icon="mdi:plus"></ha-icon>Set cook
        </button>`:l}
    </div>
  </div>`}var pt=v`
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px 14px;
    border-radius: var(--ic-radius-tile);
    background: var(--ic-surface);
    border: 1px solid var(--ic-hairline);
    cursor: pointer;
    min-width: 0;
    max-height: 640px;
    outline: 2px solid transparent;
    outline-offset: 2px;
    transition:
      outline-color 150ms,
      transform 100ms;
  }
  .tile:active {
    transform: scale(0.98);
  }
  .tile.ready {
    outline-color: var(--ic-green);
  }
  .tile-head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 28px;
  }
  .title {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .title.quiet {
    color: var(--ic-text-2);
  }
  .batt {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--ic-text-2);
    font-size: 13px;
    font-weight: 600;
    --mdc-icon-size: 18px;
  }
  /* The gauge takes the free height of a tall tile, centred. The foot has
     the same height in every tile, so the gauges of a row line up. */
  .tile-mid {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: -10px;
  }
  .tile-gauge {
    width: min(100%, var(--gauge-max, 230px), max(150px, calc(100vh - 392px)));
  }
  .gauge-box {
    position: relative;
    container-type: inline-size;
  }
  .g-centre {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1cqw;
    padding-top: 2cqw;
    pointer-events: none;
  }
  .g-main {
    font-size: 24cqw;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .g-sub {
    font-size: 8cqw;
    font-weight: 500;
    color: var(--ic-text-2);
  }
  .g-icon {
    --mdc-icon-size: 18cqw;
    color: var(--ic-text-3);
  }
  .g-charge {
    font-size: 13cqw;
    font-weight: 600;
    line-height: 1;
    color: var(--ic-text-2);
  }
  .g-note {
    font-size: 8cqw;
    font-weight: 500;
    color: var(--ic-text-2);
  }
  .tile-foot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: 80px;
  }
  .ambient {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 15px;
    font-weight: 600;
    color: var(--ic-text-2);
    --mdc-icon-size: 18px;
  }
  .ambient .range {
    font-size: 13px;
    font-weight: 500;
    color: var(--ic-text-3);
    margin-left: 2px;
  }
  .ambient.low,
  .ambient.low .range {
    color: var(--ic-amber);
  }
  .ambient.high,
  .ambient.high .range {
    color: var(--ic-red);
  }
  .status {
    text-align: center;
    font-size: 17px;
    font-weight: 600;
  }
  .status-note {
    text-align: center;
    font-size: 13px;
    color: var(--ic-text-2);
  }
  .status.muted {
    color: var(--ic-text-2);
  }
  .status.red {
    color: var(--ic-red);
  }
  .status.amber {
    color: var(--ic-amber);
  }
  .status.green {
    color: var(--ic-green);
  }
  .set {
    width: 100%;
    margin-top: 4px;
  }
  /* One column: no row to line up with. */
  @container (max-width: 499px) {
    .tile-foot {
      min-height: 0;
    }
  }
`;class He extends k{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.now=0;this.busy={rest:!1,stop:!1};this._confirmStop=!1;this._chart=l;this._chartKey="";this._size={width:0,height:0};this._observer=new ResizeObserver(([t])=>{let e=Math.floor(t.contentRect.width),i=Math.floor(t.contentRect.height);if(e!==this._size.width||i!==this._size.height)this._size={width:e,height:i}})}static properties={probe:{attribute:!1},foods:{attribute:!1},history:{attribute:!1},unit:{attribute:!1},now:{attribute:!1},busy:{attribute:!1},_confirmStop:{state:!0},_size:{state:!0}};firstUpdated(){this._observer.observe(this.renderRoot.querySelector(".chart-box"))}disconnectedCallback(){super.disconnectedCallback(),this._observer.disconnect()}willUpdate(t){if(t.has("probe")&&(this.probe.phase==="idle"||t.get("probe")?.started_at!==this.probe.started_at))this._confirmStop=!1;let e=this.probe.settings,i=[this._size.width,this._size.height,this.unit,e?.target_c,e?.ambient_min_c,e?.ambient_max_c].join();if(t.has("history")||i!==this._chartKey)this._chartKey=i,this._chart=this._size.width?Ee({width:this._size.width,height:this._size.height,samples:this.history??[],unit:this.unit,color:S(this.probe.probe),target:e?.target_c??null,rangeMin:e?.ambient_min_c??null,rangeMax:e?.ambient_max_c??null}):l}_emit(t){this.dispatchEvent(new CustomEvent(t))}render(){let t=this.probe,e=t.settings,i=Ut(t,this.now,this.unit);return d`<div class="detail" style="--c:${S(t.probe)}">
      <div class="top">
        <button class="icon-btn" aria-label="Back" @click=${()=>this._emit("back")}>
          <ha-icon icon="mdi:arrow-left"></ha-icon>
        </button>
        <span class="badge">${t.probe}</span>
        <h2>${at(t,this.foods)}</h2>
        ${Ot(t)}
      </div>
      <div class="body">
        <div class="left">
          <div class="big-gauge">${Ht(t,this)}</div>
          ${zt(t,this.unit)}
          ${t.phase!=="idle"?d`<div class="status ${i.tone} num">${i.text}</div>`:l}
        </div>
        <div class="right">
          <div class="section">Temperature</div>
          <div class="chart-box">
            ${this._chart}
            ${this.history===void 0?d`<div class="chart-note">Loading…</div>`:l}
            ${this.history?.length===0?d`<div class="chart-note">No readings yet</div>`:l}
          </div>
          <div class="legend">
            <span><i class="food"></i>Food</span><span><i class="amb"></i>Ambient</span>
            ${e?d`<span><i class="tgt"></i>Target</span>`:l}
          </div>
          ${e?this._stats(t):l}
        </div>
      </div>
      <div class="actions">${this._actions(t)}</div>
    </div>`}_stats(t){let e=t.settings,i=this.unit,s=[];if(t.started_at!==null)s.push(["Started",j(t.started_at)]),s.push(["Elapsed",Rt(this.now-t.started_at)]);if(t.ready_at!==null)s.push(["Ready at",j(t.ready_at)]);else if(t.eta!==null)s.push(["Done at",j(t.eta)]);else s.push(["Done at","Estimating…"]);if(s.push(["Target",`${b(e.target_c,i)}°`]),s.push(["Pre-alarm",e.pre_alarm_c>0?`${ye(e.pre_alarm_c,i)} before`:"Off"]),s.push(["Ambient range",e.ambient_min_c!==null&&e.ambient_max_c!==null?`${b(e.ambient_min_c,i)}–${b(e.ambient_max_c,i)}°`:"Off"]),t.rest_ends_at!==null&&t.phase==="resting")s.push(["Rest left",ct(t.rest_ends_at-this.now)]);else s.push(["Rest",`${e.rest_minutes} min`]);if(t.peak_c!==null)s.push(["Peak",`${b(t.peak_c,i)}°`]);return d`<dl class="stats">
      ${s.map(([n,r])=>d`<div><dt>${n}</dt><dd class="num">${r}</dd></div>`)}
    </dl>`}_actions(t){if(t.phase==="idle")return d`<button class="pill primary" ?disabled=${!I(t)} @click=${()=>this._emit("edit")}>
        <ha-icon icon="mdi:plus"></ha-icon>Set cook
      </button>`;if(this._confirmStop)return d`<span class="confirm">Stop this cook?</span>
        <button class="pill" @click=${()=>this._confirmStop=!1}>Keep cooking</button>
        <button class="pill danger" ?disabled=${this.busy.stop} @click=${()=>this._emit("stop")}>
          <ha-icon icon="mdi:stop"></ha-icon>${this.busy.stop?"Stopping…":"Stop cook"}
        </button>`;let e=t.phase==="cooking"||t.phase==="almost"||t.phase==="ready";return d`
      ${e?d`<button class="pill primary" ?disabled=${this.busy.rest} @click=${()=>this._emit("rest")}>
            <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
          </button>`:l}
      ${t.phase!=="done"?d`<button class="pill" @click=${()=>this._emit("edit")}>
            <ha-icon icon="mdi:pencil"></ha-icon>Change target
          </button>`:l}
      <button class="pill" @click=${()=>this._confirmStop=!0}>
        <ha-icon icon="mdi:stop"></ha-icon>Stop cook
      </button>
    `}static styles=[q,pt,v`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* Narrow: title, body, actions in one column. Wide: the actions sit in
         the title row, so the body gets the height. */
      .detail {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: "top" "body" "actions";
        gap: 16px;
        padding: 14px;
        border-radius: var(--ic-radius-main);
        background: var(--ic-surface);
        border: 1px solid var(--ic-hairline);
      }
      .top {
        grid-area: top;
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .body {
        grid-area: body;
        display: grid;
        gap: 16px;
      }
      .left {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .big-gauge {
        width: min(100%, 300px);
        margin: 0 auto -16px;
      }
      .right {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .chart-box {
        position: relative;
        height: 220px;
        overflow: hidden;
      }
      .chart {
        display: block;
      }
      .chart .axis {
        fill: var(--ic-text-3);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
      }
      .chart-note {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--ic-text-2);
      }
      .legend {
        display: flex;
        gap: 18px;
        font-size: 13px;
        font-weight: 500;
        color: var(--ic-text-2);
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .legend i {
        display: inline-block;
        width: 18px;
        height: 0;
        border-top: 3px solid var(--c);
      }
      .legend i.amb {
        border-top-width: 2px;
        opacity: 0.5;
      }
      .legend i.tgt {
        border-top: 2px dashed var(--ic-text);
      }
      .stats {
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 8px;
      }
      .stats div {
        padding: 8px 12px;
        border-radius: var(--ic-radius-tile);
        background: var(--ic-raised);
        min-width: 0;
      }
      dt {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ic-text-2);
      }
      dd {
        margin: 2px 0 0;
        font-size: 17px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .actions {
        grid-area: actions;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: flex-end;
        align-items: center;
      }
      .confirm {
        margin-right: auto;
        font-size: 15px;
        font-weight: 600;
      }
      @container (max-width: 759px) {
        .actions .pill {
          flex: 1 1 140px;
        }
      }
      @container (min-width: 760px) {
        .detail {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-areas: "top actions" "body body";
        }
        .confirm {
          margin-right: 4px;
        }
        .body {
          grid-template-columns: minmax(240px, 340px) minmax(0, 1fr);
          align-items: start;
        }
        /* The gauge and the graph grow and shrink with the screen height. */
        .big-gauge {
          width: min(100%, 320px, max(180px, calc(100vh - 380px)));
        }
        .chart-box {
          height: clamp(120px, calc(100vh - 500px), 340px);
        }
      }
      @media (max-height: 760px) {
        .detail {
          gap: 12px;
          padding: 12px;
        }
        .stats div {
          padding: 6px 10px;
        }
        dd {
          font-size: 16px;
        }
      }
    `]}F("inkbird-cook-detail",He);function fi(t){let e=t;while(e){if(e instanceof Element&&e.localName==="hui-root")return e.shadowRoot?.querySelector(".header")??void 0;e=e instanceof ShadowRoot?e.host:e.parentNode}return}function Le(t){let e=fi(t);if(!e)return()=>{};let i=new ResizeObserver(()=>t.style.setProperty("--ic-header",`${e.offsetHeight}px`));return i.observe(e),()=>{i.disconnect(),t.style.removeProperty("--ic-header")}}var gi={"°F":[0,3,5,10],"°C":[0,2,3,5]},_i={"°F":5,"°C":3},Ne=[Q(225,"°F"),Q(275,"°F")],Ve=Q(160,"°F"),Lt=5;class De{constructor(){}start(t){this.stop(),t();let e=400,i=()=>{t(),e=Math.max(50,e*0.8),this.timer=setTimeout(i,e)};this.timer=setTimeout(i,e)}stop(){clearTimeout(this.timer),this.timer=void 0}}class Ie extends k{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.probe=1;this.current=null;this.blocked="";this._step=1;this._food=null;this._doneness=null;this._target=Ve;this._preAlarm=0;this._rangeOn=!1;this._rangeMin=Ne[0];this._rangeMax=Ne[1];this._rest=Lt;this._label="";this._busy=!1;this._error="";this._hold=new De}static properties={foods:{attribute:!1},unit:{attribute:!1},probe:{attribute:!1},current:{attribute:!1},blocked:{attribute:!1},_step:{state:!0},_food:{state:!0},_doneness:{state:!0},_target:{state:!0},_preAlarm:{state:!0},_rangeOn:{state:!0},_rangeMin:{state:!0},_rangeMax:{state:!0},_rest:{state:!0},_label:{state:!0},_busy:{state:!0},_error:{state:!0}};connectedCallback(){super.connectedCallback();let t=this.current;if(this._preAlarm=Mt(_i[this.unit],this.unit),!t)return;if(this._step=3,this._food=this.foods.find((e)=>e.id===t.food)??null,this._doneness=this._food?.doneness.find((e)=>e.id===t.doneness)??null,this._target=t.target_c,this._preAlarm=t.pre_alarm_c,this._rangeOn=t.ambient_min_c!==null&&t.ambient_max_c!==null,t.ambient_min_c!==null)this._rangeMin=t.ambient_min_c;if(t.ambient_max_c!==null)this._rangeMax=t.ambient_max_c;this._rest=t.rest_minutes,this._label=t.label}disconnectedCallback(){super.disconnectedCallback(),this._hold.stop()}_pickFood(t){if(this._food=t,this._doneness=null,this._error="",!t)this._target=Ve,this._rest=Lt,this._step=3;else if(t.doneness.length===1)this._pickDoneness(t.doneness[0]);else this._step=2}_pickDoneness(t){this._doneness=t,this._target=t.target_c,this._rest=this._food?.rest_minutes??Lt,this._step=3}_back(){if(this._error="",this._step===3&&this._food&&this._food.doneness.length>1)this._step=2;else this._step=1}_nudge(t,e){return Q($e(B(t,this.unit),this.unit)+e*Pt(this.unit),this.unit)}async _submit(){let t={type:"inkbird_cook/start_cook",probe:this.probe,target_c:Math.round(this._target*100)/100,label:this._label.trim(),food:this._food?.id??"",doneness:this._doneness?.id??"",pre_alarm_c:Math.round(this._preAlarm*100)/100,rest_minutes:this._rest};if(this._rangeOn)t.ambient_min_c=Math.round(this._rangeMin*100)/100,t.ambient_max_c=Math.round(this._rangeMax*100)/100;this._busy=!0,this._error="";try{await this.save(t)}catch(e){this._error=String(e)}finally{this._busy=!1}}render(){let t={1:"Choose food",2:this._food?.name??"Doneness",3:this.current?"Change cook":"Settings"},e=this._step>1&&!(this.current&&this._step===3);return d`<div class="sheet" style="--c:${S(this.probe)}">
      <div class="top">
        ${e?d`<button class="icon-btn" aria-label="Back" @click=${this._back}><ha-icon icon="mdi:arrow-left"></ha-icon></button>`:l}
        <span class="badge">${this.probe}</span>
        <h2>${t[this._step]}</h2>
        <button class="icon-btn close" aria-label="Close" @click=${()=>this.dispatchEvent(new CustomEvent("close"))}>
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
      ${this._step===1?this._foods():this._step===2?this._donenessStep():this._settings()}
    </div>`}_foods(){return d`<div class="choices foods">
      ${this.foods.map((t)=>d`<button class="choice food" @click=${()=>this._pickFood(t)}>
          <span class="cat">${t.category}</span><span>${t.name}</span>
        </button>`)}
      <button class="choice food" @click=${()=>this._pickFood(null)}>
        <span class="cat">Other</span><span>Custom</span>
      </button>
    </div>`}_donenessStep(){return d`<div class="choices wide">
      ${this._food.doneness.map((t)=>d`<button class="choice doneness" @click=${()=>this._pickDoneness(t)}>
          <span>${t.name}</span><span class="temp num">${b(t.target_c,this.unit)}°</span>
        </button>`)}
    </div>`}_stepper(t,e,i){let s=(a)=>({down:(c)=>{c.currentTarget.setPointerCapture(c.pointerId),this._hold.start(()=>i(a))},click:(c)=>c.detail===0&&i(a)}),n=()=>this._hold.stop(),r=s(-1),o=s(1);return d`<div class="stepper">
      <button class="icon-btn" aria-label=${`Lower ${t}`} @pointerdown=${r.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${r.click}><ha-icon icon="mdi:minus"></ha-icon></button>
      <span class="value num" aria-label=${t}>${e}</span>
      <button class="icon-btn" aria-label=${`Raise ${t}`} @pointerdown=${o.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${o.click}><ha-icon icon="mdi:plus"></ha-icon></button>
    </div>`}_settings(){let t=this.unit,e=Math.round(Ct(this._preAlarm,t)*10)/10,i=this._food?this._doneness&&this._food.doneness.length>1?`${this._food.name} · ${this._doneness.name}`:this._food.name:`Probe ${this.probe}`;return d`<div class="settings">
        <div class="col">
          <section class="row target">
            <h3 class="section">Target</h3>
            ${this._stepper("target",`${b(this._target,t)}°`,(s)=>{this._target=this._nudge(this._target,s)})}
          </section>
          <section class="row">
            <h3 class="section">Pre-alarm</h3>
            <div class="chips">
              ${gi[t].map((s)=>d`<button
                  class="chip ${Math.abs(e-s)<0.05?"on":""}"
                  @click=${()=>this._preAlarm=Mt(s,t)}
                >
                  ${s===0?"Off":`${s}°`}
                </button>`)}
            </div>
          </section>
          <section class="row">
            <h3 class="section">Rest</h3>
            ${this._stepper("rest minutes",`${this._rest} min`,(s)=>{this._rest=Math.min(Math.max(this._rest+s,0),240)})}
          </section>
        </div>
        <div class="col">
          <section class="row">
            <h3 class="section">Ambient range</h3>
            <div class="chips">
              <button class="chip ${this._rangeOn?"":"on"}" @click=${()=>this._rangeOn=!1}>Off</button>
              <button class="chip ${this._rangeOn?"on":""}" @click=${()=>this._rangeOn=!0}>On</button>
            </div>
          </section>
          ${this._rangeOn?d`<section class="row">
                  <h3 class="section">Low</h3>
                  ${this._stepper("ambient low",`${b(this._rangeMin,t)}°`,(s)=>{this._rangeMin=Math.min(this._nudge(this._rangeMin,s),this._nudge(this._rangeMax,-1))})}
                </section>
                <section class="row">
                  <h3 class="section">High</h3>
                  ${this._stepper("ambient high",`${b(this._rangeMax,t)}°`,(s)=>{this._rangeMax=Math.max(this._nudge(this._rangeMax,s),this._nudge(this._rangeMin,1))})}
                </section>`:l}
          <section class="row">
            <h3 class="section">Label</h3>
            <input
              type="text"
              maxlength="40"
              .value=${this._label}
              placeholder=${i}
              @input=${(s)=>this._label=s.target.value}
            />
          </section>
        </div>
      </div>
      <div class="footer">
        ${this._error?d`<div class="error" role="alert">${this._error}</div>`:l}
        ${this.blocked?d`<div class="note" role="status">${this.blocked}</div>`:l}
        <button class="pill primary go" ?disabled=${this._busy||this.blocked!==""} @click=${this._submit}>
          ${this._busy?"Saving…":this.current?"Save":`Start cook · ${Z(B(this._target,t),t)}°`}
        </button>
      </div>`}static styles=[q,v`
      :host {
        display: block;
        container-type: inline-size;
      }
      .sheet {
        padding: 14px 16px 16px;
        border-radius: var(--ic-radius-main);
        background: var(--ic-surface);
        border: 1px solid var(--ic-hairline);
      }
      .top {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      h2 {
        flex: 1;
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      h3 {
        margin: 0;
      }
      .choices {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 10px;
      }
      .choices.foods {
        grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
        grid-auto-rows: 1fr;
        gap: 8px;
      }
      .choices.wide {
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      }
      .choice {
        min-height: 64px;
        padding: 8px 14px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-raised);
        font-size: 16px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        min-width: 0;
      }
      .food {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        min-height: 60px;
        font-size: 15px;
        line-height: 1.25;
      }
      .food .cat {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--ic-text-3);
      }
      .choice:active,
      .chip:active {
        background: var(--ic-press);
      }
      .doneness {
        min-height: 96px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;
      }
      .doneness .temp {
        font-size: 28px;
        font-weight: 600;
      }
      .settings {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
      }
      .row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 16px;
        padding: 8px 0;
        border-bottom: 1px solid var(--ic-hairline);
      }
      .row h3 {
        width: 110px;
      }
      .stepper {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .stepper .value {
        min-width: 110px;
        text-align: center;
        font-size: 24px;
        font-weight: 600;
      }
      .target .stepper .value {
        font-size: 36px;
        min-width: 140px;
      }
      .stepper .icon-btn {
        width: 56px;
        height: 56px;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-width: 64px;
        min-height: 56px;
        padding: 0 16px;
        border-radius: 999px;
        border: 1px solid var(--ic-hairline);
        background: var(--ic-raised);
        color: var(--ic-text-2);
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.on {
        background: var(--ic-accent);
        border-color: var(--ic-accent);
        color: #fff;
      }
      input {
        flex: 1;
        min-width: 180px;
        min-height: 56px;
        padding: 0 16px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-bg);
        color: var(--ic-text);
        font: inherit;
        font-size: 16px;
      }
      input::placeholder {
        color: var(--ic-text-3);
      }
      input:focus {
        outline: 2px solid var(--ic-accent);
        outline-offset: -1px;
      }
      /* The main button stays in reach at the bottom of the screen while the
         settings scroll. */
      .footer {
        position: sticky;
        bottom: 0;
        z-index: 1;
        margin: 0 -16px -16px;
        padding: 12px 16px 16px;
        background: var(--ic-surface);
        border-radius: 0 0 var(--ic-radius-main) var(--ic-radius-main);
        box-shadow: 0 -10px 14px -10px rgba(0, 0, 0, 0.8);
      }
      .error {
        margin-bottom: 12px;
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 75, 75, 0.15);
        color: var(--ic-red);
        font-weight: 600;
      }
      .note {
        margin-bottom: 12px;
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 176, 32, 0.12);
        color: var(--ic-amber);
        font-weight: 600;
      }
      .go {
        width: 100%;
        min-height: 56px;
        font-size: 17px;
      }
      @container (max-width: 520px) {
        .row h3 {
          width: 100%;
        }
        .target .stepper .value {
          min-width: 0;
          flex: 1;
        }
        .target .stepper,
        .row .stepper {
          flex: 1;
          justify-content: space-between;
        }
        .choices.foods {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (min-width: 800px) {
        .settings {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          column-gap: 32px;
        }
      }
      @media (max-height: 760px) {
        .sheet {
          padding: 12px 16px;
        }
        .top {
          margin-bottom: 8px;
        }
        .row {
          padding: 6px 0;
        }
        .footer {
          margin: 0 -16px -12px;
          padding: 10px 16px 12px;
        }
        .go {
          min-height: 56px;
        }
        .choices.foods .food {
          min-height: 56px;
        }
      }
    `]}F("inkbird-cook-setup",Ie);function bi(t,e){return t!==null&&e.control!==t.control&&e.at-t.at<400&&Math.hypot(e.x-t.x,e.y-t.y)<=24}function xi(t){for(let e of t.composedPath()){if(!(e instanceof HTMLElement))continue;if(e.tagName==="BUTTON"||e.getAttribute("role")==="button")return e}return null}function Fe(t){let e=null,i=(s)=>{if(s.detail===0)return;let n=xi(s);if(!n)return;let r={control:n,x:s.clientX,y:s.clientY,at:s.timeStamp};if(bi(e,r)){s.preventDefault(),s.stopImmediatePropagation();return}e=r};return t.addEventListener("click",i,!0),()=>t.removeEventListener("click",i,!0)}var vi=5000,$i=1800,Nt=()=>Date.now()/1000;class Be extends k{constructor(){super(...arguments);this._config={type:"custom:inkbird-cook-card"};this._presetsLoaded=!1;this._snapshot=null;this._foods=[];this._unit="°C";this._history=new Map;this._loading=new Set;this._startedAt=new Map;this._detail=null;this._sheet=null;this._pending=new Set;this._now=Nt();this._period=0;this._notice="";this._error="";this._beeper=new Et;this._soundReady=!1;this._acked=new Set;this._onReconnect=()=>{this._unsubscribe=void 0,this._history=new Map,this._startedAt.clear(),this._subscribe()};this._unlockSound=()=>{if(this._config.alarm_sound===!1||this._soundReady)return;this._beeper.unlock().then(()=>{this._soundReady=this._beeper.ready,this._updateSound()})};this._dismiss=(t)=>{this._ack([t]),this._once(`alert:${t.id}`,()=>this._dismissAlert(t))};this._restFromAlert=(t)=>{this._ack([t]),this._once(`alert:${t.id}`,async()=>{if(await this._call({type:"inkbird_cook/start_rest",probe:t.probe}))await this._dismissAlert(t)})};this._dismissAll=()=>{this._ack(this._snapshot?.alerts??[]),this._once("alerts",()=>this._call({type:"inkbird_cook/dismiss_alert"}))};this._alertBusy=(t)=>this._pending.has("alerts")||t!==null&&this._pending.has(`alert:${t.id}`);this._save=async(t)=>{if(!this._hass)throw Error("Home Assistant is offline.");try{await this._hass.callWS({...t})}catch(e){let i=lt(e);if(i.code!=="station_alarm")throw i.message;this._showNotice(i.message)}this._sheet=null}}static version="0.1.10";static properties={_snapshot:{state:!0},_foods:{state:!0},_unit:{state:!0},_history:{state:!0},_detail:{state:!0},_sheet:{state:!0},_pending:{state:!0},_now:{state:!0},_notice:{state:!0},_error:{state:!0},_soundReady:{state:!0}};set hass(t){if(this._hass=t,this._unit=ve(t.config?.unit_system?.temperature),this._subscribe(),!this._presetsLoaded)this._presetsLoaded=!0,t.callWS({type:"inkbird_cook/presets"}).then((e)=>this._foods=e.foods).catch(()=>this._presetsLoaded=!1)}get hass(){return this._hass}setConfig(t){this._config=t,this._updateSound()}getCardSize(){return 8}getGridOptions(){return{columns:"full",min_columns:12}}static getStubConfig(){return{type:"custom:inkbird-cook-card"}}set isPanel(t){this.toggleAttribute("panel",t)}connectedCallback(){super.connectedCallback(),this._stopHeaderTracking=Le(this),this._stopTapGuard=Fe(this),this.addEventListener("pointerdown",this._unlockSound),this._subscribe(),this._syncTimer()}disconnectedCallback(){super.disconnectedCallback(),this._stopHeaderTracking?.(),this._stopTapGuard?.(),this.removeEventListener("pointerdown",this._unlockSound),this._unsubscribe?.then((t)=>t()).catch(()=>{return}),this._unsubscribe=void 0,clearTimeout(this._retryTimer),this._listening?.removeEventListener("ready",this._onReconnect),this._listening=void 0,clearInterval(this._timer),this._timer=void 0,this._period=0,this._beeper.playing=!1}_subscribe(){if(!this._hass||!this.isConnected||this._unsubscribe)return;let t=this._hass.connection;if(this._listening!==t)this._listening?.removeEventListener("ready",this._onReconnect),t.addEventListener("ready",this._onReconnect),this._listening=t;clearTimeout(this._retryTimer);let e=t.subscribeMessage((i)=>this._onSnapshot(i),{type:"inkbird_cook/subscribe"},{resubscribe:!1});this._unsubscribe=e,e.catch((i)=>{if(this._unsubscribe!==e)return;this._unsubscribe=void 0;let s=lt(i),n=s.code==="not_found"||s.code==="unknown_command";if(this._error=n?"Inkbird Cook is not set up. Add it in Settings → Devices & services.":s.message,n&&this.isConnected)this._retryTimer=setTimeout(()=>this._subscribe(),vi)})}_onSnapshot(t){this._snapshot=t,this._error="",this._now=Nt();let e=!1;for(let i of t.probes){let s=this._startedAt.get(i.probe);this._startedAt.set(i.probe,i.started_at);let n=this._history.get(i.probe);if(s!==void 0&&s!==i.started_at)this._history.delete(i.probe),e=!0;else if(n&&i.sample&&i.sample[0]>(n.at(-1)?.[0]??-1/0)){let r=[...n,i.sample];if(i.phase==="idle"){let o=i.sample[0]-$i;this._history.set(i.probe,r.slice(r.findIndex((a)=>a[0]>=o)))}else this._history.set(i.probe,r);e=!0}if(this._sheet?.edit&&this._sheet.probe===i.probe&&i.started_at!==this._sheet.startedAt)this._sheet=null,this._showNotice(`The cook on probe ${i.probe} was stopped on another screen.`);if((Tt(i)||i.probe===this._detail)&&!this._history.has(i.probe))this._loadHistory(i.probe)}if(e)this._history=new Map(this._history);for(let i of this._acked)if(!t.alerts.some((s)=>s.id===i))this._acked.delete(i);this._updateSound(),this._syncTimer()}async _loadHistory(t){if(!this._hass||this._loading.has(t))return;this._loading.add(t);try{let{samples:e}=await this._hass.callWS({type:"inkbird_cook/history",probe:t}),i=this._snapshot?.probes.find((s)=>s.probe===t)?.sample;if(i&&i[0]>(e.at(-1)?.[0]??-1/0))e.push(i);this._history=new Map(this._history).set(t,e)}catch{}finally{this._loading.delete(t)}}_syncTimer(){let t=this._snapshot?.probes??[],e=!this.isConnected?0:t.some((i)=>i.phase==="resting")?1000:t.some(Tt)?15000:0;if(e===this._period)return;clearInterval(this._timer),this._timer=e?setInterval(()=>this._now=Nt(),e):void 0,this._period=e}_updateSound(){let t=this._snapshot?.alerts??[];this._beeper.playing=this._config.alarm_sound!==!1&&this._soundReady&&this.isConnected&&t.some((e)=>!this._acked.has(e.id))}_showNotice(t){this._notice=t,clearTimeout(this._noticeTimer),this._noticeTimer=setTimeout(()=>this._notice="",6000)}async _call(t,e=[]){if(!this._hass)return!1;try{return await this._hass.callWS(t),!0}catch(i){let s=lt(i);if(e.includes(s.code))return!0;return this._showNotice(s.message),s.code==="station_alarm"}}async _once(t,e){if(this._pending.has(t))return;this._pending=new Set(this._pending).add(t);try{await e()}finally{let i=new Set(this._pending);i.delete(t),this._pending=i}}_ack(t){for(let e of t)this._acked.add(e.id);this._updateSound()}_dismissAlert(t){return this._call({type:"inkbird_cook/dismiss_alert",alert_id:t.id},["not_found"])}_openDetail(t){this._detail=t,this._loadHistory(t),this._toTop()}_openSheet(t,e){this._sheet={probe:t.probe,edit:e,startedAt:t.started_at},this._toTop()}_toTop(){if(this.getBoundingClientRect().top<0)this.scrollIntoView({block:"start"})}render(){let t=this._snapshot;return d`<div class="card">
      ${this._header(t)}
      ${t?be(t.alerts,{dismiss:this._dismiss,startRest:this._restFromAlert,dismissAll:this._dismissAll,busy:this._alertBusy}):l}
      ${t&&!t.connected?d`<div class="notice"><ha-icon icon="mdi:sleep"></ha-icon>Station asleep. Press its button to wake it.</div>`:l}
      ${this._notice?d`<div class="notice warn" role="status"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${this._notice}</div>`:l}
      ${this._error?d`<div class="msg">${this._error}</div>`:!t?d`<div class="msg">Loading…</div>`:this._body(t)}
    </div>`}_header(t){let e=this._config.alarm_sound!==!1&&!this._soundReady;return d`<header>
      <span class="section">Probes</span>
      ${t?d`<span class="stat ${t.connected?"":"off"}">
              <ha-icon icon=${t.connected?"mdi:wifi":"mdi:wifi-off"}></ha-icon>${t.connected?"Station":"Offline"}
            </span>
            ${t.station_battery!==null?d`<span class="stat num" title="Station battery">
                  <ha-icon icon=${J(t.station_battery,!1)}></ha-icon>${t.station_battery}%
                </span>`:l}`:l}
      ${e?d`<button class="chip" @click=${this._unlockSound}>
            <ha-icon icon="mdi:volume-off"></ha-icon>Enable sound
          </button>`:l}
    </header>`}_body(t){let e=(n)=>t.probes.find((r)=>r.probe===n),i=this._sheet?e(this._sheet.probe):void 0;if(this._sheet&&i){let n=i.probe,r=this._sheet.edit||I(i)?"":i.charging?`Probe ${n} is in the dock. Take it out to start the cook.`:`No signal from probe ${n}. Bring it in range of the station.`;return d`<inkbird-cook-setup
        .foods=${this._foods}
        .unit=${this._unit}
        .probe=${n}
        .current=${this._sheet.edit?i.settings:null}
        .blocked=${r}
        .save=${this._save}
        @close=${()=>this._sheet=null}
      ></inkbird-cook-setup>`}let s=this._detail===null?void 0:e(this._detail);if(s){let n=s.probe;return d`<inkbird-cook-detail
        .probe=${s}
        .foods=${this._foods}
        .history=${this._history.get(n)}
        .unit=${this._unit}
        .now=${this._now}
        .busy=${{rest:this._pending.has(`rest:${n}`),stop:this._pending.has(`stop:${n}`)}}
        @back=${()=>this._detail=null}
        @edit=${()=>this._openSheet(s,s.settings!==null)}
        @rest=${()=>void this._once(`rest:${n}`,()=>this._call({type:"inkbird_cook/start_rest",probe:n}))}
        @stop=${()=>void this._once(`stop:${n}`,()=>this._call({type:"inkbird_cook/stop_cook",probe:n}))}
      ></inkbird-cook-detail>`}return d`<div class="grid">
      ${t.probes.map((n)=>Oe(n,{unit:this._unit,foods:this._foods,history:this._history.get(n.probe),now:this._now,open:(r)=>this._openDetail(r),setCook:()=>this._openSheet(n,!1)}))}
    </div>`}static styles=[Ce,q,pt,xe,v`
      :host {
        --ic-header: calc(var(--header-height, 56px) + var(--safe-area-inset-top, 0px));
        container-type: inline-size;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: var(--ic-gap);
        padding: var(--ic-gap);
        border-radius: var(--ic-radius-main);
        background: var(--ic-bg);
      }
      :host([panel]) .card {
        min-height: calc(100dvh - var(--ic-header));
      }
      header {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 16px;
        min-height: 36px;
        padding: 0 2px;
      }
      header .section {
        margin-right: auto;
      }
      .stat {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--ic-text-2);
        --mdc-icon-size: 18px;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 14px;
        border: 1px solid var(--ic-hairline);
        border-radius: 999px;
        background: var(--ic-surface);
        color: var(--ic-text-2);
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        --mdc-icon-size: 18px;
      }
      /* The tiles share the height of the panel, up to a sensible size. */
      .grid {
        flex: 1;
        display: grid;
        gap: var(--ic-gap);
        grid-template-columns: minmax(0, 420px);

        justify-content: center;
      }
      inkbird-cook-setup {
        width: 100%;
        max-width: 960px;
        align-self: center;
      }
      @container (min-width: 500px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 420px));
        }
      }
      @container (min-width: 880px) {
        .grid {
          grid-template-columns: repeat(4, minmax(0, 420px));
        }
      }
      @container (min-width: 1400px) {
        .grid {
          --gauge-max: 320px;
        }
      }
      .msg {
        padding: 48px 16px;
        text-align: center;
        color: var(--ic-text-2);
        font-size: 16px;
      }
      .notice {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 8px 14px;
        border-radius: var(--ic-radius-tile);
        border: 1px solid var(--ic-hairline);
        background: var(--ic-surface);
        color: var(--ic-text-2);
        font-size: 14px;
        font-weight: 500;
        --mdc-icon-size: 20px;
      }
      .notice.warn {
        color: var(--ic-amber);
        border-color: rgba(255, 176, 32, 0.3);
      }
      /* Short landscape screens: the wall tablet shows the card in about 672 px. */
      @media (max-height: 760px) {
        .card {
          gap: 8px;
          padding: 8px;
        }
        header {
          min-height: 32px;
        }
        .alert {
          padding: 8px 8px 8px 10px;
        }
      }
    `]}F("inkbird-cook-card",Be);var Vt=window;Vt.customCards=Vt.customCards??[];Vt.customCards.push({type:"inkbird-cook-card",name:"Inkbird Cook",description:"Probe temperatures, cook setup and alarms for the Inkbird meat thermometer."});
