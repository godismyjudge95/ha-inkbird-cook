var X=globalThis,Y=X.ShadowRoot&&(X.ShadyCSS===void 0||X.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ct=Symbol(),Mt=new WeakMap;class tt{constructor(t,e,i){if(this._$cssResult$=!0,i!==ct)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(Y&&t===void 0){let i=e!==void 0&&e.length===1;i&&(t=Mt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),i&&Mt.set(e,t))}return t}toString(){return this.cssText}}var Pt=(t)=>new tt(typeof t=="string"?t:t+"",void 0,ct),x=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((s,n,r)=>s+((o)=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(n)+t[r+1],t[0]);return new tt(i,t,ct)},Rt=(t,e)=>{if(Y)t.adoptedStyleSheets=e.map((i)=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let s=document.createElement("style"),n=X.litNonce;n!==void 0&&s.setAttribute("nonce",n),s.textContent=i.cssText,t.appendChild(s)}},dt=Y?(t)=>t:(t)=>t instanceof CSSStyleSheet?((e)=>{let i="";for(let s of e.cssRules)i+=s.cssText;return Pt(i)})(t):t;var{is:Re,defineProperty:Ue,getOwnPropertyDescriptor:ze,getOwnPropertyNames:Oe,getOwnPropertySymbols:He,getPrototypeOf:Ne}=Object,et=globalThis,Ut=et.trustedTypes,Ve=Ut?Ut.emptyScript:"",Le=et.reactiveElementPolyfillSupport,F=(t,e)=>t,ht={toAttribute(t,e){switch(e){case Boolean:t=t?Ve:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch(s){i=null}}return i}},Ot=(t,e)=>!Re(t,e),zt={attribute:!0,type:String,converter:ht,reflect:!1,useDefault:!1,hasChanged:Ot};Symbol.metadata??=Symbol("metadata"),et.litPropertyMetadata??=new WeakMap;class S extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=zt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(t,i,e);s!==void 0&&Ue(this.prototype,t,s)}}static getPropertyDescriptor(t,e,i){let{get:s,set:n}=ze(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:s,set(r){let o=s?.call(this);n?.call(this,r),this.requestUpdate(t,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??zt}static _$Ei(){if(this.hasOwnProperty(F("elementProperties")))return;let t=Ne(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(F("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(F("properties"))){let e=this.properties,i=[...Oe(e),...He(e)];for(let s of i)this.createProperty(s,e[s])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[i,s]of e)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[e,i]of this.elementProperties){let s=this._$Eu(e,i);s!==void 0&&this._$Eh.set(s,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let i=new Set(t.flat(1/0).reverse());for(let s of i)e.unshift(dt(s))}else t!==void 0&&e.push(dt(t));return e}static _$Eu(t,e){let i=e.attribute;return i===!1?void 0:typeof i=="string"?i:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise((t)=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach((t)=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let i of e.keys())this.hasOwnProperty(i)&&(t.set(i,this[i]),delete this[i]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Rt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach((t)=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach((t)=>t.hostDisconnected?.())}attributeChangedCallback(t,e,i){this._$AK(t,i)}_$ET(t,e){let i=this.constructor.elementProperties.get(t),s=this.constructor._$Eu(t,i);if(s!==void 0&&i.reflect===!0){let n=(i.converter?.toAttribute!==void 0?i.converter:ht).toAttribute(e,i.type);this._$Em=t,n==null?this.removeAttribute(s):this.setAttribute(s,n),this._$Em=null}}_$AK(t,e){let i=this.constructor,s=i._$Eh.get(t);if(s!==void 0&&this._$Em!==s){let n=i.getPropertyOptions(s),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:ht;this._$Em=s;let o=r.fromAttribute(e,n.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(t,e,i,s=!1,n){if(t!==void 0){let r=this.constructor;if(s===!1&&(n=this[t]),i??=r.getPropertyOptions(t),!((i.hasChanged??Ot)(n,e)||i.useDefault&&i.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,i))))return;this.C(t,e,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:i,reflect:s,wrapped:n},r){i&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),n!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||i||(e=void 0),this._$AL.set(t,e)),s===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,n]of this._$Ep)this[s]=n;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,n]of i){let{wrapped:r}=n,o=this[s];r!==!0||this._$AL.has(s)||o===void 0||this.C(s,void 0,n,o)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach((i)=>i.hostUpdate?.()),this.update(e)):this._$EM()}catch(i){throw t=!1,this._$EM(),i}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach((e)=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach((e)=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}}S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[F("elementProperties")]=new Map,S[F("finalized")]=new Map,Le?.({ReactiveElement:S}),(et.reactiveElementVersions??=[]).push("2.1.2");var pt=globalThis,Ht=(t)=>t,it=pt.trustedTypes,Nt=it?it.createPolicy("lit-html",{createHTML:(t)=>t}):void 0;var C=`lit$${Math.random().toFixed(9).slice(2)}$`,jt="?"+C,De=`<${jt}>`,P=document,j=()=>P.createComment(""),B=(t)=>t===null||typeof t!="object"&&typeof t!="function",ut=Array.isArray,Fe=(t)=>ut(t)||typeof t?.[Symbol.iterator]=="function";var I=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Vt=/-->/g,Lt=/>/g,E=RegExp(`>|[ 	
\f\r](?:([^\\s"'>=/]+)([ 	
\f\r]*=[ 	
\f\r]*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Dt=/'/g,Ft=/"/g,Bt=/^(?:script|style|textarea|title)$/i,mt=(t)=>(e,...i)=>({_$litType$:t,strings:e,values:i}),c=mt(1),v=mt(2),ai=mt(3),R=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),It=new WeakMap,M=P.createTreeWalker(P,129);function qt(t,e){if(!ut(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return Nt!==void 0?Nt.createHTML(e):e}var Ie=(t,e)=>{let i=t.length-1,s=[],n,r=e===2?"<svg>":e===3?"<math>":"",o=I;for(let a=0;a<i;a++){let d=t[a],g,h,u=-1,b=0;for(;b<d.length&&(o.lastIndex=b,h=o.exec(d),h!==null);)b=o.lastIndex,o===I?h[1]==="!--"?o=Vt:h[1]!==void 0?o=Lt:h[2]!==void 0?(Bt.test(h[2])&&(n=RegExp("</"+h[2],"g")),o=E):h[3]!==void 0&&(o=E):o===E?h[0]===">"?(o=n??I,u=-1):h[1]===void 0?u=-2:(u=o.lastIndex-h[2].length,g=h[1],o=h[3]===void 0?E:h[3]==='"'?Ft:Dt):o===Ft||o===Dt?o=E:o===Vt||o===Lt?o=I:(o=E,n=void 0);let _=o===E&&t[a+1].startsWith("/>")?" ":"";r+=o===I?d+De:u>=0?(s.push(g),d.slice(0,u)+"$lit$"+d.slice(u)+C+_):d+C+(u===-2?a:_)}return[qt(t,r+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]};class q{constructor({strings:t,_$litType$:e},i){let s;this.parts=[];let n=0,r=0,o=t.length-1,a=this.parts,[d,g]=Ie(t,e);if(this.el=q.createElement(d,i),M.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(s=M.nextNode())!==null&&a.length<o;){if(s.nodeType===1){if(s.hasAttributes())for(let h of s.getAttributeNames())if(h.endsWith("$lit$")){let u=g[r++],b=s.getAttribute(h).split(C),_=/([.?@])?(.*)/.exec(u);a.push({type:1,index:n,name:_[2],strings:b,ctor:_[1]==="."?Wt:_[1]==="?"?Kt:_[1]==="@"?Jt:W}),s.removeAttribute(h)}else h.startsWith(C)&&(a.push({type:6,index:n}),s.removeAttribute(h));if(Bt.test(s.tagName)){let h=s.textContent.split(C),u=h.length-1;if(u>0){s.textContent=it?it.emptyScript:"";for(let b=0;b<u;b++)s.append(h[b],j()),M.nextNode(),a.push({type:2,index:++n});s.append(h[u],j())}}}else if(s.nodeType===8)if(s.data===jt)a.push({type:2,index:n});else{let h=-1;for(;(h=s.data.indexOf(C,h+1))!==-1;)a.push({type:7,index:n}),h+=C.length-1}n++}}static createElement(t,e){let i=P.createElement("template");return i.innerHTML=t,i}}function U(t,e,i=t,s){if(e===R)return e;let n=s!==void 0?i._$Co?.[s]:i._$Cl,r=B(e)?void 0:e._$litDirective$;return n?.constructor!==r&&(n?._$AO?.(!1),r===void 0?n=void 0:(n=new r(t),n._$AT(t,i,s)),s!==void 0?(i._$Co??=[])[s]=n:i._$Cl=n),n!==void 0&&(e=U(t,n._$AS(t,e.values),n,s)),e}class Gt{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:i}=this._$AD,s=(t?.creationScope??P).importNode(e,!0);M.currentNode=s;let n=M.nextNode(),r=0,o=0,a=i[0];for(;a!==void 0;){if(r===a.index){let d;a.type===2?d=new G(n,n.nextSibling,this,t):a.type===1?d=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(d=new Zt(n,this,t)),this._$AV.push(d),a=i[++o]}r!==a?.index&&(n=M.nextNode(),r++)}return M.currentNode=P,s}p(t){let e=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(t,i,e),e+=i.strings.length-2):i._$AI(t[e])),e++}}class G{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,i,s){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=U(this,t,e),B(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==R&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Fe(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&B(this._$AH)?this._$AA.nextSibling.data=t:this.T(P.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:i}=t,s=typeof i=="number"?this._$AC(t):(i.el===void 0&&(i.el=q.createElement(qt(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(e);else{let n=new Gt(s,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(t){let e=It.get(t.strings);return e===void 0&&It.set(t.strings,e=new q(t)),e}k(t){ut(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,i,s=0;for(let n of t)s===e.length?e.push(i=new G(this.O(j()),this.O(j()),this,this.options)):i=e[s],i._$AI(n),s++;s<e.length&&(this._$AR(i&&i._$AB.nextSibling,s),e.length=s)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let i=Ht(t).nextSibling;Ht(t).remove(),t=i}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}}class W{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,i,s,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=s,this.options=n,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=l}_$AI(t,e=this,i,s){let n=this.strings,r=!1;if(n===void 0)t=U(this,t,e,0),r=!B(t)||t!==this._$AH&&t!==R,r&&(this._$AH=t);else{let o=t,a,d;for(t=n[0],a=0;a<n.length-1;a++)d=U(this,o[i+a],e,a),d===R&&(d=this._$AH[a]),r||=!B(d)||d!==this._$AH[a],d===l?t=l:t!==l&&(t+=(d??"")+n[a+1]),this._$AH[a]=d}r&&!s&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}}class Wt extends W{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}}class Kt extends W{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}}class Jt extends W{constructor(t,e,i,s,n){super(t,e,i,s,n),this.type=5}_$AI(t,e=this){if((t=U(this,t,e,0)??l)===R)return;let i=this._$AH,s=t===l&&i!==l||t.capture!==i.capture||t.once!==i.once||t.passive!==i.passive,n=t!==l&&(i===l||s);s&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}}class Zt{constructor(t,e,i){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(t){U(this,t)}}var je=pt.litHtmlPolyfillSupport;je?.(q,G),(pt.litHtmlVersions??=[]).push("3.3.3");var Qt=(t,e,i)=>{let s=i?.renderBefore??e,n=s._$litPart$;if(n===void 0){let r=i?.renderBefore??null;s._$litPart$=n=new G(e.insertBefore(j(),r),r,void 0,i??{})}return n._$AI(t),n};var gt=globalThis;class y extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Qt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return R}}y._$litElement$=!0,y.finalized=!0,gt.litElementHydrateSupport?.({LitElement:y});var Be=gt.litElementPolyfillSupport;Be?.({LitElement:y});(gt.litElementVersions??=[]).push("4.2.2");var Xt=["#ff6a3d","#3f9cff","#34d27b","#b27dff"];function k(t){return Xt[(t-1)%Xt.length]}function st(t,e){let i=t.settings;if(i?.label)return i.label;let s=i?.food?e.find((n)=>n.id===i.food):void 0;if(s){let n=s.doneness.find((r)=>r.id===i.doneness);return n&&s.doneness.length>1?`${s.name} · ${n.name}`:s.name}if(i)return"Custom cook";if(t.charging)return"In dock";if(!t.connected)return"No probe";return"No cook"}function K(t,e){let i=Math.min(Math.max(Math.round(t/10)*10,0),100);if(e)return i===0?"mdi:battery-charging-outline":`mdi:battery-charging-${i}`;if(i===0)return"mdi:battery-outline";return i===100?"mdi:battery":`mdi:battery-${i}`}var Yt=4;function te(t,e){let i=t.started_at??-1/0,s=e?.find((n)=>n[0]>=i&&n[1]!==null);if(s)return s[1];return Math.min(t.food_c??Yt,Yt)}function ft(t){return t.phase!=="idle"}function z(t){return t.connected&&!t.charging}function nt(t){if(t&&typeof t==="object"){let e=t;return{code:typeof e.code==="string"?e.code:"",message:typeof e.message==="string"&&e.message?e.message:"The request failed."}}return{code:"",message:t===3?"Home Assistant is offline.":"The request failed."}}function qe(t){if(t==="pre_alarm")return"amber";if(t==="rest_done")return"green";return"red"}var ee={target:{title:"Target reached",icon:"mdi:thermometer-check"},pre_alarm:{title:"Almost at target",icon:"mdi:thermometer-chevron-up"},ambient_high:{title:"Grill too hot",icon:"mdi:fire-alert"},ambient_low:{title:"Grill too cold",icon:"mdi:snowflake-thermometer"},probe_lost:{title:"Probe signal lost",icon:"mdi:access-point-off"},rest_done:{title:"Rest done",icon:"mdi:timer-check-outline"}};function ie(t,e){if(!t.length)return l;return c`<section class="alerts" role="alert">
    ${t.map((i)=>{let s=e.busy(i);return c`<div class="alert ${qe(i.kind)}">
        <span class="alert-icon"><ha-icon icon=${ee[i.kind].icon}></ha-icon></span>
        <div class="alert-text">
          <div class="alert-title">
            <span class="badge" style="--c:${k(i.probe)}">${i.probe}</span>${ee[i.kind].title}
          </div>
          <div class="alert-msg">${i.message}</div>
        </div>
        <span class="alert-actions">
          ${i.kind==="target"?c`<button class="pill primary" ?disabled=${s} @click=${()=>e.startRest(i)}>
                <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
              </button>`:l}
          <button class="pill" ?disabled=${s} @click=${()=>e.dismiss(i)}>Dismiss</button>
        </span>
      </div>`})}
    ${t.length>1?c`<div class="alert-all">
          <button class="pill" ?disabled=${e.busy(null)} @click=${e.dismissAll}>Dismiss all</button>
        </div>`:l}
  </section>`}var se=x`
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
`;class bt{constructor(){}get ready(){return this.ctx?.state==="running"}unlock(){if(!this.ctx){let t=window.AudioContext??window.webkitAudioContext;if(!t)return Promise.resolve();this.ctx=new t}return this.ctx.state==="running"?Promise.resolve():this.ctx.resume().catch(()=>{return})}set playing(t){if(t&&!this.timer)this.pattern(),this.timer=setInterval(()=>this.pattern(),1800);else if(!t&&this.timer)clearInterval(this.timer),this.timer=void 0}pattern(){let t=this.ctx;if(!t||t.state!=="running")return;let e=t.currentTime;for(let i of[0,0.22,0.44]){let s=t.createOscillator(),n=t.createGain();s.type="square",s.frequency.value=2200,n.gain.setValueAtTime(0,e+i),n.gain.linearRampToValueAtTime(0.18,e+i+0.01),n.gain.setValueAtTime(0.18,e+i+0.13),n.gain.linearRampToValueAtTime(0,e+i+0.15),s.connect(n).connect(t.destination),s.start(e+i),s.stop(e+i+0.16)}}}function O(t,e){let i=window.customElements;i.define(t,e),i.whenDefined("home-assistant").then(()=>{let s=window.customElements;if(s!==i&&!s.get(t))s.define(t,e)})}function ne(t){return t==="°F"?"°F":"°C"}function H(t,e){return e==="°F"?t*1.8+32:t}function J(t,e){return e==="°F"?(t-32)/1.8:t}function _t(t,e){return e==="°F"?t*1.8:t}function xt(t,e){return e==="°F"?t/1.8:t}function vt(t){return t==="°F"?1:0.5}function re(t,e){let i=vt(e);return Math.round(t/i)*i}function m(t,e){if(t===null||t===void 0)return"—";return Z(H(t,e),e)}function Z(t,e){let i=e==="°F"?Math.round(t).toString():(Math.round(t*10)/10).toFixed(1);return i==="-0"?"0":i.replace("-","−")}function oe(t,e){let i=Math.round(_t(t,e)*10)/10;return`${Number.isInteger(i)?i:i.toFixed(1)}°`}function $t(t){let e=Math.round(t/60);if(e<1)return"<1 min";if(e<60)return`${e} min`;let i=Math.floor(e/60),s=e%60;return s===0?`${i} h`:`${i} h ${s} min`}function ae(t,e){if(t===null)return"Estimating…";if(t-e<30)return"Done soon";return`Done in ${$t(t-e)}`}function rt(t){let e=Math.max(0,Math.ceil(t)),i=Math.floor(e/3600),s=Math.floor(e%3600/60),r=(e%60).toString().padStart(2,"0");return i>0?`${i}:${s.toString().padStart(2,"0")}:${r}`:`${s}:${r}`}var Ge=new Intl.DateTimeFormat([],{hour:"numeric",minute:"2-digit"});function N(t){return Ge.format(t*1000)}function le(t,e,i,s=120){let n=[],r=[],o=-1/0;for(let a of t){let d=a[e];if(d===null||a[0]-o>s){if(r.length)n.push(r);r=[]}if(d!==null)r.push([a[0],i(d)]);o=a[0]}if(r.length)n.push(r);return n}function We(t,e,i,s){if(t.length<=s*2||i<=e)return t;let n=[],r=-1,o=null,a=null,d=()=>{if(!o||!a)return;if(o===a)n.push(o);else if(o[0]<a[0])n.push(o,a);else n.push(a,o)};for(let g of t){let h=Math.min(Math.floor((g[0]-e)/(i-e)*s),s-1);if(h!==r)d(),r=h,o=a=g;else{if(g[1]<o[1])o=g;if(g[1]>a[1])a=g}}return d(),n}function ce(t,e,i,s){let n=e===t?0:(s-i)/(e-t);return(r)=>i+(r-t)*n}function Ke(t,e){let i=Math.max(t,0.000000001)/Math.max(e,1),s=10**Math.floor(Math.log10(i)),n=i/s;return(n<=1?1:n<=2?2:n<=5?5:10)*s}function Je(t,e,i){let s=[];for(let n=Math.ceil(t/i-0.000000001)*i;n<=e+0.000000001;n+=i)s.push(Math.round(n*1e6)/1e6);return s}var de=[60,120,300,600,900,1800,3600,7200,10800,21600,43200];function Ze(t,e,i,s){let n=de.find((o)=>(e-t)/o<=i)??de.at(-1),r=[];for(let o=Math.ceil((t+s)/n)*n-s;o<=e;o+=n)r.push(o);return r}function he(t,e,i){return t.map((s)=>s.map((n,r)=>`${r?"L":"M"}${e(n[0]).toFixed(1)} ${i(n[1]).toFixed(1)}`).join("")).join("")}var f={left:44,right:12,top:12,bottom:28};function pe(t){let e=(p)=>H(p,t.unit),i=Math.max(t.width,120),s=t.height,n=i-f.left-f.right,r=le(t.samples,1,e),o=le(t.samples,2,e),a=t.target===null?null:e(t.target),d=t.rangeMin===null?null:e(t.rangeMin),g=t.rangeMax===null?null:e(t.rangeMax),h=t.samples.length?t.samples[0][0]:Date.now()/1000-1800,u=Math.max(t.samples.length?t.samples.at(-1)[0]:h,h+600),b=[...r.flat(),...o.flat()].map((p)=>p[1]);for(let p of[a,d,g])if(p!==null)b.push(p);let _=b.length?Math.min(...b):e(0),T=b.length?Math.max(...b):e(100);if(T-_<10)T=_+10;let Ce=Math.max(2,Math.floor((s-f.top-f.bottom)/40)),L=Ke(T-_,Ce);_=Math.floor(_/L)*L,T=Math.ceil(T/L)*L;let D=ce(h,u,f.left,i-f.right),w=ce(_,T,s-f.bottom,f.top),Te=Math.max(Math.round(n),10),Et=(p)=>p.map((Pe)=>We(Pe,h,u,Te)),Ee=-new Date().getTimezoneOffset()*60,Me=Ze(h,u,Math.max(2,Math.floor(n/90)),Ee).filter((p)=>D(p)>=f.left+24&&D(p)<=i-f.right-30);return v`<svg class="chart" viewBox="0 0 ${i} ${s}" width=${i} height=${s} role="img" aria-label="Temperature graph">
    ${d!==null&&g!==null?v`<rect x=${f.left} width=${n} y=${w(g)} height=${Math.max(w(d)-w(g),0)} fill="var(--ic-amber)" opacity="0.1"></rect>`:l}
    ${Je(_,T,L).map((p)=>v`<line x1=${f.left} x2=${i-f.right} y1=${w(p)} y2=${w(p)} stroke="var(--ic-grid)"></line>
        <text x=${f.left-8} y=${w(p)+4} text-anchor="end" class="axis">${Z(p,t.unit)}°</text>`)}
    ${Me.map((p)=>v`<text x=${D(p)} y=${s-8} text-anchor="middle" class="axis">${N(p)}</text>`)}
    ${a!==null?v`<line x1=${f.left} x2=${i-f.right} y1=${w(a)} y2=${w(a)} stroke="var(--ic-text)" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.7"></line>`:l}
    <path d=${he(Et(o),D,w)} fill="none" stroke=${t.color} stroke-width="1.5" opacity="0.45" stroke-linejoin="round"></path>
    <path d=${he(Et(r),D,w)} fill="none" stroke=${t.color} stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></path>
  </svg>`}var ue=x`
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
`,V=x`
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
`;var ot=135,be=270;function at(t,e,i,s){let n=s*Math.PI/180;return{x:t+i*Math.cos(n),y:e+i*Math.sin(n)}}function me(t,e,i,s,n){let r=Math.min(Math.max(n-s,0),359.99),o=at(t,e,i,s),a=at(t,e,i,s+r),d=r>180?1:0;return`M ${o.x.toFixed(2)} ${o.y.toFixed(2)} A ${i} ${i} 0 ${d} 1 ${a.x.toFixed(2)} ${a.y.toFixed(2)}`}function ge(t,e,i){if(t===null)return 0;if(i<=e)return t>=i?1:0;return Math.min(Math.max((t-e)/(i-e),0),1)}function fe(t){return ot+be*t}var A=100,Q=86;function _e(t){let e=t.target===null?0:ge(t.value,t.start,t.target),i=ot+be,s=t.target!==null&&t.preAlarm>0&&t.target-t.preAlarm>t.start?fe(ge(t.target-t.preAlarm,t.start,t.target)):null,n=s===null?null:at(A,A,Q-11,s),r=s===null?null:at(A,A,Q+11,s);return v`<svg class="gauge" viewBox="0 0 200 200" aria-hidden="true">
    ${t.pulse?v`<circle class="pulse" cx=${A} cy=${A} r=${Q} fill="none" stroke=${t.color} stroke-width="10"></circle>`:l}
    <path d=${me(A,A,Q,ot,i)} fill="none" stroke="var(--ic-track)" stroke-width="12" stroke-linecap="round"></path>
    ${e>0?v`<path d=${me(A,A,Q,ot,fe(e))} fill="none" stroke=${t.color} stroke-width="12" stroke-linecap="round"></path>`:l}
    ${n&&r?v`<line x1=${n.x} y1=${n.y} x2=${r.x} y2=${r.y} stroke="var(--ic-text)" stroke-width="3" stroke-linecap="round"></line>`:l}
  </svg>`}function yt(t,e,i){if(t.charging)return{text:"In dock",tone:"muted"};if(!t.connected)return t.phase==="idle"?{text:"No probe",tone:"muted"}:{text:"No probe signal",tone:"red"};switch(t.phase){case"idle":return{text:"Not cooking",tone:"muted"};case"cooking":return{text:ae(t.eta,e),tone:""};case"almost":return{text:"Almost ready",tone:"amber"};case"ready":return{text:"Ready — take it off",tone:"green"};case"resting":{let s=t.rest_ends_at===null?"":` ${rt(t.rest_ends_at-e)}`,n=t.peak_c===null?void 0:`Peak ${m(t.peak_c,i)}°`;return{text:`Resting${s}`,tone:"",note:n}}case"done":return{text:"Rest done",tone:"green"}}}function Qe(t){let e=t.settings;if(!e||t.ambient_c===null)return"";if(e.ambient_max_c!==null&&t.ambient_c>e.ambient_max_c)return"high";if(e.ambient_min_c!==null&&t.ambient_c<e.ambient_min_c)return"low";return""}function wt(t,e){if(t.ambient_c===null||t.charging)return l;let i=t.settings,s=i&&i.ambient_min_c!==null&&i.ambient_max_c!==null?c`<span class="range">${m(i.ambient_min_c,e)}–${m(i.ambient_max_c,e)}°</span>`:l;return c`<div class="ambient ${Qe(t)}" title="Grill">
    <ha-icon icon="mdi:grill"></ha-icon><span class="num">${m(t.ambient_c,e)}°</span>${s}
  </div>`}function kt(t){if(t.battery===null||t.charging)return l;return c`<span class="batt num" title="Probe battery">
    <ha-icon icon=${K(t.battery,t.charging)}></ha-icon>${t.battery}%
  </span>`}function Xe(t,e){let i=t.settings?.target_c??null;if(t.charging)return c`<ha-icon class="g-icon" icon=${K(t.battery??0,!0)}></ha-icon>
      ${t.battery===null?l:c`<span class="g-charge num">${t.battery}%</span>`}
      <span class="g-note">Charging</span>`;if(!t.connected)return c`<ha-icon class="g-icon" icon="mdi:thermometer-off"></ha-icon><span class="g-note">No signal</span>`;if(t.food_c===null)return c`<span class="g-note">No reading</span>`;return c`<span class="g-main num">${m(t.food_c,e)}°</span>
    ${i===null?l:c`<span class="g-sub num">Target ${m(i,e)}°</span>`}`}function At(t,e){let i=t.connected&&!t.charging;return c`<div class="gauge-box">
    ${_e({color:k(t.probe),value:i?t.food_c:null,start:te(t,e.history),target:t.settings?.target_c??null,preAlarm:t.settings?.pre_alarm_c??0,pulse:t.phase==="ready"})}
    <div class="g-centre">${Xe(t,e.unit)}</div>
  </div>`}function xe(t,e){let i=yt(t,e.now,e.unit),s=t.phase!=="idle",n=!s&&z(t),r=()=>e.open(t.probe),o=(a)=>{if(a.target!==a.currentTarget||a.key!=="Enter"&&a.key!==" ")return;a.preventDefault(),r()};return c`<div
    class="tile ${t.phase}"
    style="--c:${k(t.probe)}"
    role="button"
    tabindex="0"
    aria-label=${`Probe ${t.probe} details`}
    @click=${r}
    @keydown=${o}
  >
    <div class="tile-head">
      <span class="badge">${t.probe}</span>
      <span class="title ${t.settings?"":"quiet"}">${st(t,e.foods)}</span>
      ${kt(t)}
    </div>
    <div class="tile-mid"><div class="tile-gauge">${At(t,e)}</div></div>
    <div class="tile-foot">
      ${wt(t,e.unit)}
      ${s?c`<div class="status ${i.tone} num">${i.text}</div>`:l}
      ${s&&i.note?c`<div class="status-note num">${i.note}</div>`:l}
      ${n?c`<button
          class="pill primary set"
          @click=${(a)=>{a.stopPropagation(),e.setCook(t.probe)}}
        >
          <ha-icon icon="mdi:plus"></ha-icon>Set cook
        </button>`:l}
    </div>
  </div>`}var lt=x`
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
`;class ve extends y{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.now=0;this.busy={rest:!1,stop:!1};this._confirmStop=!1;this._chart=l;this._chartKey="";this._size={width:0,height:0};this._observer=new ResizeObserver(([t])=>{let e=Math.floor(t.contentRect.width),i=Math.floor(t.contentRect.height);if(e!==this._size.width||i!==this._size.height)this._size={width:e,height:i}})}static properties={probe:{attribute:!1},foods:{attribute:!1},history:{attribute:!1},unit:{attribute:!1},now:{attribute:!1},busy:{attribute:!1},_confirmStop:{state:!0},_size:{state:!0}};firstUpdated(){this._observer.observe(this.renderRoot.querySelector(".chart-box"))}disconnectedCallback(){super.disconnectedCallback(),this._observer.disconnect()}willUpdate(t){if(t.has("probe")&&(this.probe.phase==="idle"||t.get("probe")?.started_at!==this.probe.started_at))this._confirmStop=!1;let e=this.probe.settings,i=[this._size.width,this._size.height,this.unit,e?.target_c,e?.ambient_min_c,e?.ambient_max_c].join();if(t.has("history")||i!==this._chartKey)this._chartKey=i,this._chart=this._size.width?pe({width:this._size.width,height:this._size.height,samples:this.history??[],unit:this.unit,color:k(this.probe.probe),target:e?.target_c??null,rangeMin:e?.ambient_min_c??null,rangeMax:e?.ambient_max_c??null}):l}_emit(t){this.dispatchEvent(new CustomEvent(t))}render(){let t=this.probe,e=t.settings,i=yt(t,this.now,this.unit);return c`<div class="detail" style="--c:${k(t.probe)}">
      <div class="top">
        <button class="icon-btn" aria-label="Back" @click=${()=>this._emit("back")}>
          <ha-icon icon="mdi:arrow-left"></ha-icon>
        </button>
        <span class="badge">${t.probe}</span>
        <h2>${st(t,this.foods)}</h2>
        ${kt(t)}
      </div>
      <div class="body">
        <div class="left">
          <div class="big-gauge">${At(t,this)}</div>
          ${wt(t,this.unit)}
          ${t.phase!=="idle"?c`<div class="status ${i.tone} num">${i.text}</div>`:l}
        </div>
        <div class="right">
          <div class="section">Temperature</div>
          <div class="chart-box">
            ${this._chart}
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
    </div>`}_stats(t){let e=t.settings,i=this.unit,s=[];if(t.started_at!==null)s.push(["Started",N(t.started_at)]),s.push(["Elapsed",$t(this.now-t.started_at)]);if(t.ready_at!==null)s.push(["Ready at",N(t.ready_at)]);else if(t.eta!==null)s.push(["Done at",N(t.eta)]);else s.push(["Done at","Estimating…"]);if(s.push(["Target",`${m(e.target_c,i)}°`]),s.push(["Pre-alarm",e.pre_alarm_c>0?`${oe(e.pre_alarm_c,i)} before`:"Off"]),s.push(["Grill range",e.ambient_min_c!==null&&e.ambient_max_c!==null?`${m(e.ambient_min_c,i)}–${m(e.ambient_max_c,i)}°`:"Off"]),t.rest_ends_at!==null&&t.phase==="resting")s.push(["Rest left",rt(t.rest_ends_at-this.now)]);else s.push(["Rest",`${e.rest_minutes} min`]);if(t.peak_c!==null)s.push(["Peak",`${m(t.peak_c,i)}°`]);return c`<dl class="stats">
      ${s.map(([n,r])=>c`<div><dt>${n}</dt><dd class="num">${r}</dd></div>`)}
    </dl>`}_actions(t){if(t.phase==="idle")return c`<button class="pill primary" ?disabled=${!z(t)} @click=${()=>this._emit("edit")}>
        <ha-icon icon="mdi:plus"></ha-icon>Set cook
      </button>`;if(this._confirmStop)return c`<span class="confirm">Stop this cook?</span>
        <button class="pill" @click=${()=>this._confirmStop=!1}>Keep cooking</button>
        <button class="pill danger" ?disabled=${this.busy.stop} @click=${()=>this._emit("stop")}>
          <ha-icon icon="mdi:stop"></ha-icon>${this.busy.stop?"Stopping…":"Stop cook"}
        </button>`;let e=t.phase==="cooking"||t.phase==="almost"||t.phase==="ready";return c`
      ${e?c`<button class="pill primary" ?disabled=${this.busy.rest} @click=${()=>this._emit("rest")}>
            <ha-icon icon="mdi:timer-sand"></ha-icon>Start rest
          </button>`:l}
      ${t.phase!=="done"?c`<button class="pill" @click=${()=>this._emit("edit")}>
            <ha-icon icon="mdi:pencil"></ha-icon>Change target
          </button>`:l}
      <button class="pill" @click=${()=>this._confirmStop=!0}>
        <ha-icon icon="mdi:stop"></ha-icon>Stop cook
      </button>
    `}static styles=[V,lt,x`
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
    `]}O("inkbird-cook-detail",ve);function Ye(t){let e=t;while(e){if(e instanceof Element&&e.localName==="hui-root")return e.shadowRoot?.querySelector(".header")??void 0;e=e instanceof ShadowRoot?e.host:e.parentNode}return}function $e(t){let e=Ye(t);if(!e)return()=>{};let i=new ResizeObserver(()=>t.style.setProperty("--ic-header",`${e.offsetHeight}px`));return i.observe(e),()=>{i.disconnect(),t.style.removeProperty("--ic-header")}}var ti={"°F":[0,3,5,10],"°C":[0,2,3,5]},ei={"°F":5,"°C":3},ye=[J(225,"°F"),J(275,"°F")],we=J(160,"°F"),St=5;class ke{constructor(){}start(t){this.stop(),t();let e=400,i=()=>{t(),e=Math.max(50,e*0.8),this.timer=setTimeout(i,e)};this.timer=setTimeout(i,e)}stop(){clearTimeout(this.timer),this.timer=void 0}}class Ae extends y{constructor(){super(...arguments);this.foods=[];this.unit="°C";this.probe=1;this.current=null;this.blocked="";this._step=1;this._food=null;this._doneness=null;this._target=we;this._preAlarm=0;this._rangeOn=!1;this._rangeMin=ye[0];this._rangeMax=ye[1];this._rest=St;this._label="";this._busy=!1;this._error="";this._hold=new ke}static properties={foods:{attribute:!1},unit:{attribute:!1},probe:{attribute:!1},current:{attribute:!1},blocked:{attribute:!1},_step:{state:!0},_food:{state:!0},_doneness:{state:!0},_target:{state:!0},_preAlarm:{state:!0},_rangeOn:{state:!0},_rangeMin:{state:!0},_rangeMax:{state:!0},_rest:{state:!0},_label:{state:!0},_busy:{state:!0},_error:{state:!0}};connectedCallback(){super.connectedCallback();let t=this.current;if(this._preAlarm=xt(ei[this.unit],this.unit),!t)return;if(this._step=3,this._food=this.foods.find((e)=>e.id===t.food)??null,this._doneness=this._food?.doneness.find((e)=>e.id===t.doneness)??null,this._target=t.target_c,this._preAlarm=t.pre_alarm_c,this._rangeOn=t.ambient_min_c!==null&&t.ambient_max_c!==null,t.ambient_min_c!==null)this._rangeMin=t.ambient_min_c;if(t.ambient_max_c!==null)this._rangeMax=t.ambient_max_c;this._rest=t.rest_minutes,this._label=t.label}disconnectedCallback(){super.disconnectedCallback(),this._hold.stop()}_pickFood(t){if(this._food=t,this._doneness=null,this._error="",!t)this._target=we,this._rest=St,this._step=3;else if(t.doneness.length===1)this._pickDoneness(t.doneness[0]);else this._step=2}_pickDoneness(t){this._doneness=t,this._target=t.target_c,this._rest=this._food?.rest_minutes??St,this._step=3}_back(){if(this._error="",this._step===3&&this._food&&this._food.doneness.length>1)this._step=2;else this._step=1}_nudge(t,e){return J(re(H(t,this.unit),this.unit)+e*vt(this.unit),this.unit)}async _submit(){let t={type:"inkbird_cook/start_cook",probe:this.probe,target_c:Math.round(this._target*100)/100,label:this._label.trim(),food:this._food?.id??"",doneness:this._doneness?.id??"",pre_alarm_c:Math.round(this._preAlarm*100)/100,rest_minutes:this._rest};if(this._rangeOn)t.ambient_min_c=Math.round(this._rangeMin*100)/100,t.ambient_max_c=Math.round(this._rangeMax*100)/100;this._busy=!0,this._error="";try{await this.save(t)}catch(e){this._error=String(e)}finally{this._busy=!1}}render(){let t={1:"Choose food",2:this._food?.name??"Doneness",3:this.current?"Change cook":"Settings"},e=this._step>1&&!(this.current&&this._step===3);return c`<div class="sheet" style="--c:${k(this.probe)}">
      <div class="top">
        ${e?c`<button class="icon-btn" aria-label="Back" @click=${this._back}><ha-icon icon="mdi:arrow-left"></ha-icon></button>`:l}
        <span class="badge">${this.probe}</span>
        <h2>${t[this._step]}</h2>
        <button class="icon-btn close" aria-label="Close" @click=${()=>this.dispatchEvent(new CustomEvent("close"))}>
          <ha-icon icon="mdi:close"></ha-icon>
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
          <span>${t.name}</span><span class="temp num">${m(t.target_c,this.unit)}°</span>
        </button>`)}
    </div>`}_stepper(t,e,i){let s=(a)=>({down:(d)=>{d.currentTarget.setPointerCapture(d.pointerId),this._hold.start(()=>i(a))},click:(d)=>d.detail===0&&i(a)}),n=()=>this._hold.stop(),r=s(-1),o=s(1);return c`<div class="stepper">
      <button class="icon-btn" aria-label=${`Lower ${t}`} @pointerdown=${r.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${r.click}><ha-icon icon="mdi:minus"></ha-icon></button>
      <span class="value num" aria-label=${t}>${e}</span>
      <button class="icon-btn" aria-label=${`Raise ${t}`} @pointerdown=${o.down} @pointerup=${n}
        @pointercancel=${n} @lostpointercapture=${n} @click=${o.click}><ha-icon icon="mdi:plus"></ha-icon></button>
    </div>`}_settings(){let t=this.unit,e=Math.round(_t(this._preAlarm,t)*10)/10,i=this._food?this._doneness&&this._food.doneness.length>1?`${this._food.name} · ${this._doneness.name}`:this._food.name:`Probe ${this.probe}`;return c`<div class="settings">
        <div class="col">
          <section class="row target">
            <h3 class="section">Target</h3>
            ${this._stepper("target",`${m(this._target,t)}°`,(s)=>{this._target=this._nudge(this._target,s)})}
          </section>
          <section class="row">
            <h3 class="section">Pre-alarm</h3>
            <div class="chips">
              ${ti[t].map((s)=>c`<button
                  class="chip ${Math.abs(e-s)<0.05?"on":""}"
                  @click=${()=>this._preAlarm=xt(s,t)}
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
            <h3 class="section">Grill range</h3>
            <div class="chips">
              <button class="chip ${this._rangeOn?"":"on"}" @click=${()=>this._rangeOn=!1}>Off</button>
              <button class="chip ${this._rangeOn?"on":""}" @click=${()=>this._rangeOn=!0}>On</button>
            </div>
          </section>
          ${this._rangeOn?c`<section class="row">
                  <h3 class="section">Low</h3>
                  ${this._stepper("grill low",`${m(this._rangeMin,t)}°`,(s)=>{this._rangeMin=Math.min(this._nudge(this._rangeMin,s),this._nudge(this._rangeMax,-1))})}
                </section>
                <section class="row">
                  <h3 class="section">High</h3>
                  ${this._stepper("grill high",`${m(this._rangeMax,t)}°`,(s)=>{this._rangeMax=Math.max(this._nudge(this._rangeMax,s),this._nudge(this._rangeMin,1))})}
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
        ${this._error?c`<div class="error" role="alert">${this._error}</div>`:l}
        ${this.blocked?c`<div class="note" role="status">${this.blocked}</div>`:l}
        <button class="pill primary go" ?disabled=${this._busy||this.blocked!==""} @click=${this._submit}>
          ${this._busy?"Saving…":this.current?"Save":`Start cook · ${Z(H(this._target,t),t)}°`}
        </button>
      </div>`}static styles=[V,x`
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
    `]}O("inkbird-cook-setup",Ae);var ii=1800,Ct=()=>Date.now()/1000;class Se extends y{constructor(){super(...arguments);this._config={type:"custom:inkbird-cook-card"};this._presetsLoaded=!1;this._snapshot=null;this._foods=[];this._unit="°C";this._history=new Map;this._loading=new Set;this._startedAt=new Map;this._detail=null;this._sheet=null;this._pending=new Set;this._now=Ct();this._period=0;this._notice="";this._error="";this._beeper=new bt;this._soundReady=!1;this._acked=new Set;this._unlockSound=()=>{if(this._config.alarm_sound===!1||this._soundReady)return;this._beeper.unlock().then(()=>{this._soundReady=this._beeper.ready,this._updateSound()})};this._dismiss=(t)=>{this._ack([t]),this._once(`alert:${t.id}`,()=>this._dismissAlert(t))};this._restFromAlert=(t)=>{this._ack([t]),this._once(`alert:${t.id}`,async()=>{if(await this._call({type:"inkbird_cook/start_rest",probe:t.probe}))await this._dismissAlert(t)})};this._dismissAll=()=>{this._ack(this._snapshot?.alerts??[]),this._once("alerts",()=>this._call({type:"inkbird_cook/dismiss_alert"}))};this._alertBusy=(t)=>this._pending.has("alerts")||t!==null&&this._pending.has(`alert:${t.id}`);this._save=async(t)=>{if(!this._hass)throw Error("Home Assistant is offline.");try{await this._hass.callWS({...t})}catch(e){let i=nt(e);if(i.code!=="station_alarm")throw i.message;this._showNotice(i.message)}this._sheet=null}}static version="0.1.8";static properties={_snapshot:{state:!0},_foods:{state:!0},_unit:{state:!0},_history:{state:!0},_detail:{state:!0},_sheet:{state:!0},_pending:{state:!0},_now:{state:!0},_notice:{state:!0},_error:{state:!0},_soundReady:{state:!0}};set hass(t){if(this._hass=t,this._unit=ne(t.config?.unit_system?.temperature),this._subscribe(),!this._presetsLoaded)this._presetsLoaded=!0,t.callWS({type:"inkbird_cook/presets"}).then((e)=>this._foods=e.foods).catch(()=>this._presetsLoaded=!1)}get hass(){return this._hass}setConfig(t){this._config=t,this._updateSound()}getCardSize(){return 8}getGridOptions(){return{columns:"full",min_columns:12}}static getStubConfig(){return{type:"custom:inkbird-cook-card"}}set isPanel(t){this.toggleAttribute("panel",t)}connectedCallback(){super.connectedCallback(),this._stopHeaderTracking=$e(this),this.addEventListener("pointerdown",this._unlockSound),this._subscribe(),this._syncTimer()}disconnectedCallback(){super.disconnectedCallback(),this._stopHeaderTracking?.(),this.removeEventListener("pointerdown",this._unlockSound),this._unsubscribe?.then((t)=>t()).catch(()=>{return}),this._unsubscribe=void 0,clearInterval(this._timer),this._timer=void 0,this._period=0,this._beeper.playing=!1}_subscribe(){if(!this._hass||!this.isConnected||this._unsubscribe)return;this._unsubscribe=this._hass.connection.subscribeMessage((t)=>this._onSnapshot(t),{type:"inkbird_cook/subscribe"}),this._unsubscribe.catch((t)=>{this._unsubscribe=void 0;let e=nt(t);this._error=e.code==="not_found"||e.code==="unknown_command"?"Inkbird Cook is not set up. Add it in Settings → Devices & services.":e.message})}_onSnapshot(t){this._snapshot=t,this._error="",this._now=Ct();let e=!1;for(let i of t.probes){let s=this._startedAt.get(i.probe);this._startedAt.set(i.probe,i.started_at);let n=this._history.get(i.probe);if(s!==void 0&&s!==i.started_at)this._history.delete(i.probe),e=!0;else if(n&&i.sample&&i.sample[0]>(n.at(-1)?.[0]??-1/0)){let r=[...n,i.sample];if(i.phase==="idle"){let o=i.sample[0]-ii;this._history.set(i.probe,r.slice(r.findIndex((a)=>a[0]>=o)))}else this._history.set(i.probe,r);e=!0}if(this._sheet?.edit&&this._sheet.probe===i.probe&&i.started_at!==this._sheet.startedAt)this._sheet=null,this._showNotice(`The cook on probe ${i.probe} was stopped on another screen.`);if((ft(i)||i.probe===this._detail)&&!this._history.has(i.probe))this._loadHistory(i.probe)}if(e)this._history=new Map(this._history);for(let i of this._acked)if(!t.alerts.some((s)=>s.id===i))this._acked.delete(i);this._updateSound(),this._syncTimer()}async _loadHistory(t){if(!this._hass||this._loading.has(t))return;this._loading.add(t);try{let{samples:e}=await this._hass.callWS({type:"inkbird_cook/history",probe:t}),i=this._snapshot?.probes.find((s)=>s.probe===t)?.sample;if(i&&i[0]>(e.at(-1)?.[0]??-1/0))e.push(i);this._history=new Map(this._history).set(t,e)}catch{}finally{this._loading.delete(t)}}_syncTimer(){let t=this._snapshot?.probes??[],e=!this.isConnected?0:t.some((i)=>i.phase==="resting")?1000:t.some(ft)?15000:0;if(e===this._period)return;clearInterval(this._timer),this._timer=e?setInterval(()=>this._now=Ct(),e):void 0,this._period=e}_updateSound(){let t=this._snapshot?.alerts??[];this._beeper.playing=this._config.alarm_sound!==!1&&this._soundReady&&this.isConnected&&t.some((e)=>!this._acked.has(e.id))}_showNotice(t){this._notice=t,clearTimeout(this._noticeTimer),this._noticeTimer=setTimeout(()=>this._notice="",6000)}async _call(t,e=[]){if(!this._hass)return!1;try{return await this._hass.callWS(t),!0}catch(i){let s=nt(i);if(e.includes(s.code))return!0;return this._showNotice(s.message),s.code==="station_alarm"}}async _once(t,e){if(this._pending.has(t))return;this._pending=new Set(this._pending).add(t);try{await e()}finally{let i=new Set(this._pending);i.delete(t),this._pending=i}}_ack(t){for(let e of t)this._acked.add(e.id);this._updateSound()}_dismissAlert(t){return this._call({type:"inkbird_cook/dismiss_alert",alert_id:t.id},["not_found"])}_openDetail(t){this._detail=t,this._loadHistory(t),this._toTop()}_openSheet(t,e){this._sheet={probe:t.probe,edit:e,startedAt:t.started_at},this._toTop()}_toTop(){if(this.getBoundingClientRect().top<0)this.scrollIntoView({block:"start"})}render(){let t=this._snapshot;return c`<div class="card">
      ${this._header(t)}
      ${t?ie(t.alerts,{dismiss:this._dismiss,startRest:this._restFromAlert,dismissAll:this._dismissAll,busy:this._alertBusy}):l}
      ${t&&!t.connected?c`<div class="notice"><ha-icon icon="mdi:sleep"></ha-icon>Station asleep. Press its button to wake it.</div>`:l}
      ${this._notice?c`<div class="notice warn" role="status"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${this._notice}</div>`:l}
      ${this._error?c`<div class="msg">${this._error}</div>`:!t?c`<div class="msg">Loading…</div>`:this._body(t)}
    </div>`}_header(t){let e=this._config.alarm_sound!==!1&&!this._soundReady;return c`<header>
      <span class="section">Probes</span>
      ${t?c`<span class="stat ${t.connected?"":"off"}">
              <ha-icon icon=${t.connected?"mdi:wifi":"mdi:wifi-off"}></ha-icon>${t.connected?"Station":"Offline"}
            </span>
            ${t.station_battery!==null?c`<span class="stat num" title="Station battery">
                  <ha-icon icon=${K(t.station_battery,!1)}></ha-icon>${t.station_battery}%
                </span>`:l}`:l}
      ${e?c`<button class="chip" @click=${this._unlockSound}>
            <ha-icon icon="mdi:volume-off"></ha-icon>Enable sound
          </button>`:l}
    </header>`}_body(t){let e=(n)=>t.probes.find((r)=>r.probe===n),i=this._sheet?e(this._sheet.probe):void 0;if(this._sheet&&i){let n=i.probe,r=this._sheet.edit||z(i)?"":i.charging?`Probe ${n} is in the dock. Take it out to start the cook.`:`No signal from probe ${n}. Bring it in range of the station.`;return c`<inkbird-cook-setup
        .foods=${this._foods}
        .unit=${this._unit}
        .probe=${n}
        .current=${this._sheet.edit?i.settings:null}
        .blocked=${r}
        .save=${this._save}
        @close=${()=>this._sheet=null}
      ></inkbird-cook-setup>`}let s=this._detail===null?void 0:e(this._detail);if(s){let n=s.probe;return c`<inkbird-cook-detail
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
      ></inkbird-cook-detail>`}return c`<div class="grid">
      ${t.probes.map((n)=>xe(n,{unit:this._unit,foods:this._foods,history:this._history.get(n.probe),now:this._now,open:(r)=>this._openDetail(r),setCook:()=>this._openSheet(n,!1)}))}
    </div>`}static styles=[ue,V,lt,se,x`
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
    `]}O("inkbird-cook-card",Se);var Tt=window;Tt.customCards=Tt.customCards??[];Tt.customCards.push({type:"inkbird-cook-card",name:"Inkbird Cook",description:"Probe temperatures, cook setup and alarms for the Inkbird meat thermometer."});
