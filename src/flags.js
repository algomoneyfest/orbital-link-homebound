// Code-native flags stay crisp and recognizable on Windows without emoji fonts.
const flagArt = {
  en: '<path fill="#21468b" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="9" d="m0 0 60 40M60 0 0 40"/><path stroke="#cf142b" stroke-width="3" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" stroke-width="14" d="M30 0v40M0 20h60"/><path stroke="#cf142b" stroke-width="8" d="M30 0v40M0 20h60"/>',
  es: '<path fill="#aa151b" d="M0 0h60v40H0z"/><path fill="#f1bf00" d="M0 10h60v20H0z"/><path fill="#aa151b" d="M14 17h8v8h-8z"/><path fill="#e8ca77" d="M13 15h10v3H13zM16 18h4v5h-4z"/>',
  pt: '<path fill="#009739" d="M0 0h60v40H0z"/><path fill="#ffdf00" d="m30 5 24 15-24 15L6 20z"/><circle cx="30" cy="20" r="9" fill="#002776"/><path d="M22 17q10 0 16 7" fill="none" stroke="#fff" stroke-width="2"/><g fill="#fff"><circle cx="28" cy="22" r=".7"/><circle cx="33" cy="25" r=".7"/><circle cx="30" cy="25" r=".6"/><circle cx="26" cy="24" r=".5"/></g>',
  fr: '<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#002395" d="M0 0h20v40H0z"/><path fill="#ed2939" d="M40 0h20v40H40z"/>',
  de: '<path fill="#ffce00" d="M0 0h60v40H0z"/><path fill="#000" d="M0 0h60v13.333H0z"/><path fill="#dd0000" d="M0 13.333h60v13.334H0z"/>',
  it: '<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#009246" d="M0 0h20v40H0z"/><path fill="#ce2b37" d="M40 0h20v40H40z"/>',
};
export const flagIcon = locale => '<svg aria-hidden="true" viewBox="0 0 60 40" class="language-flag">' + (flagArt[locale] || flagArt.en) + '</svg>';
