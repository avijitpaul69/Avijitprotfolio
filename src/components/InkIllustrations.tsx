import React from 'react';
import type { IllustrationKey } from '../types/cms';

/**
 * Bold monochrome hand-drawn ink character emerging from the left edge,
 * inspired by minimalist editorial sketchbooks.
 */
export const SayHelloIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 380 420"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Solid black sweeping hair silhouette */}
    <path
      d="M52 108C58 64 98 46 146 56C198 67 244 88 242 114C240 132 222 141 215 144C202 124 176 112 142 108C118 105 94 106 86 126C76 150 68 188 64 218C52 224 22 238 4 248V182C18 144 46 128 52 108Z"
      fill="#111111"
    />

    {/* Back hair lock behind neck */}
    <path
      d="M84 126C66 154 48 198 34 228"
      stroke="#111111"
      strokeWidth="3.5"
      strokeLinecap="round"
    />

    {/* Left ear and signature hoop earring */}
    <path
      d="M90 156C82 156 76 164 78 175C80 186 88 191 96 189"
      stroke="#111111"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M88 168C86 169 85 174 87 177"
      stroke="#111111"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <ellipse
      cx="81"
      cy="206"
      rx="13"
      ry="18"
      transform="rotate(-10 81 206)"
      stroke="#111111"
      strokeWidth="3.2"
      fill="none"
    />

    {/* Right ear behind cheek */}
    <path
      d="M214 148C226 146 234 156 232 169C230 182 219 187 210 183"
      stroke="#111111"
      strokeWidth="3.2"
      strokeLinecap="round"
      fill="#FFFFFF"
    />
    <circle cx="215" cy="182" r="2.8" fill="#111111" />

    {/* Face contour */}
    <path
      d="M92 122C90 164 98 205 124 223C148 238 184 232 203 206C218 186 220 156 216 132"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
      fill="#FFFFFF"
    />

    {/* Expressive eyebrows */}
    <path
      d="M126 134C133 130 142 130 147 134"
      stroke="#111111"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M174 134C181 131 189 132 194 136"
      stroke="#111111"
      strokeWidth="4.2"
      strokeLinecap="round"
    />

    {/* Joyful eyes */}
    <circle cx="137" cy="153" r="4" fill="#111111" />
    <circle cx="183" cy="154" r="4" fill="#111111" />

    {/* Playful nose */}
    <path
      d="M161 142C163 156 170 168 171 176C172 183 163 186 157 183"
      stroke="#111111"
      strokeWidth="3.2"
      strokeLinecap="round"
    />

    {/* Wide happy open smile */}
    <path
      d="M128 186C141 192 158 195 174 192C175 212 162 223 145 221C131 219 124 203 128 186Z"
      fill="#111111"
    />
    {/* Teeth */}
    <path
      d="M132 189C144 194 159 195 170 194C169 200 162 203 148 202C138 201 133 196 132 189Z"
      fill="#FFFFFF"
    />
    {/* Tongue */}
    <path
      d="M137 215C143 208 156 208 162 215C155 221 143 221 137 215Z"
      fill="#FFFFFF"
    />

    {/* Neck and sweater collar */}
    <path
      d="M108 214C109 235 104 250 96 262"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M145 232C146 248 145 262 142 274"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
    />

    {/* Shoulder & Sweater torso emerging from left edge */}
    <path
      d="M0 264C28 248 64 234 94 238"
      stroke="#111111"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M95 256C94 294 106 318 126 318C144 318 151 294 146 264"
      stroke="#111111"
      strokeWidth="3.3"
      strokeLinecap="round"
    />
    <path
      d="M148 258C166 264 178 282 184 318"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
    />

    {/* Sweeping left arm fold */}
    <path
      d="M114 334C100 364 68 394 34 416"
      stroke="#111111"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M164 318C214 328 266 322 308 308C324 302 332 288 326 262"
      stroke="#111111"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M126 382C184 394 268 394 320 374C344 364 358 340 360 308"
      stroke="#111111"
      strokeWidth="3.5"
      strokeLinecap="round"
    />

    {/* Sleeve opening dark interior shadow */}
    <path
      d="M294 306C310 296 336 300 356 314C344 352 322 372 296 368C284 348 284 324 294 306Z"
      fill="#111111"
    />

    {/* Hand making cheerful Peace Sign */}
    <g>
      {/* Wrist & palm base */}
      <path
        d="M312 318C314 336 330 344 346 336C358 330 366 312 362 294"
        stroke="#111111"
        strokeWidth="3.3"
        strokeLinecap="round"
        fill="#FFFFFF"
      />
      {/* Index finger (up left) */}
      <path
        d="M318 288L306 230C304 221 314 218 318 227L330 278"
        stroke="#111111"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      {/* Middle finger (up right) */}
      <path
        d="M332 278L340 225C342 216 353 218 351 228L344 282"
        stroke="#111111"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      {/* Curled ring finger */}
      <path
        d="M346 282C354 277 362 284 359 294C356 302 347 302 343 296"
        stroke="#111111"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="#FFFFFF"
      />
      {/* Curled pinky */}
      <path
        d="M357 294C364 292 369 298 365 307C361 314 353 313 349 308"
        stroke="#111111"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="#FFFFFF"
      />
      {/* Thumb across curled fingers */}
      <path
        d="M314 300C318 286 334 282 344 288C349 291 346 299 338 300C329 301 324 306 322 312"
        stroke="#111111"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="#FFFFFF"
      />
    </g>
  </svg>
);

