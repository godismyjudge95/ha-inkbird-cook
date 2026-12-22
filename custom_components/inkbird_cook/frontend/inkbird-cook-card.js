var J=globalThis,Z=J.ShadowRoot&&(J.ShadyCSS===void 0||J.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,at=Symbol(),Ct=new WeakMap;class Q{constructor(t,e,i){if(this._$cssResult$=!0,i!==at)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(Z&&t===void 0){let i=e!==void 0&&e.length===1;i&&(t=Ct.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),i&&Ct.set(e,t))}return t}toString(){return this.cssText}}var Mt=(t)=>new Q(typeof t=="string"?t:t+"",void 0,at),v=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((s,n,r)=>s+((o)=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(n)+t[r+1],t[0]);return new Q(i,t,at)},Et=(t,e)=>{if(Z)t.adoptedStyleSheets=e.map((i)=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let s=document.createElement("style"),n=J.litNonce;n!==void 0&&s.setAttribute("nonce",n),s.textContent=i.cssText,t.appendChild(s)}},lt=Z?(t)=>t:(t)=>t instanceof CSSStyleSheet?((e)=>{let i="";for(let s of e.cssRules)i+=s.cssText;return Mt(i)})(t):t;var{is:Te,defineProperty:Pe,getOwnPropertyDescriptor:Re,getOwnPropertyNames:Ue,getOwnPropertySymbols:ze,getPrototypeOf:Oe}=Object,X=globalThis,Tt=X.trustedTypes,Le=Tt?Tt.emptyScript:"",He=X.reactiveElementPolyfillSupport,D=(t,e)=>t,ct={toAttribute(t,e){switch(e){case Boolean:t=t?Le:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch(s){i=null}}return i}},Rt=(t,e)=>!Te(t,e),Pt={attribute:!0,type:String,converter:ct,reflect:!1,useDefault:!1,hasChanged:Rt};Symbol.metadata??=Symbol("metadata"),X.litPropertyMetadata??=new WeakMap;class S extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=Pt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(t,i,e);s!==void 0&&Pe(this.prototype,t,s)}}static getPropertyDescriptor(t,e,i){let{get:s,set:n}=Re(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:s,set(r){let o=s?.call(this);n?.call(this,r),this.requestUpdate(t,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Pt}static _$Ei(){if(this.hasOwnProperty(D("elementProperties")))return;let t=Oe(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(D("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(D("properties"))){let e=this.properties,i=[...Ue(e),...ze(e)];for(let s of i)this.createProperty(s,e[s])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[i,s]of e)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[e,i]of this.elementProperties){let s=this._$Eu(e,i);s!==void 0&&this._$Eh.set(s,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let i=new Set(t.flat(1/0).reverse());for(let s of i)e.unshift(lt(s))}else t!==void 0&&e.push(lt(t));return e}static _$Eu(t,e){let i=e.attribute;return i===!1?void 0:typeof i=="string"?i:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise((t)=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach((t)=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let i of e.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Et(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach((t)=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach((t)=>t.hostDisconnected?.())}attributeChangedCallback(t,e,i){this._$AK(t,i)}_$ET(t,e){let i=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,i);if(s!==void 0&&i.reflect===!0){let n=(i.converter?.toAttribute!==void 0?i.converter:ct).toAttribute(e,i.type);this._$Em=t,n==null?this.removeAttribute(s):this.setAttribute(s,n),this._$Em=null}}_$AK(t,e){let i=this.constructor,s=i._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let n=i.getPropertyOptions(s),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:ct;this._$Em=s;let o=r.fromAttribute(e,n.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(t,e,i,s=!1,n){if(t!==void 0){let r=this.constructor;if(s===!1&&(n=this[t]),i??=r.getPropertyOptions(t),!((i.hasChanged??Rt)(n,e)||i.useDefault&&i.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,i))))return;this.C(t,e,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:i,reflect:s,wrapped:n},r){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),n!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||i||(e=void 0),this._$AL.set(t,e)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,n]of this._$Ep)this[s]=n;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,n]of i){let{wrapped:r}=n,o=this[s];r!==!0||this._$AL.has(s)||o===void 0||this.C(s,void 0,n,o)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach((i)=>i.hostUpdate?.()),this.update(e)):this._$EM()}catch(i){throw t=!1,this._$EM(),i}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach((e)=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach((e)=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}}S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[D("elementProperties")]=new Map,S[D("finalized")]=new Map,He?.({ReactiveElement:S}),(X.reactiveElementVersions??=[]).push("2.1.2");var dt=globalThis,Ut=(t)=>t,Y=dt.trustedTypes,zt=Y?Y.createPolicy("lit-html",{createHTML:(t)=>t}):void 0;var C=`lit$${Math.random().toFixed(9).slice(2)}$`,Ft="?"+C,Ne=`<${Ft}>`,P=document,V=()=>P.createComment(""),I=(t)=>t===null||typeof t!="object"&&typeof t!="function",pt=Array.isArray,De=(t)=>pt(t)||typeof t?.[Symbol.iterator]=="function";var F=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ot=/-->/g,Lt=/>/g,E=RegExp(`>|[ 	
\f\r](?:([^\\s"'>=/]+)([ 	
\f\r]*=[ 	
\f\r]*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Ht=/'/g,Nt=/"/g,Vt=/^(?:script|style|textarea|title)$/i,ht=(t)=>(e,...i)=>({_$litType$:t,strings:e,values:i}),c=ht(1),u=ht(2),ii=ht(3),R=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),Dt=new WeakMap,T=P.createTreeWalker(P,129);function It(t,e){if(!pt(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return zt!==void 0?zt.createHTML(e):e}var Fe=(t,e)=>{let i=t.length-1,s=[],n,r=e===2?"<svg>":e===3?"<math>":"",o=F;for(let a=0;a<i;a++){let d=t[a],g,p,m=-1,_=0;for(;_<d.length&&(o.lastIndex=_,p=o.exec(d),p!==null);)_=o.lastIndex,o===F?p[1]==="!--"?o=Ot:p[1]!==void 0?o=Lt:p[2]!==void 0?(Vt.test(p[2])&&(n=RegExp("</"+p[2],"g")),o=E):p[3]!==void 0&&(o=E):o===E?p[0]===">"?(o=n??F,m=-1):p[1]===void 0?m=-2:(m=o.lastIndex-p[2].length,g=p[1],o=p[3]===void 0?E:p[3]==='"'?Nt:Ht):o===Nt||o===Ht?o=E:o===Ot||o===Lt?o=F:(o=E,n=void 0);let x=o===E&&t[a+1].startsWith("/>")?" ":"";r+=o===F?d+Ne:m>=0?(s.push(g),d.slice(0,m)+"$lit$"+d.slice(m)+C+x):d+C+(m===-2?a:x)}return[It(t,r+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]};class B{constructor({strings:t,_$litType$:e},i){let s;this.parts=[];let n=0,r=0,o=t.length-1,a=this.parts,[d,g]=Fe(t,e);if(this.el=B.createElement(d,i),T.currentNode=this.el.content,e===2||e===3){let p=this.el.content.firstChild;p.replaceWith(...p.childNodes)}for(;(s=T.nextNode())!==null&&a.length<o;){if(s.nodeType===1){if(s.hasAttributes())for(let p of s.getAttributeNames())if(p.endsWith("$lit$")){let m=g[r++],_=s.getAttribute(p).split(C),x=/([.?@])?(.*)/.exec(m);a.push({type:1,index:n,name:x[2],strings:_,ctor:x[1]==="."?jt:x[1]==="?"?Wt:x[1]==="@"?Gt:W}),s.removeAttribute(p)}else p.startsWith(C)&&(a.push({type:6,index:n}),s.removeAttribute(p));if(Vt.test(s.tagName)){let p=s.textContent.split(C),m=p.length-1;if(m>0){s.textContent=Y?Y.emptyScript:"";for(let _=0;_<m;_++)s.append(p[_],V()),T.nextNode(),a.push({type:2,index:++n});s.append(p[m],V())}}}else if(s.nodeType===8)if(s.data===Ft)a.push({type:2,index:n});else{let p=-1;for(;(p=s.data.indexOf(C,p+1))!==-1;)a.push({type:7,index:n}),p+=C.length-1}n++}}static createElement(t,e){let i=P.createElement("template");return i.innerHTML=t,i}}function U(t,e,i=t,s){if(e===R)return e;let n=s!==void 0?i._$Co?.[s]:i._$Cl,r=I(e)?void 0:e._$litDirective$;return n?.constructor!==r&&(n?._$AO?.(!1),r===void 0?n=void 0:(n=new r(t),n._$AT(t,i,s)),s!==void 0?(i._$Co??=[])[s]=n:i._$Cl=n),n!==void 0&&(e=U(t,n._$AS(t,e.values),n,s)),e}class Bt{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:i}=this._$AD,s=(t?.creationScope??P).importNode(e,!0);T.currentNode=s;let n=T.nextNode(),r=0,o=0,a=i[0];for(;a!==void 0;){if(r===a.index){let d;a.type===2?d=new j(n,n.nextSibling,this,t):a.type===1?d=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(d=new qt(n,this,t)),this._$AV.push(d),a=i[++o]}r!==a?.index&&(n=T.nextNode(),r++)}return T.currentNode=P,s}p(t){let e=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(t,i,e),e+=i.strings.length-2):i._$AI(t[e])),e++}}class j{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,i,s){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=U(this,t,e),I(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==R&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):De(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&I(this._$AH)?this._$AA.nextSibling.data=t:this.T(P.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:i}=t,s=typeof i=="number"?this._$AC(t):(i.el===void 0&&(i.el=B.createElement(It(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(e);else{let n=new Bt(s,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(t){let e=Dt.get(t.strings);return e===void 0&&Dt.set(t.strings,e=new B(t)),e}k(t){pt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,i,s=0;for(let n of t)s===e.length?e.push(i=new j(this.O(V()),this.O(V()),this,this.options)):i=e[s],i._$AI(n),s++;s<e.length&&(this._$AR(i&&i._$AB.nextSibling,s),e.length=s)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let i=Ut(t).nextSibling;Ut(t).remove(),t=i}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}}class W{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,i,s,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=s,this.options=n,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=l}_$AI(t,e=this,i,s){let n=this.strings,r=!1;if(n===void 0)t=U(this,t,e,0),r=!I(t)||t!==this._$AH&&t!==R,r&&(this._$AH=t);else{let o=t,a,d;for(t=n[0],a=0;a<n.length-1;a++)d=U(this,o[i+a],e,a),d===R&&(d=this._$AH[a]),r||=!I(d)||d!==this._$AH[a],d===l?t=l:t!==l&&(t+=(d??"")+n[a+1]),this._$AH[a]=d}r&&!s&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}}class jt extends W{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}}class Wt extends W{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}}class Gt extends W{constructor(t,e,i,s,n){super(t,e,i,s,n),this.type=5}_$AI(t,e=this){if((t=U(this,t,e,0)??l)===R)return;let i=this._$AH,s=t===l&&i!==l||t.capture!==i.capture||t.once!==i.once||t.passive!==i.passive,n=t!==l&&(i===l||s);s&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}}class qt{constructor(t,e,i){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(t){U(this,t)}}var Ve=dt.litHtmlPolyfillSupport;Ve?.(B,j),(dt.litHtmlVersions??=[]).push("3.3.3");var Kt=(t,e,i)=>{let s=i?.renderBefore??e,n=s._$litPart$;if(n===void 0){let r=i?.renderBefore??null;s._$litPart$=n=new j(e.insertBefore(V(),r),r,void 0,i??{})}return n._$AI(t),n};var ut=globalThis;class w extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Kt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return R}}w._$litElement$=!0,w.finalized=!0,ut.litElementHydrateSupport?.({LitElement:w});var Ie=ut.litElementPolyfillSupport;Ie?.({LitElement:w});(ut.litElementVersions??=[]).push("4.2.2");var Jt=["#ff6a3d","#3f9cff","#34d27b","#b27dff"];function A(t){return Jt[(t-1)%Jt.length]}function tt(t,e){let i=t.settings;if(i?.label)return i.label;let s=i?.food?e.find((n)=>n.id===i.food):void 0;if(s){let n=s.doneness.find((r)=>r.id===i.doneness);return n&&s.doneness.length>1?`${s.name} · ${n.name}`:s.name}return i?`Probe ${t.probe} cook`:`Probe ${t.probe}`}var Zt=4;function Qt(t,e){let i=t.started_at??-1/0,s=e?.find((n)=>n[0]>=i&&n[1]!==null);if(s)return s[1];return Math.min(t.food_c??Zt,Zt)}function mt(t){return t.phase!=="idle"}function et(t){if(t&&typeof t==="object"){let e=t;return{code:typeof e.code==="string"?e.code:"",message:typeof e.message==="string"&&e.message?e.message:"The request failed."}}return{code:"",message:t===3?"Home Assistant is offline.":"The request failed."}}function Be(t){if(t==="pre_alarm")return"amber";if(t==="rest_done")return"green";return"red"}function Xt(t,e){if(!t.length)return l;return c`<section class="alerts" role="alert">
    ${t.map((i)=>c`<div class="alert ${Be(i.kind)}">
        <span class="badge" style="--c:${A(i.probe)}">${i.probe}</span>
        <span class="alert-msg">${i.message}</span>
        <span class="alert-actions">
          ${i.kind==="target"?c`<button class="btn solid" @click=${()=>e.startRest(i)}>Start rest</button>`:l}
          <button class="btn" @click=${()=>e.dismiss(i)}>Dismiss</button>
        </span>
      </div>`)}
    ${t.length>1?c`<div class="alert-all"><button class="btn" @click=${e.dismissAll}>Dismiss all</button></div>`:l}
  </section>`}class ft{constructor(){}get ready(){return this.ctx?.state==="running"}unlock(){if(!this.ctx){let t=window.AudioContext??window.webkitAudioContext;if(!t)return Promise.resolve();this.ctx=new t}return this.ctx.state==="running"?Promise.resolve():this.ctx.resume().catch(()=>{return})}set playing(t){if(t&&!this.timer)this.pattern(),this.timer=setInterval(()=>this.pattern(),1800);else if(!t&&this.timer)clearInterval(this.timer),this.timer=void 0}pattern(){let t=this.ctx;if(!t||t.state!=="running")return;let e=t.currentTime;for(let i of[0,0.22,0.44]){let s=t.createOscillator(),n=t.createGain();s.type="square",s.frequency.value=2200,n.gain.setValueAtTime(0,e+i),n.gain.linearRampToValueAtTime(0.18,e+i+0.01),n.gain.setValueAtTime(0.18,e+i+0.13),n.gain.linearRampToValueAtTime(0,e+i+0.15),s.connect(n).connect(t.destination),s.start(e+i),s.stop(e+i+0.16)}}}function Yt(t){return t==="°F"?"°F":"°C"}function z(t,e){return e==="°F"?t*1.8+32:t}function G(t,e){return e==="°F"?(t-32)/1.8:t}function gt(t,e){return e==="°F"?t*1.8:t}function bt(t,e){return e==="°F"?t/1.8:t}function _t(t){return t==="°F"?1:0.5}function te(t,e){let i=_t(e);return Math.round(t/i)*i}function f(t,e){if(t===null||t===void 0)return"—";return q(z(t,e),e)}function q(t,e){let i=e==="°F"?Math.round(t).toString():(Math.round(t*10)/10).toFixed(1);return i==="-0"?"0":i.replace("-","−")}function ee(t,e){let i=Math.round(gt(t,e)*10)/10;return`${Number.isInteger(i)?i:i.toFixed(1)}°`}function xt(t){let e=Math.round(t/60);if(e<1)return"<1 min";if(e<60)return`${e} min`;let i=Math.floor(e/60),s=e%60;return s===0?`${i} h`:`${i} h ${s} min`}function ie(t,e){if(t===null)return"Estimating…";if(t-e<30)return"Done soon";return`Done in ${xt(t-e)}`}function it(t){let e=Math.max(0,Math.ceil(t)),i=Math.floor(e/3600),s=Math.floor(e%3600/60),r=(e%60).toString().padStart(2,"0");return i>0?`${i}:${s.toString().padStart(2,"0")}:${r}`:`${s}:${r}`}function O(t){return new Date(t*1000).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}function se(t,e,i,s=120){let n=[],r=[],o=-1/0;for(let a of t){let d=a[e];if(d===null||a[0]-o>s){if(r.length)n.push(r);r=[]}if(d!==null)r.push([a[0],i(d)]);o=a[0]}if(r.length)n.push(r);return n}function je(t,e,i,s){if(t.length<=s*2||i<=e)return t;let n=[],r=-1,o=null,a=null,d=()=>{if(!o||!a)return;if(o===a)n.push(o);else if(o[0]<a[0])n.push(o,a);else n.push(a,o)};for(let g of t){let p=Math.min(Math.floor((g[0]-e)/(i-e)*s),s-1);if(p!==r)d(),r=p,o=a=g;else{if(g[1]<o[1])o=g;if(g[1]>a[1])a=g}}return d(),n}function ne(t,e,i,s){let n=e===t?0:(s-i)/(e-t);return(r)=>i+(r-t)*n}function We(t,e){let i=Math.max(t,0.000000001)/Math.max(e,1),s=10**Math.floor(Math.log10(i)),n=i/s;return(n<=1?1:n<=2?2:n<=5?5:10)*s}function Ge(t,e,i){let s=[];for(let n=Math.ceil(t/i-0.000000001)*i;n<=e+0.000000001;n+=i)s.push(Math.round(n*1e6)/1e6);return s}var re=[60,120,300,600,900,1800,3600,7200,10800,21600,43200];function qe(t,e,i,s){let n=re.find((o)=>(e-t)/o<=i)??re.at(-1),r=[];for(let o=Math.ceil((t+s)/n)*n-s;o<=e;o+=n)r.push(o);return r}function oe(t,e,i){return t.map((s)=>s.map((n,r)=>`${r?"L":"M"}${e(n[0]).toFixed(1)} ${i(n[1]).toFixed(1)}`).join("")).join("")}var b={left:44,right:12,top:12,bottom:28};function ae(t){let e=(h)=>z(h,t.unit),i=Math.max(t.width,120),s=t.height,n=i-b.left-b.right,r=se(t.samples,1,e),o=se(t.samples,2,e),a=t.target===null?null:e(t.target),d=t.rangeMin===null?null:e(t.rangeMin),g=t.rangeMax===null?null:e(t.rangeMax),p=t.samples.length?t.samples[0][0]:Date.now()/1000-1800,m=Math.max(t.samples.length?t.samples.at(-1)[0]:p,p+600),_=[...r.flat(),...o.flat()].map((h)=>h[1]);for(let h of[a,d,g])if(h!==null)_.push(h);let x=_.length?Math.min(..._):e(0),M=_.length?Math.max(..._):e(100);if(M-x<10)M=x+10;let Ae=Math.max(2,Math.floor((s-b.top-b.bottom)/40)),H=We(M-x,Ae);x=Math.floor(x/H)*H,M=Math.ceil(M/H)*H;let N=ne(p,m,b.left,i-b.right),k=ne(x,M,s-b.bottom,b.top),Se=Math.max(Math.round(n),10),St=(h)=>h.map((Ee)=>je(Ee,p,m,Se)),Ce=-new Date().getTimezoneOffset()*60,Me=qe(p,m,Math.max(2,Math.floor(n/90)),Ce).filter((h)=>N(h)>=b.left+24&&N(h)<=i-b.right-30);return u`<svg class="chart" viewBox="0 0 ${i} ${s}" width=${i} height=${s} role="img" aria-label="Temperature graph">
    ${d!==null&&g!==null?u`<rect x=${b.left} width=${n} y=${k(g)} height=${Math.max(k(d)-k(g),0)} fill="var(--ic-amber)" opacity="0.1"></rect>`:l}
    ${Ge(x,M,H).map((h)=>u`<line x1=${b.left} x2=${i-b.right} y1=${k(h)} y2=${k(h)} stroke="var(--ic-grid)"></line>
        <text x=${b.left-8} y=${k(h)+4} text-anchor="end" class="axis">${q(h,t.unit)}°</text>`)}
    ${Me.map((h)=>u`<text x=${N(h)} y=${s-8} text-anchor="middle" class="axis">${O(h)}</text>`)}
    ${a!==null?u`<line x1=${b.left} x2=${i-b.right} y1=${k(a)} y2=${k(a)} stroke="var(--ic-fg)" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.7"></line>`:l}
    <path d=${oe(St(o),N,k)} fill="none" stroke=${t.color} stroke-width="1.5" opacity="0.45" stroke-linejoin="round"></path>
    <path d=${oe(St(r),N,k)} fill="none" stroke=${t.color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>
  </svg>`}var le=u`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c.6 3.2-1 5-2.6 6.8C7.8 10.6 6 12.4 6 15a6 6 0 0 0 12 0c0-2.3-1.1-4-2.2-5.2-.3 1.5-1 2.6-2.2 3.1.6-3.6-.2-7.6-1.6-10.9zm0 18a3 3 0 0 1-3-3c0-1.6 1.2-2.6 2.2-3.6.3 1.3 1.1 2 2.1 2.4.5-.6.8-1.2.9-1.9.5.7.8 1.5.8 2.6a3 3 0 0 1-3 3.5z"/></svg>`,st=u`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>`,ce=u`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>`,de=u`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M5 12h14"/></svg>`,pe=u`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M5 12h14M12 5v14"/></svg>`,Si=u`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 8h15v8H3zM21 11v2"/></svg>`;var he=v`
  :host {
    --ic-bg: #0b0c0f;
    --ic-surface: #15171c;
    --ic-raised: #20232a;
    --ic-press: #2b2f38;
    --ic-fg: #f4f5f7;
    --ic-muted: rgba(244, 245, 247, 0.66);
    --ic-faint: rgba(244, 245, 247, 0.42);
    --ic-line: rgba(244, 245, 247, 0.1);
    --ic-track: #2a2d35;
    --ic-grid: rgba(244, 245, 247, 0.07);
    --ic-red: #ff4b4b;
    --ic-amber: #ffb020;
    --ic-green: #3ddc84;
    --ic-radius: 18px;
    --ic-font: var(--ha-font-family-body, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
    display: block;
    color: var(--ic-fg);
    font-family: var(--ic-font);
    -webkit-font-smoothing: antialiased;
  }
`,L=v`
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
  .btn {
    min-height: 56px;
    padding: 0 22px;
    border-radius: 14px;
    border: 1px solid var(--ic-line);
    background: var(--ic-raised);
    font-size: 17px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn:active {
    background: var(--ic-press);
  }
  .btn.solid {
    background: var(--c, var(--ic-fg));
    border-color: transparent;
    color: #0b0c0f;
  }
  .btn.danger {
    background: var(--ic-red);
    border-color: transparent;
    color: #fff;
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .icon-btn {
    width: 56px;
    height: 56px;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--ic-line);
    background: var(--ic-raised);
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .icon-btn svg {
    width: 26px;
    height: 26px;
  }
  .badge {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--c);
    color: #0b0c0f;
    font-weight: 800;
    font-size: 17px;
  }
  .gauge {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .gauge .g-main {
    fill: var(--ic-fg);
    font-size: 50px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: -1px;
  }
  .gauge .g-sub {
    fill: var(--ic-muted);
    font-size: 17px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .gauge .pulse {
    transform-origin: 100px 100px;
    animation: pulse 1.6s ease-out infinite;
  }
  @keyframes pulse {
    from {
      opacity: 0.55;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(1.16);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .gauge .pulse {
      animation: none;
      opacity: 0.25;
    }
  }
`;var nt=135,ge=270;function rt(t,e,i,s){let n=s*Math.PI/180;return{x:t+i*Math.cos(n),y:e+i*Math.sin(n)}}function ue(t,e,i,s,n){let r=Math.min(Math.max(n-s,0),359.99),o=rt(t,e,i,s),a=rt(t,e,i,s+r),d=r>180?1:0;return`M ${o.x.toFixed(2)} ${o.y.toFixed(2)} A ${i} ${i} 0 ${d} 1 ${a.x.toFixed(2)} ${a.y.toFixed(2)}`}function me(t,e,i){if(t===null)return 0;if(i<=e)return t>=i?1:0;return Math.min(Math.max((t-e)/(i-e),0),1)}function fe(t){return nt+ge*t}var y=100,K=84;function be(t){let e=t.target===null?0:me(t.value,t.start,t.target),i=nt+ge,s=t.target!==null&&t.preAlarm>0&&t.target-t.preAlarm>t.start?fe(me(t.target-t.preAlarm,t.start,t.target)):null,n=s===null?null:rt(y,y,K-13,s),r=s===null?null:rt(y,y,K+13,s);return u`<svg class="gauge" viewBox="0 0 200 200" role="img" aria-label=${`${t.main} ${t.sub}`}>
    ${t.pulse?u`<circle class="pulse" cx=${y} cy=${y} r=${K} fill="none" stroke=${t.color} stroke-width="12"></circle>`:l}
    <path d=${ue(y,y,K,nt,i)} fill="none" stroke="var(--ic-track)" stroke-width="14" stroke-linecap="round"></path>
    ${e>0?u`<path d=${ue(y,y,K,nt,fe(e))} fill="none" stroke=${t.color} stroke-width="14" stroke-linecap="round"></path>`:l}
    ${n&&r?u`<line x1=${n.x} y1=${n.y} x2=${r.x} y2=${r.y} stroke="var(--ic-fg)" stroke-width="3" stroke-linecap="round"></line>`:l}
    <text x=${y} y="108" text-anchor="middle" class="g-main">${t.main}</text>
    <text x=${y} y="140" text-anchor="middle" class="g-sub">${t.sub}</text>
  </svg>`}function vt(t,e,i){if(t.charging)return{text:"In dock",tone:"muted"};if(!t.connected)return t.phase==="idle"?{text:"No probe",tone:"muted"}:{text:"No probe signal",tone:"red"};switch(t.phase){case"idle":return{text:"Not cooking",tone:"muted"};case"cooking":return{text:ie(t.eta,e),tone:""};case"almost":return{text:"Almost ready",tone:"amber"};case"ready":return{text:"Ready — take it off",tone:"green"};case"resting":{let s=t.rest_ends_at===null?"":` ${it(t.rest_ends_at-e)}`,n=t.peak_c===null?void 0:`Peak ${f(t.peak_c,i)}°`;return{text:`Resting${s}`,tone:"",note:n}}case"done":return{text:"Rest done",tone:"green"}}}function Ke(t){let e=t.settings;if(!e||t.ambient_c===null)return"";if(e.ambient_max_c!==null&&t.ambient_c>e.ambient_max_c)return"high";if(e.ambient_min_c!==null&&t.ambient_c<e.ambient_min_c)return"low";return""}function $t(t,e){let i=t.settings,s=i&&i.ambient_min_c!==null&&i.ambient_max_c!==null?c`<span class="range">${f(i.ambient_min_c,e)}–${f(i.ambient_max_c,e)}°</span>`:l;return c`<div class="ambient ${Ke(t)}">
    ${le}<span class="num">${f(t.ambient_c,e)}°</span>${s}
  </div>`}function yt(t,e){let i=t.settings?.target_c??null,s=t.connected&&!t.charging;return c`${be({color:A(t.probe),value:s?t.food_c:null,start:Qt(t,e.history),target:i,preAlarm:t.settings?.pre_alarm_c??0,main:s?`${f(t.food_c,e.unit)}°`:"—",sub:i===null?"No target":`Target ${f(i,e.unit)}°`,pulse:t.phase==="ready"})}`}function _e(t,e){let i=vt(t,e.now,e.unit),s=t.charging||!t.connected&&t.phase==="idle",n=()=>e.open(t.probe);return c`<div
    class="tile ${s?"dim":""} ${t.phase}"
    style="--c:${A(t.probe)}"
    role="button"
    tabindex="0"
    aria-label=${`Probe ${t.probe} details`}
    @click=${n}
    @keydown=${(r)=>(r.key==="Enter"||r.key===" ")&&n()}
  >
    <div class="tile-head">
      <span class="badge">${t.probe}</span>
      <span class="label">${tt(t,e.foods)}</span>
      ${t.battery!==null?c`<span class="batt num">${t.battery}%</span>`:l}
    </div>
    <div class="tile-gauge">${yt(t,e)}</div>
    ${$t(t,e.unit)}
    <div class="status ${i.tone} num">${i.text}</div>
    ${i.note?c`<div class="status-note num">${i.note}</div>`:l}
    ${t.phase==="idle"&&!s?c`<button
          class="btn solid set"
          @click=${(r)=>{r.stopPropagation(),e.setCook(t.probe)}}
        >
          Set cook
        </button>`:l}
  </div>`}var ot=v`
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px 16px 16px;
    border-radius: var(--ic-radius);
    background: var(--ic-surface);
    border: 1px solid var(--ic-line);
    border-top: 4px solid var(--c);
    cursor: pointer;
    min-width: 0;
    -webkit-tap-highlight-color: transparent;
  }
  .tile:active {
    background: var(--ic-raised);
  }
  .tile.dim {
    opacity: 0.5;
  }
  .tile.ready {
    border-color: var(--ic-green);
    box-shadow: 0 0 0 2px var(--ic-green) inset;
  }
  .tile-head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 32px;
  }
  .label {
    flex: 1;
    min-width: 0;
    font-size: 18px;
    font-weight: 650;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .batt {
    color: var(--ic-muted);
    font-size: 14px;
  }
  /* The gauge also shrinks with the screen height, so the grid fits short
     landscape screens such as a wall tablet without a scroll. */
  .tile-gauge {
    width: min(100%, var(--gauge-max, 230px), max(150px, calc(100vh - 392px)));
    margin: 4px auto -14px;
  }
  .ambient {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 18px;
    font-weight: 600;
    color: var(--ic-muted);
  }
  .ambient .glyph {
    width: 20px;
    height: 20px;
    color: var(--ic-amber);
  }
  .ambient .range {
    font-size: 14px;
    font-weight: 500;
    color: var(--ic-faint);
    margin-left: 4px;
  }
  .ambient.low,
  .ambient.low .range {
    color: var(--ic-amber);
  }
  .ambient.high,
  .ambient.high .range,
  .ambient.high .glyph {
    color: var(--ic-red);
  }
  .status {
    text-align: center;
    font-size: 20px;
    font-weight: 700;
    min-height: 28px;
  }
  .status-note {
    margin-top: -6px;
    text-align: center;
    font-size: 15px;
    color: var(--ic-muted);
  }
  .status.muted {
    color: var(--ic-muted);
    font-weight: 600;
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
    margin-top: 4px;
    width: 100%;
  }
`;class xe extends w{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.now=0;this._confirmStop=!1;this._size={width:0,height:0};this._observer=new ResizeObserver(([t])=>{let e=Math.floor(t.contentRect.width),i=Math.floor(t.contentRect.height);if(e!==this._size.width||i!==this._size.height)this._size={width:e,height:i}})}static properties={probe:{attribute:!1},foods:{attribute:!1},history:{attribute:!1},unit:{attribute:!1},now:{attribute:!1},_confirmStop:{state:!0},_size:{state:!0}};firstUpdated(){this._observer.observe(this.renderRoot.querySelector(".chart-box"))}disconnectedCallback(){super.disconnectedCallback(),this._observer.disconnect()}willUpdate(t){if(t.has("probe")&&this.probe.phase==="idle")this._confirmStop=!1}_emit(t){this.dispatchEvent(new CustomEvent(t))}render(){let t=this.probe,e=t.settings,i=vt(t,this.now,this.unit);return c`<div class="detail" style="--c:${A(t.probe)}">
      <div class="top">
        <button class="icon-btn" aria-label="Back" @click=${()=>this._emit("back")}>${st}</button>
        <span class="badge">${t.probe}</span>
        <h2>${tt(t,this.foods)}</h2>
      </div>
      <div class="body">
        <div class="left">
          <div class="big-gauge">${yt(t,this)}</div>
          ${$t(t,this.unit)}
          <div class="status ${i.tone} num">${i.text}</div>
        </div>
        <div class="right">
          <div class="chart-box">
            ${this._size.width?ae({width:this._size.width,height:this._size.height,samples:this.history??[],unit:this.unit,color:A(t.probe),target:e?.target_c??null,rangeMin:e?.ambient_min_c??null,rangeMax:e?.ambient_max_c??null}):l}
            ${this.history===void 0?c`<div class="chart-note">Loading…</div>`:l}
            ${this.history?.length===0?c`<div class="chart-note">No readings yet</div>`:l}
          </div>
          <div class="legend">
            <span><i class="food"></i>Food</span><span><i class="amb"></i>Grill</span>
            ${e?c`<span><i class="tgt"></i>Target</span>`:l}
          </div>
          ${e?this._stats(t):l}
        </div>
      </div>
      <div class="actions">${this._actions(t)}</div>
    </div>`}_stats(t){let e=t.settings,i=this.unit,s=[];if(t.started_at!==null)s.push(["Started",O(t.started_at)]),s.push(["Elapsed",xt(this.now-t.started_at)]);if(t.ready_at!==null)s.push(["Ready at",O(t.ready_at)]);else if(t.eta!==null)s.push(["Done at",O(t.eta)]);else s.push(["Done at","Estimating…"]);if(s.push(["Target",`${f(e.target_c,i)}°`]),s.push(["Pre-alarm",e.pre_alarm_c>0?`${ee(e.pre_alarm_c,i)} before`:"Off"]),s.push(["Grill range",e.ambient_min_c!==null&&e.ambient_max_c!==null?`${f(e.ambient_min_c,i)}–${f(e.ambient_max_c,i)}°`:"Off"]),t.rest_ends_at!==null&&t.phase==="resting")s.push(["Rest left",it(t.rest_ends_at-this.now)]);else s.push(["Rest",`${e.rest_minutes} min`]);if(t.peak_c!==null)s.push(["Peak",`${f(t.peak_c,i)}°`]);return c`<dl class="stats">
      ${s.map(([n,r])=>c`<div><dt>${n}</dt><dd class="num">${r}</dd></div>`)}
    </dl>`}_actions(t){if(t.phase==="idle")return c`<button class="btn solid" @click=${()=>this._emit("edit")}>Set cook</button>`;if(this._confirmStop)return c`<span class="confirm">Stop this cook?</span>
        <button class="btn" @click=${()=>this._confirmStop=!1}>Keep cooking</button>
        <button class="btn danger" @click=${()=>this._emit("stop")}>Stop cook</button>`;let e=t.phase==="cooking"||t.phase==="almost"||t.phase==="ready";return c`
      ${e?c`<button class="btn solid" @click=${()=>this._emit("rest")}>Start rest</button>`:l}
      ${t.phase!=="done"?c`<button class="btn" @click=${()=>this._emit("edit")}>Change target</button>`:l}
      <button class="btn" @click=${()=>this._confirmStop=!0}>Stop cook</button>
    `}static styles=[L,ot,v`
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
        padding: 16px;
        border-radius: var(--ic-radius);
        background: var(--ic-surface);
        border: 1px solid var(--ic-line);
        border-top: 4px solid var(--c);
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
        font-size: 24px;
        font-weight: 700;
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
        fill: var(--ic-faint);
        font-size: 12px;
        font-variant-numeric: tabular-nums;
      }
      .chart-note {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--ic-muted);
      }
      .legend {
        display: flex;
        gap: 18px;
        font-size: 14px;
        color: var(--ic-muted);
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
        border-top: 2px dashed var(--ic-fg);
      }
      .stats {
        margin: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 8px;
      }
      .stats div {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--ic-raised);
        min-width: 0;
      }
      dt {
        font-size: 13px;
        color: var(--ic-muted);
      }
      dd {
        margin: 2px 0 0;
        font-size: 19px;
        font-weight: 650;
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
        font-size: 18px;
        font-weight: 600;
      }
      @container (max-width: 759px) {
        .actions .btn {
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
          height: clamp(130px, calc(100vh - 480px), 340px);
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
          font-size: 17px;
        }
      }
    `]}customElements.define("inkbird-cook-detail",xe);var Je={"°F":[0,3,5,10],"°C":[0,2,3,5]},Ze={"°F":5,"°C":3},ve=[G(225,"°F"),G(275,"°F")],$e=G(160,"°F"),wt=5;class ye{constructor(){}start(t){this.stop(),t();let e=400,i=()=>{t(),e=Math.max(50,e*0.8),this.timer=setTimeout(i,e)};this.timer=setTimeout(i,e)}stop(){clearTimeout(this.timer),this.timer=void 0}}class we extends w{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.probe=1;this.current=null;this._step=1;this._food=null;this._doneness=null;this._target=$e;this._preAlarm=0;this._rangeOn=!1;this._rangeMin=ve[0];this._rangeMax=ve[1];this._rest=wt;this._label="";this._busy=!1;this._error="";this._hold=new ye}static properties={foods:{attribute:!1},unit:{attribute:!1},probe:{attribute:!1},current:{attribute:!1},_step:{state:!0},_food:{state:!0},_doneness:{state:!0},_target:{state:!0},_preAlarm:{state:!0},_rangeOn:{state:!0},_rangeMin:{state:!0},_rangeMax:{state:!0},_rest:{state:!0},_label:{state:!0},_busy:{state:!0},_error:{state:!0}};connectedCallback(){super.connectedCallback();let t=this.current;if(this._preAlarm=bt(Ze[this.unit],this.unit),!t)return;if(this._step=3,this._food=this.foods.find((e)=>e.id===t.food)??null,this._doneness=this._food?.doneness.find((e)=>e.id===t.doneness)??null,this._target=t.target_c,this._preAlarm=t.pre_alarm_c,this._rangeOn=t.ambient_min_c!==null&&t.ambient_max_c!==null,t.ambient_min_c!==null)this._rangeMin=t.ambient_min_c;if(t.ambient_max_c!==null)this._rangeMax=t.ambient_max_c;this._rest=t.rest_minutes,this._label=t.label}disconnectedCallback(){super.disconnectedCallback(),this._hold.stop()}_pickFood(t){if(this._food=t,this._doneness=null,this._error="",!t)this._target=$e,this._rest=wt,this._step=3;else if(t.doneness.length===1)this._pickDoneness(t.doneness[0]);else this._step=2}_pickDoneness(t){this._doneness=t,this._target=t.target_c,this._rest=this._food?.rest_minutes??wt,this._step=3}_back(){if(this._error="",this._step===3&&this._food&&this._food.doneness.length>1)this._step=2;else this._step=1}_nudge(t,e){return G(te(z(t,this.unit),this.unit)+e*_t(this.unit),this.unit)}async _submit(){let t={type:"inkbird_cook/start_cook",probe:this.probe,target_c:Math.round(this._target*100)/100,label:this._label.trim(),food:this._food?.id??"",doneness:this._doneness?.id??"",pre_alarm_c:Math.round(this._preAlarm*100)/100,rest_minutes:this._rest};if(this._rangeOn)t.ambient_min_c=Math.round(this._rangeMin*100)/100,t.ambient_max_c=Math.round(this._rangeMax*100)/100;this._busy=!0,this._error="";try{await this.save(t)}catch(e){this._error=String(e)}finally{this._busy=!1}}render(){let t={1:"Choose food",2:this._food?.name??"Doneness",3:this.current?"Change cook":"Settings"},e=this._step>1&&!(this.current&&this._step===3);return c`<div class="sheet" style="--c:${A(this.probe)}">
      <div class="top">
        ${e?c`<button class="icon-btn" aria-label="Back" @click=${this._back}>${st}</button>`:l}
        <span class="badge">${this.probe}</span>
        <h2>${t[this._step]}</h2>
        <button class="icon-btn close" aria-label="Close" @click=${()=>this.dispatchEvent(new CustomEvent("close"))}>
          ${ce}
        </button>
      </div>
      ${this._step===1?this._foods():this._step===2?this._donenessStep():this._settings()}
    </div>`}_foods(){return c`<div class="choices foods">
      ${this.foods.map((t)=>c`<button class="choice food" @click=${()=>this._pickFood(t)}>
          <span class="cat">${t.category}</span><span>${t.name}</span>
        </button>`)}
      <button class="choice food" @click=${()=>this._pickFood(null)}>
        <span class="cat">Other</span><span>Custom</span>
      </button>
    </div>`}_donenessStep(){return c`<div class="choices wide">
      ${this._food.doneness.map((t)=>c`<button class="choice doneness" @click=${()=>this._pickDoneness(t)}>
          <span>${t.name}</span><span class="temp num">${f(t.target_c,this.unit)}°</span>
        </button>`)}
    </div>`}_stepper(t,e,i){let s=(a)=>({down:(d)=>{d.currentTarget.setPointerCapture(d.pointerId),this._hold.start(()=>i(a))},click:(d)=>d.detail===0&&i(a)}),n=()=>this._hold.stop(),r=s(-1),o=s(1);return c`<div class="stepper">
      <button class="icon-btn" aria-label=${`Lower ${t}`} @pointerdown=${r.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${r.click}>${de}</button>
      <span class="value num" aria-label=${t}>${e}</span>
      <button class="icon-btn" aria-label=${`Raise ${t}`} @pointerdown=${o.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${o.click}>${pe}</button>
    </div>`}_settings(){let t=this.unit,e=Math.round(gt(this._preAlarm,t)*10)/10,i=this._food?this._doneness&&this._food.doneness.length>1?`${this._food.name} · ${this._doneness.name}`:this._food.name:`Probe ${this.probe}`;return c`<div class="settings">
        <div class="col">
          <section class="row target">
            <h3>Target</h3>
            ${this._stepper("target",`${f(this._target,t)}°`,(s)=>{this._target=this._nudge(this._target,s)})}
          </section>
          <section class="row">
            <h3>Pre-alarm</h3>
            <div class="chips">
              ${Je[t].map((s)=>c`<button
                  class="chip ${Math.abs(e-s)<0.05?"on":""}"
                  @click=${()=>this._preAlarm=bt(s,t)}
                >
                  ${s===0?"Off":`${s}°`}
                </button>`)}
            </div>
          </section>
          <section class="row">
            <h3>Rest</h3>
            ${this._stepper("rest minutes",`${this._rest} min`,(s)=>{this._rest=Math.min(Math.max(this._rest+s,0),240)})}
          </section>
        </div>
        <div class="col">
          <section class="row">
            <h3>Grill range</h3>
            <div class="chips">
              <button class="chip ${this._rangeOn?"":"on"}" @click=${()=>this._rangeOn=!1}>Off</button>
              <button class="chip ${this._rangeOn?"on":""}" @click=${()=>this._rangeOn=!0}>On</button>
            </div>
          </section>
          ${this._rangeOn?c`<section class="row">
                  <h3>Low</h3>
                  ${this._stepper("grill low",`${f(this._rangeMin,t)}°`,(s)=>{this._rangeMin=Math.min(this._nudge(this._rangeMin,s),this._nudge(this._rangeMax,-1))})}
                </section>
                <section class="row">
                  <h3>High</h3>
                  ${this._stepper("grill high",`${f(this._rangeMax,t)}°`,(s)=>{this._rangeMax=Math.max(this._nudge(this._rangeMax,s),this._nudge(this._rangeMin,1))})}
                </section>`:l}
          <section class="row">
            <h3>Label</h3>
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
        ${this._error?c`<div class="error" role="alert">${this._error}</div>`:l}
        <button class="btn solid go" ?disabled=${this._busy} @click=${this._submit}>
          ${this._busy?"Saving…":this.current?"Save":`Start cook · ${q(z(this._target,t),t)}°`}
        </button>
      </div>`}static styles=[L,v`
      :host {
        display: block;
        container-type: inline-size;
      }
      .sheet {
        padding: 16px;
        border-radius: var(--ic-radius);
        background: var(--ic-surface);
        border: 1px solid var(--ic-line);
        border-top: 4px solid var(--c);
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
        font-size: 24px;
        font-weight: 700;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      h3 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--ic-muted);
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
        border-radius: 14px;
        border: 1px solid var(--ic-line);
        background: var(--ic-raised);
        font-size: 18px;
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
        font-size: 17px;
        line-height: 1.2;
      }
      .food .cat {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--ic-faint);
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
        font-size: 30px;
        font-weight: 750;
        color: var(--c);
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
        border-bottom: 1px solid var(--ic-line);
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
        font-size: 28px;
        font-weight: 700;
      }
      .target .stepper .value {
        font-size: 40px;
        min-width: 140px;
        color: var(--c);
      }
      .stepper .icon-btn {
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
        padding: 0 14px;
        border-radius: 28px;
        border: 1px solid var(--ic-line);
        background: var(--ic-raised);
        font-size: 18px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.on {
        background: var(--c);
        color: #0b0c0f;
        border-color: transparent;
      }
      input {
        flex: 1;
        min-width: 180px;
        min-height: 56px;
        padding: 0 16px;
        border-radius: 14px;
        border: 1px solid var(--ic-line);
        background: var(--ic-bg);
        color: var(--ic-fg);
        font: inherit;
        font-size: 18px;
      }
      input::placeholder {
        color: var(--ic-faint);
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
        border-radius: 0 0 var(--ic-radius) var(--ic-radius);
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
      .go {
        width: 100%;
        min-height: 64px;
        font-size: 20px;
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
    `]}customElements.define("inkbird-cook-setup",we);var Qe=1800,kt=()=>Date.now()/1000;class ke extends w{constructor(){super(...arguments);this._config={type:"custom:inkbird-cook-card"};this._presetsLoaded=!1;this._snapshot=null;this._foods=[];this._unit="°C";this._history=new Map;this._loading=new Set;this._startedAt=new Map;this._detail=null;this._sheet=null;this._now=kt();this._period=0;this._notice="";this._error="";this._beeper=new ft;this._soundReady=!1;this._acked=new Set;this._unlockSound=()=>{if(this._config.alarm_sound===!1||this._soundReady)return;this._beeper.unlock().then(()=>{this._soundReady=this._beeper.ready,this._updateSound()})};this._dismiss=(t)=>{this._ack([t]),this._call({type:"inkbird_cook/dismiss_alert",alert_id:t.id})};this._restFromAlert=async(t)=>{if(this._ack([t]),await this._call({type:"inkbird_cook/start_rest",probe:t.probe}))await this._call({type:"inkbird_cook/dismiss_alert",alert_id:t.id})};this._dismissAll=()=>{this._ack(this._snapshot?.alerts??[]),this._call({type:"inkbird_cook/dismiss_alert"})};this._save=async(t)=>{if(!this._hass)throw Error("Home Assistant is offline.");try{await this._hass.callWS({...t})}catch(e){let i=et(e);if(i.code!=="station_alarm")throw i.message;this._showNotice(i.message)}this._sheet=null}}static version="0.1.5";static properties={_snapshot:{state:!0},_foods:{state:!0},_unit:{state:!0},_history:{state:!0},_detail:{state:!0},_sheet:{state:!0},_now:{state:!0},_notice:{state:!0},_error:{state:!0},_soundReady:{state:!0}};set hass(t){if(this._hass=t,this._unit=Yt(t.config?.unit_system?.temperature),this._subscribe(),!this._presetsLoaded)this._presetsLoaded=!0,t.callWS({type:"inkbird_cook/presets"}).then((e)=>this._foods=e.foods).catch(()=>this._presetsLoaded=!1)}get hass(){return this._hass}setConfig(t){this._config=t,this._updateSound()}getCardSize(){return 8}getGridOptions(){return{columns:"full",min_columns:12}}static getStubConfig(){return{type:"custom:inkbird-cook-card"}}connectedCallback(){super.connectedCallback(),this.addEventListener("pointerdown",this._unlockSound),this._subscribe(),this._syncTimer()}disconnectedCallback(){super.disconnectedCallback(),this.removeEventListener("pointerdown",this._unlockSound),this._unsubscribe?.then((t)=>t()).catch(()=>{return}),this._unsubscribe=void 0,clearInterval(this._timer),this._timer=void 0,this._period=0,this._beeper.playing=!1}_subscribe(){if(!this._hass||!this.isConnected||this._unsubscribe)return;this._unsubscribe=this._hass.connection.subscribeMessage((t)=>this._onSnapshot(t),{type:"inkbird_cook/subscribe"}),this._unsubscribe.catch((t)=>{this._unsubscribe=void 0;let e=et(t);this._error=e.code==="not_found"||e.code==="unknown_command"?"Inkbird Cook is not set up. Add it in Settings → Devices & services.":e.message})}_onSnapshot(t){this._snapshot=t,this._error="",this._now=kt();let e=!1;for(let i of t.probes){let s=this._startedAt.get(i.probe);this._startedAt.set(i.probe,i.started_at);let n=this._history.get(i.probe);if(s!==void 0&&s!==i.started_at)this._history.delete(i.probe),e=!0;else if(n&&i.sample&&i.sample[0]>(n.at(-1)?.[0]??-1/0)){if(n.push(i.sample),i.phase==="idle"){let r=i.sample[0]-Qe;while(n.length&&n[0][0]<r)n.shift()}e=!0}if((mt(i)||i.probe===this._detail)&&!this._history.has(i.probe))this._loadHistory(i.probe)}if(e)this._history=new Map(this._history);for(let i of this._acked)if(!t.alerts.some((s)=>s.id===i))this._acked.delete(i);this._updateSound(),this._syncTimer()}async _loadHistory(t){if(!this._hass||this._loading.has(t))return;this._loading.add(t);try{let{samples:e}=await this._hass.callWS({type:"inkbird_cook/history",probe:t}),i=this._snapshot?.probes.find((s)=>s.probe===t)?.sample;if(i&&i[0]>(e.at(-1)?.[0]??-1/0))e.push(i);this._history=new Map(this._history).set(t,e)}catch{}finally{this._loading.delete(t)}}_syncTimer(){let t=this._snapshot?.probes??[],e=!this.isConnected?0:t.some((i)=>i.phase==="resting")?1000:t.some(mt)?15000:0;if(e===this._period)return;clearInterval(this._timer),this._timer=e?setInterval(()=>this._now=kt(),e):void 0,this._period=e}_updateSound(){let t=this._snapshot?.alerts??[];this._beeper.playing=this._config.alarm_sound!==!1&&this._soundReady&&this.isConnected&&t.some((e)=>!this._acked.has(e.id))}_showNotice(t){this._notice=t,clearTimeout(this._noticeTimer),this._noticeTimer=setTimeout(()=>this._notice="",6000)}async _call(t){if(!this._hass)return!1;try{return await this._hass.callWS(t),!0}catch(e){let i=et(e);return this._showNotice(i.message),i.code==="station_alarm"}}_ack(t){for(let e of t)this._acked.add(e.id);this._updateSound()}_openDetail(t){this._detail=t,this._loadHistory(t),this._toTop()}_openSheet(t,e){this._sheet={probe:t,edit:e},this._toTop()}_toTop(){if(this.getBoundingClientRect().top<0)this.scrollIntoView({block:"start"})}render(){let t=this._snapshot;return c`<div class="card">
      ${this._header(t)}
      ${t?Xt(t.alerts,{dismiss:this._dismiss,startRest:this._restFromAlert,dismissAll:this._dismissAll}):l}
      ${this._notice?c`<div class="notice" role="status">${this._notice}</div>`:l}
      ${this._error?c`<div class="msg">${this._error}</div>`:!t?c`<div class="msg">Loading…</div>`:this._body(t)}
    </div>`}_header(t){let e=this._config.alarm_sound!==!1&&!this._soundReady;return c`<header>
      <h1>Cook</h1>
      ${t?c`<span class="link ${t.connected?"on":"off"}"><i></i>${t.connected?"Connected":"Offline"}</span>
            ${t.station_battery!==null?c`<span class="station num">Station ${t.station_battery}%</span>`:l}`:l}
      ${e?c`<span class="hint">Tap to enable alarm sound</span>`:l}
    </header>`}_body(t){let e=(n)=>t.probes.find((r)=>r.probe===n),i=this._sheet?e(this._sheet.probe):void 0;if(this._sheet&&i)return c`<inkbird-cook-setup
        .foods=${this._foods}
        .unit=${this._unit}
        .probe=${i.probe}
        .current=${this._sheet.edit?i.settings:null}
        .save=${this._save}
        @close=${()=>this._sheet=null}
      ></inkbird-cook-setup>`;let s=this._detail===null?void 0:e(this._detail);if(s)return c`<inkbird-cook-detail
        .probe=${s}
        .foods=${this._foods}
        .history=${this._history.get(s.probe)}
        .unit=${this._unit}
        .now=${this._now}
        @back=${()=>this._detail=null}
        @edit=${()=>this._openSheet(s.probe,s.settings!==null)}
        @rest=${()=>void this._call({type:"inkbird_cook/start_rest",probe:s.probe})}
        @stop=${()=>void this._call({type:"inkbird_cook/stop_cook",probe:s.probe})}
      ></inkbird-cook-detail>`;return c`<div class="grid">
      ${t.probes.map((n)=>_e(n,{unit:this._unit,foods:this._foods,history:this._history.get(n.probe),now:this._now,open:(r)=>this._openDetail(r),setCook:(r)=>this._openSheet(r,!1)}))}
    </div>`}static styles=[he,L,ot,v`
      :host {
        container-type: inline-size;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px;
        border-radius: var(--ha-card-border-radius, 12px);
        background: var(--ic-bg);
      }
      header {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 16px;
        padding: 2px 6px;
        min-height: 40px;
      }
      h1 {
        margin: 0 auto 0 0;
        font-size: 26px;
        font-weight: 750;
      }
      .link {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 15px;
        font-weight: 600;
      }
      .link i {
        width: 10px;
        height: 10px;
        border-radius: 50%;
      }
      .link.on i {
        background: var(--ic-green);
      }
      .link.off {
        color: var(--ic-red);
      }
      .link.off i {
        background: var(--ic-red);
      }
      .station {
        font-size: 15px;
        color: var(--ic-muted);
      }
      .hint {
        order: 5;
        flex-basis: 100%;
        font-size: 14px;
        color: var(--ic-amber);
      }
      .grid {
        display: grid;
        gap: 12px;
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
      @container (min-width: 760px) {
        .hint {
          order: 0;
          flex-basis: auto;
        }
      }
      @container (min-width: 880px) {
        .grid {
          grid-template-columns: repeat(4, minmax(0, 420px));
        }
      }
      @container (min-width: 1400px) {
        .grid {
          --gauge-max: 270px;
        }
      }
      .msg {
        padding: 48px 16px;
        text-align: center;
        color: var(--ic-muted);
        font-size: 18px;
      }
      .notice {
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(255, 176, 32, 0.14);
        color: var(--ic-amber);
        font-weight: 600;
      }
      .alerts {
        position: sticky;
        top: var(--header-height, 0px);
        z-index: 2;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .alert {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px 14px;
        padding: 12px 14px 12px 16px;
        border-radius: 16px;
        color: #fff;
        animation: flash 1.4s ease-in-out infinite alternate;
      }
      .alert.red {
        --tone: #d92d2d;
        --tone-2: #a51d1d;
      }
      .alert.amber {
        --tone: #d98a00;
        --tone-2: #a86a00;
      }
      .alert.green {
        --tone: #1f9d55;
        --tone-2: #157a40;
      }
      @keyframes flash {
        from {
          background: var(--tone);
        }
        to {
          background: var(--tone-2);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .alert {
          animation: none;
          background: var(--tone);
        }
      }
      .alert .badge {
        box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.9);
      }
      .alert-msg {
        flex: 1 1 200px;
        font-size: 20px;
        font-weight: 700;
      }
      .alert-actions {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
      .alert .btn {
        background: rgba(0, 0, 0, 0.25);
        border-color: rgba(255, 255, 255, 0.35);
        color: #fff;
      }
      .alert .btn.solid {
        background: #fff;
        color: #111;
      }
      .alert-all {
        display: flex;
        justify-content: flex-end;
      }
      .alert-all .btn {
        background: var(--ic-raised);
      }
      /* Short landscape screens: the wall tablet shows the card in about 672 px. */
      @media (max-height: 760px) {
        .card {
          gap: 8px;
          padding: 8px;
        }
        header {
          min-height: 36px;
        }
        h1 {
          font-size: 22px;
        }
        .alert {
          padding: 8px 10px 8px 14px;
        }
        .alert-msg {
          font-size: 18px;
        }
      }
    `]}customElements.define("inkbird-cook-card",ke);var At=window;At.customCards=At.customCards??[];At.customCards.push({type:"inkbird-cook-card",name:"Inkbird Cook",description:"Probe temperatures, cook setup and alarms for the Inkbird meat thermometer."});
