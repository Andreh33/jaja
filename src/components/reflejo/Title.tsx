// The same optical widths and baseline are used on the load screen and menu.
export default function Title() {
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 495 112" width="495" height="112" style={{display:'block',width:'100%',height:'auto'}} fill="currentColor">
  <TitleArt/>
 </svg>
}

export function TitleArt(){
 return <g transform="translate(18 1) skewX(-9)" fillRule="evenodd">
    <path d="M0 0H53L68 14V54L55 65L68 110H42L31 70H24V110H0ZM24 20V50H40L44 46V24L40 20Z"/>
    <path d="M75 0H135V21H100V43H130V64H100V89H135V110H75Z"/>
    <path d="M142 0H203V21H167V46H196V67H167V110H142Z"/>
    <path d="M209 0H234V89H265V110H209Z"/>
    <path d="M272 0H332V21H297V43H327V64H297V89H332V110H272Z"/>
    <path d="M371 0H396V95L382 110H350L337 97V67H360V86L363 89H368L371 86Z"/>
    <path d="M417 0H459L473 14V96L459 110H417L403 96V14ZM432 21L428 25V85L432 89H444L448 85V25L444 21Z"/>
  </g>
}