/**
 * Hero editorial illustration: Designer holding a sketchbook & pen,
 * smiling warmly from the left edge of the opening hero card.
 */
export const HeroStudioIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 380 410"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Solid black sweeping hair */}
    <path
      d="M44 96C52 50 96 34 148 44C202 55 240 82 234 114C230 130 214 134 205 134C194 112 168 100 136 98C110 96 86 106 78 128C68 158 58 202 50 232C34 238 14 246 0 254V166C14 132 38 118 44 96Z"
      fill="#111111"
    />

    {/* Hoop earring */}
    <path
      d="M84 150C76 150 72 158 74 168C76 177 84 182 91 180"
      stroke="#111111"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <ellipse cx="77" cy="196" rx="12" ry="16" stroke="#111111" strokeWidth="3.2" />

    {/* Face */}
    <path
      d="M88 116C86 158 96 198 124 214C150 229 184 222 200 194C214 172 214 144 208 122"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
      fill="#FFFFFF"
    />

    {/* Glasses frame for creative studio character */}
    <circle cx="136" cy="146" r="16" stroke="#111111" strokeWidth="3.1" fill="#FFFFFF" />
    <circle cx="182" cy="146" r="16" stroke="#111111" strokeWidth="3.1" fill="#FFFFFF" />
    <path d="M152 145C157 142 161 142 166 145" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
    <path d="M90 144L120 145" stroke="#111111" strokeWidth="3" strokeLinecap="round" />

    {/* Eyes & smile */}
    <circle cx="137" cy="146" r="3.6" fill="#111111" />
    <circle cx="183" cy="146" r="3.6" fill="#111111" />
    <path
      d="M161 144C162 158 168 167 166 173C164 178 156 179 152 176"
      stroke="#111111"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M134 188C148 198 168 196 178 184"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
    />

    {/* Neck & Shirt */}
    <path d="M104 206C106 226 100 242 92 252" stroke="#111111" strokeWidth="3.3" strokeLinecap="round" />
    <path d="M142 224C144 238 143 252 140 264" stroke="#111111" strokeWidth="3.3" strokeLinecap="round" />
    <path d="M0 264C32 246 68 234 94 240" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M144 248C170 256 190 278 202 310" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />

    {/* Open Sketchbook held in hands */}
    <g transform="rotate(-8 258 290)">
      <rect
        x="176"
        y="246"
        width="156"
        height="112"
        rx="10"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="3.4"
      />
      <line x1="254" y1="248" x2="254" y2="356" stroke="#111111" strokeWidth="2.8" />
      {/* Mini wireframe / ink sketch inside sketchbook */}
      <rect x="192" y="264" width="44" height="28" rx="4" stroke="#111111" strokeWidth="2.4" />
      <line x1="192" y1="306" x2="234" y2="306" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="192" y1="318" x2="224" y2="318" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
      {/* Right page squiggle & star spark */}
      <path
        d="M274 282C284 268 302 272 308 286C314 300 294 316 280 308C270 302 268 290 274 282Z"
        stroke="#111111"
        strokeWidth="2.6"
      />
      <line x1="274" y1="328" x2="314" y2="328" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
    </g>

    {/* Left hand holding sketchbook edge */}
    <path
      d="M168 306C158 304 152 316 158 326C164 334 176 334 184 328"
      stroke="#111111"
      strokeWidth="3.3"
      strokeLinecap="round"
      fill="#FFFFFF"
    />

    {/* Right hand holding ink pen */}
    <path
      d="M320 274L348 242C352 238 358 243 354 248L326 280Z"
      fill="#111111"
    />
    <path
      d="M314 274C324 272 338 282 334 294C330 304 314 304 308 294"
      stroke="#111111"
      strokeWidth="3.2"
      strokeLinecap="round"
      fill="#FFFFFF"
    />
    <path
      d="M108 338C96 368 68 392 38 408"
      stroke="#111111"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Portfolio spot illustrations in the same thick-stroke monochrome ink language.
 */
export const ProjectIllustration: React.FC<{
  kind: IllustrationKey;
  className?: string;
}> = ({ kind, className = '' }) => {
  switch (kind) {
    case 'wayfinder':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          <rect x="32" y="24" width="216" height="132" rx="14" stroke="#111111" strokeWidth="3" fill="#FFFFFF" />
          <path d="M58 118C84 118 96 66 136 66C174 66 184 112 222 112" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="6 6" />
          <circle cx="58" cy="118" r="8" fill="#111111" />
          <circle cx="136" cy="66" r="10" fill="#FFFFFF" stroke="#111111" strokeWidth="3.2" />
          <path d="M214 82C214 70 232 70 232 82C232 94 223 106 223 106C223 106 214 94 214 82Z" fill="#111111" />
          <circle cx="223" cy="81" r="3" fill="#FFFFFF" />
          <line x1="58" y1="138" x2="124" y2="138" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'koto':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          {/* Open editorial book */}
          <path d="M40 36C74 28 116 32 140 44C164 32 206 28 240 36V142C206 134 164 138 140 150C116 138 74 134 40 142V36Z" fill="#FFFFFF" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />
          <line x1="140" y1="44" x2="140" y2="150" stroke="#111111" strokeWidth="2.8" />
          {/* Ink spot portrait on left page */}
          <circle cx="90" cy="78" r="20" stroke="#111111" strokeWidth="2.8" />
          <path d="M74 72C78 58 102 58 108 72" fill="#111111" />
          <circle cx="84" cy="80" r="2.2" fill="#111111" />
          <circle cx="96" cy="80" r="2.2" fill="#111111" />
          <path d="M84 88C88 92 94 92 98 88" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          {/* Typography lines on right page */}
          <line x1="162" y1="64" x2="218" y2="64" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="162" y1="80" x2="210" y2="80" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="162" y1="94" x2="218" y2="94" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="162" y1="108" x2="196" y2="108" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'loomis':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          {/* Studio speaker cabinet */}
          <rect x="64" y="24" width="152" height="132" rx="16" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          <circle cx="140" cy="74" r="30" stroke="#111111" strokeWidth="3" />
          <circle cx="140" cy="74" r="12" fill="#111111" />
          <circle cx="140" cy="126" r="14" stroke="#111111" strokeWidth="2.8" />
          <circle cx="140" cy="126" r="4" fill="#111111" />
          {/* Sound waves */}
          <path d="M44 62C36 74 36 96 44 108" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M236 62C244 74 244 96 236 108" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'fieldnotes':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          <rect x="46" y="26" width="188" height="128" rx="12" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          <line x1="46" y1="54" x2="234" y2="54" stroke="#111111" strokeWidth="2.4" />
          <circle cx="64" cy="40" r="3.2" fill="#111111" />
          <circle cx="76" cy="40" r="3.2" fill="#111111" />
          {/* Sidebar lines */}
          <line x1="94" y1="54" x2="94" y2="154" stroke="#111111" strokeWidth="2.4" />
          <line x1="60" y1="74" x2="82" y2="74" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="60" y1="90" x2="78" y2="90" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          {/* Manuscript sheet */}
          <line x1="114" y1="78" x2="188" y2="78" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="114" y1="96" x2="212" y2="96" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="114" y1="110" x2="206" y2="110" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="114" y1="124" x2="176" y2="124" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'verve':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          {/* Coffee cup & happy ink bean */}
          <path d="M84 62H184V112C184 134 166 148 134 148C102 148 84 134 84 112V62Z" fill="#FFFFFF" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />
          <path d="M184 74H198C208 74 214 82 214 92C214 102 208 110 198 110H184" stroke="#111111" strokeWidth="3" />
          {/* Steam lines */}
          <path d="M112 46C108 36 116 28 112 20" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M136 46C132 36 140 28 136 20" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M160 46C156 36 164 28 160 20" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
          {/* Cheerful face on mug */}
          <circle cx="122" cy="96" r="3.2" fill="#111111" />
          <circle cx="146" cy="96" r="3.2" fill="#111111" />
          <path d="M126 108C130 114 138 114 142 108" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'monotype':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          <rect x="44" y="24" width="192" height="132" rx="10" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          {/* Bold geometric Aa glyph drawing */}
          <path d="M84 124L108 56L132 124" stroke="#111111" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="92" y1="104" x2="124" y2="104" stroke="#111111" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="174" cy="102" r="22" stroke="#111111" strokeWidth="4" />
          <line x1="196" y1="80" x2="196" y2="124" stroke="#111111" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * About desk & ink tools illustration
 */
export const AboutStudioIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 300 220" fill="none" className={className} aria-hidden="true">
    {/* Desk line */}
    <line x1="20" y1="186" x2="280" y2="186" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
    {/* Fountain pen nib */}
    <path d="M82 142L108 66L134 142L118 164H98L82 142Z" fill="#FFFFFF" stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" />
    <line x1="108" y1="66" x2="108" y2="112" stroke="#111111" strokeWidth="2.8" />
    <circle cx="108" cy="116" r="5" fill="#111111" />
    <rect x="94" y="164" width="28" height="22" fill="#111111" rx="2" />
    {/* Coffee mug */}
    <path d="M168 122H224V162C224 176 212 186 196 186C180 186 168 176 168 162V122Z" fill="#FFFFFF" stroke="#111111" strokeWidth="3.2" />
    <path d="M224 132H235C242 132 246 138 246 146C246 154 242 160 235 160H224" stroke="#111111" strokeWidth="3.2" />
    <path d="M186 106C182 96 192 90 188 80" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M206 106C202 96 212 90 208 80" stroke="#111111" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
